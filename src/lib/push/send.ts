import 'server-only'

import { prisma } from '@/lib/prisma/client'
import { getFcmServiceAccount, sendFcm, type FcmResult } from './fcm'
import { readPushSettings } from './settings'

/**
 * 앱 푸시 발송 (iOS·Android 공통 FCM).
 *
 * - 발송 모드: PUSH_MODE="live"일 때만 실제 발송, 그 밖에는 콘솔 로그만 (개발 환경은 log 유지)
 * - FCM이 "없는 토큰"이라고 답하면(앱 삭제·토큰 갱신) device_push_tokens에서 바로 지운다
 * - 알림을 탭하면 앱이 data.link(같은 사이트 경로)로 이동한다 — 반드시 '/'로 시작하는 내부 경로
 * - 실패해도 throw하지 않는다: 푸시는 부가 기능이라 호출한 작업(테스트 배포 등)을 막으면 안 됨
 */

export type PushMode = 'live' | 'log'

export function getPushMode(): PushMode {
  return process.env.PUSH_MODE === 'live' ? 'live' : 'log'
}

export type PushMessage = {
  title: string
  body: string
  /** 탭하면 열 내부 경로 (예: /student/tests/abc) */
  link?: string
  /** 알림 종류 — 앱·로그 구분용 */
  kind?: string
}

export type PushSendSummary = {
  mode: PushMode
  tokens: number
  sent: number
  failed: number
  removed: number
}

const CONCURRENCY = 10
const MAX_TITLE = 60
const MAX_BODY = 200

function safeLink(link: string | undefined): string | undefined {
  if (!link) return undefined
  // 외부 주소·프로토콜 상대 경로(//evil.com)는 받지 않는다
  return link.startsWith('/') && !link.startsWith('//') ? link : undefined
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

async function runLimited<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++
      results[i] = await fn(items[i])
    }
  })
  await Promise.all(workers)
  return results
}

/** 사용자(프로필 id)별 발송 — 등록된 모든 기기로 보낸다 */
export async function sendPushToUsers(userIds: string[], message: PushMessage): Promise<PushSendSummary> {
  const mode = getPushMode()
  const summary: PushSendSummary = { mode, tokens: 0, sent: 0, failed: 0, removed: 0 }
  const ids = Array.from(new Set(userIds.filter(Boolean)))
  if (ids.length === 0) return summary

  const startedAt = Date.now()
  const tag = `${message.kind ?? 'push'} "${clip(message.title, 30)}"`
  try {
    const tokens = await prisma.devicePushToken.findMany({
      where: { userId: { in: ids } },
      select: { id: true, token: true },
    })
    summary.tokens = tokens.length
    if (tokens.length === 0) {
      console.info(`[push] ${tag} 건너뜀 — 대상 ${ids.length}명 중 앱 기기 등록 없음`)
      return summary
    }

    const link = safeLink(message.link)
    const payload = {
      title: clip(message.title, MAX_TITLE),
      body: clip(message.body, MAX_BODY),
      data: {
        ...(link ? { link } : {}),
        ...(message.kind ? { kind: message.kind } : {}),
      },
    }

    if (mode === 'log' || !getFcmServiceAccount()) {
      if (mode === 'live') console.error('[push] PUSH_MODE=live 이지만 FIREBASE_* 환경변수가 없습니다.')
      console.info(`[push:log] ${tokens.length}개 기기 ← ${payload.title} / ${payload.body}`, payload.data)
      return summary
    }

    const results: FcmResult[] = await runLimited(tokens, CONCURRENCY, (t) => sendFcm(t.token, payload))
    const invalidIds: string[] = []
    const okIds: string[] = []
    results.forEach((r, i) => {
      if (r === 'ok') okIds.push(tokens[i].id)
      else if (r === 'invalid') invalidIds.push(tokens[i].id)
      else summary.failed++
    })
    summary.sent = okIds.length

    await Promise.all([
      invalidIds.length > 0
        ? prisma.devicePushToken.deleteMany({ where: { id: { in: invalidIds } } })
        : null,
      okIds.length > 0
        ? prisma.devicePushToken.updateMany({ where: { id: { in: okIds } }, data: { lastUsedAt: new Date() } })
        : null,
    ])
    summary.removed = invalidIds.length
    console.info(
      `[push] ${tag} 발송 완료 — 대상 ${ids.length}명, 기기 ${tokens.length}개: 성공 ${summary.sent}, 실패 ${summary.failed}, 만료 삭제 ${summary.removed} (${Date.now() - startedAt}ms)`,
    )
  } catch (err) {
    console.error('[push] 발송 중 오류:', err)
  }
  return summary
}

