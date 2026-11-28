/**
 * 학원별 앱 푸시 설정 — academies.settings_json.push
 * 학부모 알림톡(출결 설정, settingsJson.attendance…)·학원장 알림(settingsJson.notifications)과 별도 키를 쓴다.
 * 앱 푸시는 학생 본인의 앱으로만 간다.
 */

export const MISSION_REMINDER_HOURS = [16, 17, 18, 19, 20, 21] as const
export type MissionReminderHour = (typeof MISSION_REMINDER_HOURS)[number]

export type AcademyPushSettings = {
  /** 교사가 테스트·단어 시험·문법 과제를 배포하면 학생에게 푸시 */
  testAssigned: boolean
  /** 오늘의 미션을 끝내지 않은 학생에게 하루 한 번 리마인더 */
  dailyMissionReminder: boolean
  /** 리마인더 보낼 시각 (KST, 정시) */
  dailyMissionHour: MissionReminderHour
}

export const DEFAULT_PUSH_SETTINGS: AcademyPushSettings = {
  testAssigned: true,
  dailyMissionReminder: false,
  dailyMissionHour: 18,
}

export function isMissionReminderHour(value: unknown): value is MissionReminderHour {
  return typeof value === 'number' && (MISSION_REMINDER_HOURS as readonly number[]).includes(value)
}

export function readPushSettings(settingsJson: unknown): AcademyPushSettings {
  const root =
    settingsJson && typeof settingsJson === 'object' && !Array.isArray(settingsJson)
      ? (settingsJson as Record<string, unknown>)
      : {}
  const push =
    root.push && typeof root.push === 'object' && !Array.isArray(root.push)
      ? (root.push as Record<string, unknown>)
      : {}
  return {
    testAssigned:
      typeof push.testAssigned === 'boolean' ? push.testAssigned : DEFAULT_PUSH_SETTINGS.testAssigned,
    dailyMissionReminder:
      typeof push.dailyMissionReminder === 'boolean'
        ? push.dailyMissionReminder
        : DEFAULT_PUSH_SETTINGS.dailyMissionReminder,
    dailyMissionHour: isMissionReminderHour(push.dailyMissionHour)
      ? push.dailyMissionHour
      : DEFAULT_PUSH_SETTINGS.dailyMissionHour,
  }
}
