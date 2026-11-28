'use server'

import { prisma } from '@/lib/prisma/client'
import { getCurrentUser } from '@/lib/auth'
import { getRequestAppShellPlatform } from '@/lib/app-shell-server'
import type { PushPlatform } from '@/generated/prisma'

const MAX_TOKEN_LENGTH = 4096

function toPushPlatform(platform: 'ios' | 'android'): PushPlatform {
  return platform === 'ios' ? 'IOS' : 'ANDROID'
}

/**
 * 모바일 앱에서 받은 푸시 토큰을 현재 로그인 프로필에 등록한다.
 * 같은 기기(토큰)로 다른 계정에 로그인하면 토큰 소유자를 새 계정으로 옮긴다.
 * 플랫폼은 클라이언트 입력이 아니라 요청 User-Agent(WegoupApp/… (ios|android))로 정한다.
 */
export async function registerPushToken(token: string): Promise<{ error?: string }> {
  const trimmed = typeof token === 'string' ? token.trim() : ''
  if (!trimmed || trimmed.length > MAX_TOKEN_LENGTH) return { error: '잘못된 푸시 토큰입니다.' }

  const platform = await getRequestAppShellPlatform()
  if (!platform) return { error: '앱에서만 알림을 등록할 수 있습니다.' }

  const user = await getCurrentUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  try {
    await prisma.devicePushToken.upsert({
      where: { token: trimmed },
      create: { token: trimmed, userId: user.id, platform: toPushPlatform(platform) },
      update: { userId: user.id, platform: toPushPlatform(platform), lastUsedAt: new Date() },
    })
  } catch {
    return { error: '알림 등록 중 오류가 발생했습니다.' }
  }
  return {}
}

/** 로그아웃·알림 끄기 시 이 기기의 토큰을 지운다 (본인 토큰만) */
export async function unregisterPushToken(token: string): Promise<{ error?: string }> {
  const trimmed = typeof token === 'string' ? token.trim() : ''
  if (!trimmed) return {}

  const user = await getCurrentUser()
  if (!user) return {}

  try {
    await prisma.devicePushToken.deleteMany({ where: { token: trimmed, userId: user.id } })
  } catch {
    return { error: '알림 해제 중 오류가 발생했습니다.' }
  }
  return {}
}