/**
 * 교사가 테스트·과제를 배포했을 때 학생에게 푸시 (학원 설정 push.testAssigned가 꺼져 있으면 보내지 않음).
 * 학생 id(students.id) 기준. 이 학원 소속이 아닌 학생은 걸러낸다.
 */
export async function notifyStudentsOfAssignment(input: {
  academyId: string
  studentIds: string[]
  title: string
  body: string
  link: string
}): Promise<PushSendSummary | null> {
  if (input.studentIds.length === 0) return null
  try {
    const academy = await prisma.academy.findUnique({
      where: { id: input.academyId },
      select: { settingsJson: true },
    })
    if (!academy || !readPushSettings(academy.settingsJson).testAssigned) {
      console.info(`[push] 배포 알림 건너뜀 — 학원 설정에서 배포 알림 꺼짐 ("${clip(input.title, 30)}")`)
      return null
    }

    const students = await prisma.student.findMany({
      where: {
        id: { in: input.studentIds },
        status: 'ACTIVE',
        user: { academyId: input.academyId },
      },
      select: { userId: true },
    })
    return await sendPushToUsers(
      students.map((s) => s.userId),
      { title: input.title, body: input.body, link: input.link, kind: 'assignment' },
    )
  } catch (err) {
    console.error('[push] 배포 알림 실패:', err)
    return null
  }
}

/**
 * 단어 시험 배정 알림 (학원장·교사 공용). 학생 직접 배정 + 반 배정 학생을 합쳐 한 번만 보낸다.
 * 시험이 1개면 그 시험 화면으로, 여러 개(일차별 자동 생성)면 단어 학습 목록으로 이동.
 */
export async function notifyStudentsOfWordTests(input: {
  academyId: string
  studentIds?: string[]
  classIds?: string[]
  tests: Array<{ id: string; title: string }>
}): Promise<PushSendSummary | null> {
  if (input.tests.length === 0) return null
  try {
    const classStudentIds = await getActiveStudentIdsOfClasses(input.classIds ?? [])
    const studentIds = Array.from(new Set([...(input.studentIds ?? []), ...classStudentIds]))
    const single = input.tests.length === 1 ? input.tests[0] : null
    return await notifyStudentsOfAssignment({
      academyId: input.academyId,
      studentIds,
      title: '새 단어 시험이 배포되었어요',
      body: single
        ? `"${single.title}" 단어 시험에 응시해 주세요.`
        : `단어 시험 ${input.tests.length}개가 배정되었어요. 지금 확인해 보세요.`,
      link: single ? `/student/words/test/${single.id}` : '/student/words',
    })
  } catch (err) {
    console.error('[push] 단어 시험 알림 실패:', err)
    return null
  }
}

/** 반(class) 단위 배정 → 그 반의 재원 학생 id */
export async function getActiveStudentIdsOfClasses(classIds: string[]): Promise<string[]> {
  if (classIds.length === 0) return []
  const rows = await prisma.student.findMany({
    where: { classId: { in: classIds }, status: 'ACTIVE' },
    select: { id: true },
  })
  return rows.map((r) => r.id)
}
