import { describe, expect, it } from 'vitest'
import { DEFAULT_PUSH_SETTINGS, isMissionReminderHour, readPushSettings } from './settings'

describe('readPushSettings', () => {
  it('설정이 없으면 기본값', () => {
    expect(readPushSettings(null)).toEqual(DEFAULT_PUSH_SETTINGS)
    expect(readPushSettings({ notifications: { testCompleted: true } })).toEqual(DEFAULT_PUSH_SETTINGS)
    expect(readPushSettings([])).toEqual(DEFAULT_PUSH_SETTINGS)
  })

  it('저장된 값을 읽는다', () => {
    expect(
      readPushSettings({ push: { testAssigned: false, dailyMissionReminder: true, dailyMissionHour: 20 } }),
    ).toEqual({ testAssigned: false, dailyMissionReminder: true, dailyMissionHour: 20 })
  })

  it('잘못된 값은 기본값으로', () => {
    expect(
      readPushSettings({ push: { testAssigned: 'yes', dailyMissionReminder: 1, dailyMissionHour: 3 } }),
    ).toEqual(DEFAULT_PUSH_SETTINGS)
  })
})

describe('isMissionReminderHour', () => {
  it('허용 시각만 통과', () => {
    expect(isMissionReminderHour(18)).toBe(true)
    expect(isMissionReminderHour(9)).toBe(false)
    expect(isMissionReminderHour('18')).toBe(false)
  })
})
