'use client'

import { useEffect } from 'react'
import { APP_SHELL_UA_MARKER } from '@/lib/app-shell'

const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]'

function isEditing(): boolean {
  const el = document.activeElement
  return !!el && el instanceof HTMLElement && el.matches(EDITABLE_SELECTOR)
}

/**
 * 모바일 앱(WebView) 전용 화면 보정 — 웹에서는 아무것도 하지 않는다.
 *
 * 대시보드는 화면 높이에 고정된 레이아웃(html 은 스크롤되지 않음)이라,
 * 모달 입력칸을 누르면 iOS WebView 가 키보드 위로 입력칸을 올리려고 문서 전체를 밀어 올린다.
 * 키보드가 내려간 뒤에도 그 위치가 남으면 화면이 어긋나고 터치가 엉뚱한 곳에 먹어 "멈춘" 것처럼 보인다.
 * → 입력이 끝나면(포커스가 입력칸을 벗어나고 키보드가 내려가면) 문서 위치를 맨 위로 되돌린다.
 *
 * 입력칸 포커스 시 자동 확대를 막는 viewport maximum-scale=1 은 루트 레이아웃 인라인 스크립트가 넣고,
 * 메타 태그 순서 때문에 못 넣었을 때를 대비해 여기서 한 번 더 확인한다.
 */
export function AppViewportFix() {
  useEffect(() => {
    if (!navigator.userAgent.includes(APP_SHELL_UA_MARKER)) return

    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
    if (meta && !meta.content.includes('maximum-scale')) {
      meta.setAttribute('content', `${meta.content}, maximum-scale=1`)
    }

    let timer: ReturnType<typeof setTimeout> | undefined
    const resetScroll = () => {
      clearTimeout(timer)
      // 다음 입력칸으로 포커스가 옮겨가는 중이면 그대로 둔다 (키보드 유지)
      timer = setTimeout(() => {
        if (isEditing()) return
        if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0)
      }, 100)
    }

    const viewport = window.visualViewport
    document.addEventListener('focusout', resetScroll)
    viewport?.addEventListener('resize', resetScroll)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('focusout', resetScroll)
      viewport?.removeEventListener('resize', resetScroll)
    }
  }, [])

  return null
}
