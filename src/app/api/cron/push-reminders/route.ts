import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma/client'
import { kstDateTime, todayKst } from '@/lib/attendance/time'
import { readPushSettings } from '@/lib/push/settings'
import { sendPushToUsers, type PushSendSummary } from '@/lib/push/send'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * 오늘의 미션 리마인더 (앱 푸시) — 매시 정각 실행 (vercel.json crons "0 * * * *")
 * 학원 설정 push.dailyMissionReminder가 켜져 있고 push.dailyMissionHour == 현재 KST 시각인 학원만,
 * 앱 푸시 토큰이 있는 재원 학생 중 오늘 미션을 끝내지 않은 학생에게 보낸다.
 * 학부모 알림톡(/api/cron/notifications)과는 별개 — 크레딧 차감 없음.
 * 인증: Authorization: Bearer <CRON_SECRET>
 */
export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) {
    return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 500 })
  }
  if (req.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const startedAt = Date.now()
  // ?hour=18 로 시각을 지정해 수동 테스트 가능 (인증 필요)
  const hourParam = Number(req.nextUrl.searchParams.get('hour'))
  const kstHour = Number.isInteger(hourParam) && hourParam >= 0 && hourParam < 24
    ? hourParam
    : new Date(Date.now() + 9 * 60 * 60 * 1000).getUTCHours()

  const academies = await prisma.academy.findMany({
    where: { settingsJson: { path: ['push', 'dailyMissionReminder'], equals: true } },
    select: { id: true, settingsJson: true },
  })
  const targetAcademyIds = academies
    .filter((a) => {
      const s = readPushSettings(a.settingsJson)
      return s.dailyMissionReminder && s.dailyMissionHour === kstHour
    })
    .map((a) => a.id)

  if (targetAcademyIds.length === 0) {
    return NextResponse.json({ ok: true, kstHour, academies: 0, ms: Date.now() - startedAt })
  }

  const todayStart = kstDateTime(todayKst(), '00:00')
  const students = await prisma.student.findMany({
    where: {
      status: 'ACTIVE',
      user: { academyId: { in: targetAcademyIds }, devicePushTokens: { some: {} } },
      dailyMissions: { none: { missionDate: { gte: todayStart }, isCompleted: true } },
    },
    select: { userId: true },
  })

  let summary: PushSendSummary | null = null
  if (students.length > 0) {
    summary = await sendPushToUsers(
      students.map((s) => s.userId),
      {
        title: '오늘의 미션이 기다리고 있어요',
        body: '아직 오늘 미션을 끝내지 않았어요. 지금 완료하고 연속 학습 기록을 이어가세요.',
        link: '/student/daily-mission',
        kind: 'daily-mission-reminder',
      },
    )
  }

  return NextResponse.json({
    ok: true,
    kstHour,
    academies: targetAcademyIds.length,
    students: students.length,
    summary,
    ms: Date.now() - startedAt,
  })
}

export const POST = GET
