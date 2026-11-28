'use client'

import { useState, useTransition } from 'react'
import { Smartphone } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { updatePushSettings } from '../../actions'
import {
  MISSION_REMINDER_HOURS,
  type AcademyPushSettings,
  type MissionReminderHour,
} from '@/lib/push/settings'

type Props = {
  initialSettings: AcademyPushSettings
}

function hourLabel(hour: number): string {
  return hour < 12 ? `오전 ${hour}시` : `오후 ${hour === 12 ? 12 : hour - 12}시`
}

export function PushSettingsClient({ initialSettings }: Props) {
  const [settings, setSettings] = useState<AcademyPushSettings>(initialSettings)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const update = (patch: Partial<AcademyPushSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
    setSaved(false)
  }

  const handleSave = () => {
    setError(null)
    setSaved(false)
    startTransition(async () => {
      const res = await updatePushSettings(settings)
      if (res?.error) {
        setError(res.error)
      } else {
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
      }
    })
  }

  return (
    <div className="space-y-4 pt-4">
      <div>
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-gray-500" />
          <h3 className="text-base font-semibold text-gray-900">앱 푸시 알림 (학생 앱)</h3>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          위고업잉글리시 앱을 설치하고 알림을 허용한 학생에게만 무료로 보내집니다. 학부모 카카오
          알림톡(출결 설정)과는 별개이며 알림 크레딧을 쓰지 않습니다.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
        <div className="flex items-center justify-between px-6 py-5">
          <div className="flex-1 pr-8">
            <p className="text-sm font-medium text-gray-900">테스트·과제 배포 알림</p>
            <p className="text-xs text-gray-500 mt-0.5">
              선생님이 테스트, 단어 시험, 문법 과제를 배포하면 학생 앱으로 알려 줍니다.
            </p>
          </div>
          <Switch checked={settings.testAssigned} onCheckedChange={(v) => update({ testAssigned: v })} />
        </div>

        <div className="px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex-1 pr-8">
              <p className="text-sm font-medium text-gray-900">오늘의 미션 리마인더</p>
              <p className="text-xs text-gray-500 mt-0.5">
                정해진 시각까지 오늘의 미션을 끝내지 않은 학생에게 하루 한 번 알려 줍니다.
              </p>
            </div>
            <Switch
              checked={settings.dailyMissionReminder}
              onCheckedChange={(v) => update({ dailyMissionReminder: v })}
            />
          </div>

          {settings.dailyMissionReminder && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-medium text-gray-600">보내는 시각</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {MISSION_REMINDER_HOURS.map((hour: MissionReminderHour) => (
                  <button
                    key={hour}
                    type="button"
                    onClick={() => update({ dailyMissionHour: hour })}
                    className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                      settings.dailyMissionHour === hour
                        ? 'border-[#1865F2] bg-[#EEF4FF] text-[#1865F2]'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {hourLabel(hour)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="h-11 px-6 rounded-xl text-sm font-medium text-white transition-colors disabled:opacity-50"
          style={{ backgroundColor: '#1865F2' }}
        >
          {isPending ? '저장 중…' : '푸시 설정 저장'}
        </button>
        {saved && <p className="text-sm text-green-700">푸시 설정이 저장되었습니다.</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </div>
  )
}
