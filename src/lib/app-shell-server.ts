import 'server-only'

import { headers } from 'next/headers'
import { getAppShellPlatform, isAppShellUserAgent, type AppShellPlatform } from '@/lib/app-shell'

/** 서버 컴포넌트·Server Action에서 현재 요청이 모바일 앱(WebView)에서 왔는지 */
export async function isAppShell(): Promise<boolean> {
  const headerList = await headers()
  return isAppShellUserAgent(headerList.get('user-agent'))
}

export async function getRequestAppShellPlatform(): Promise<AppShellPlatform | null> {
  const headerList = await headers()
  return getAppShellPlatform(headerList.get('user-agent'))
}
