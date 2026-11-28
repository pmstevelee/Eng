import { describe, expect, it } from 'vitest'
import {
  supportsAppPush,
  getAppShellPlatform,
  isAppBlockedPaymentPath,
  isAppShellUserAgent,
} from './app-shell'

const IOS_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WegoupApp/1.0.0 (ios)'
const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 16; Pixel 9a Build/BP3A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36 WegoupApp/1.0.0 (android)'
const SAFARI_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'

describe('isAppShellUserAgent', () => {
  it('앱 User-Agent를 감지한다', () => {
    expect(isAppShellUserAgent(IOS_UA)).toBe(true)
    expect(isAppShellUserAgent(ANDROID_UA)).toBe(true)
  })

  it('일반 브라우저·빈 값은 앱이 아니다', () => {
    expect(isAppShellUserAgent(SAFARI_UA)).toBe(false)
    expect(isAppShellUserAgent('')).toBe(false)
    expect(isAppShellUserAgent(null)).toBe(false)
    expect(isAppShellUserAgent(undefined)).toBe(false)
  })
})

describe('getAppShellPlatform', () => {
  it('플랫폼을 구분한다', () => {
    expect(getAppShellPlatform(IOS_UA)).toBe('ios')
    expect(getAppShellPlatform(ANDROID_UA)).toBe('android')
    expect(getAppShellPlatform(SAFARI_UA)).toBeNull()
  })
})

describe('isAppBlockedPaymentPath', () => {
  it('결제·구독·크레딧 구매 경로를 막는다', () => {
    expect(isAppBlockedPaymentPath('/owner/billing')).toBe(true)
    expect(isAppBlockedPaymentPath('/owner/billing/checkout')).toBe(true)
    expect(isAppBlockedPaymentPath('/owner/credits')).toBe(true)
    expect(isAppBlockedPaymentPath('/owner/credits/toss-success')).toBe(true)
    expect(isAppBlockedPaymentPath('/owner/settings/subscription')).toBe(true)
    expect(isAppBlockedPaymentPath('/student/credits')).toBe(true)
  })

  it('이름만 비슷한 다른 경로는 막지 않는다', () => {
    expect(isAppBlockedPaymentPath('/owner/settings')).toBe(false)
    expect(isAppBlockedPaymentPath('/owner/creditsX')).toBe(false)
    expect(isAppBlockedPaymentPath('/student/settings')).toBe(false)
    expect(isAppBlockedPaymentPath('/admin/credits')).toBe(false)
  })
})

describe('supportsAppPush', () => {
  it('WegoupPush 표시가 있는 앱 빌드만 푸시를 쓴다', () => {
    expect(supportsAppPush(`${IOS_UA} WegoupPush/1`)).toBe(true)
    expect(getAppShellPlatform(`${ANDROID_UA} WegoupPush/1`)).toBe('android')
    expect(supportsAppPush(IOS_UA)).toBe(false)
    expect(supportsAppPush(`${SAFARI_UA} WegoupPush/1`)).toBe(false)
  })
})
