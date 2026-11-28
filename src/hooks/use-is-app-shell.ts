'use client'

import { useEffect, useState } from 'react'
import { isAppShellUserAgent } from '@/lib/app-shell'

/** 클라이언트에서 모바일 앱(WebView) 여부. 첫 렌더는 false(서버와 일치), 마운트 후 판정 */
export function useIsAppShell(): boolean {
  const [isApp, setIsApp] = useState(false)
  useEffect(() => {
    setIsApp(isAppShellUserAgent(navigator.userAgent))
  }, [])
  return isApp
}
