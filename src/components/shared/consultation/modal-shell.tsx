'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import type { LucideIcon } from 'lucide-react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

const noopSubscribe = () => () => {}

type ModalShellProps = {
  title: string
  icon?: LucideIcon
  onClose: () => void
  children: React.ReactNode
  size?: 'md' | 'lg' | 'xl'
}

/**
 * 상담관리 다이얼로그 공통 틀 (기존 학생 추가 다이얼로그와 동일한 스타일)
 *
 * 모바일 앱(WebView)에서 멈춤 방지:
 * - <body> 바로 아래로 포털 → 뒤쪽 <main> 스크롤 영역과 터치가 엉키지 않음
 * - 높이는 vh 대신 dvh − safe-area (iOS 주소창·홈 바 높이 차이로 하단 버튼이 화면 밖으로 밀리지 않게)
 * - 내용 영역만 스크롤, 스크롤이 바깥으로 번지지 않음(overscroll-contain)
 */
export function ModalShell({ title, icon: Icon, onClose, children, size = 'md' }: ModalShellProps) {
  // 하이드레이션 중에는 false(서버와 같게 제자리), 버튼을 눌러 여는 경우는 처음부터 true → 바로 포털
  const canPortal = useSyncExternalStore(noopSubscribe, () => true, () => false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const modal = (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 overscroll-contain pt-[var(--app-safe-top)]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'bg-white rounded-t-2xl sm:rounded-2xl w-full sm:mx-4 max-h-[calc(100dvh-var(--app-safe-top)-0.75rem)] sm:max-h-[92dvh] flex flex-col border border-gray-200 pb-[var(--app-safe-bottom)] sm:pb-0',
          size === 'md' ? 'sm:max-w-md' : size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-5xl',
        )}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-gray-200 shrink-0">
          <div className="flex items-center gap-2">
            {Icon && <Icon size={18} className="text-primary-700" />}
            <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
  )

  return canPortal ? createPortal(modal, document.body) : modal
}

export const inputClass =
  'w-full h-11 px-3 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-500 bg-white focus:outline-none focus:ring-2 focus:ring-primary-700 focus:border-transparent'

export const textareaClass =
  'w-full min-h-[88px] px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-500 bg-white focus:outline-none focus:ring-2 focus:ring-primary-700 focus:border-transparent resize-y'

export function Field({
  label,
  required,
  hint,
  children,
  className,
}: {
  label: string
  required?: boolean
  hint?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label} {required && <span className="text-accent-red">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
    </div>
  )
}

export function FormError({ message }: { message: string }) {
  if (!message) return null
  return <p className="text-sm text-accent-red bg-accent-red-light px-3 py-2 rounded-lg">{message}</p>
}

export function FormActions({
  onCancel,
  pending,
  submitLabel,
  pendingLabel,
  danger,
}: {
  onCancel: () => void
  pending: boolean
  submitLabel: string
  pendingLabel: string
  danger?: boolean
}) {
  return (
    <div className="flex gap-2 pt-1">
      <button
        type="button"
        onClick={onCancel}
        disabled={pending}
        className="flex-1 h-11 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
      >
        취소
      </button>
      <button
        type="submit"
        disabled={pending}
        className={cn(
          'flex-1 h-11 rounded-xl text-white text-sm font-medium disabled:opacity-50 transition-colors',
          danger ? 'bg-accent-red hover:opacity-90' : 'bg-primary-700 hover:bg-primary-800',
        )}
      >
        {pending ? pendingLabel : submitLabel}
      </button>
    </div>
  )
}

export function StatusBadge({ className, label }: { className: string; label: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', className)}>
      {label}
    </span>
  )
}

/** 방치 표시 (마지막 활동 후 기준 일수 경과) */
/** 확인 전 웹 상담신청(신규·재문의) 표시 */
export function WebInquiryBadge() {
  return (
    <span
      title="확인하지 않은 웹 상담신청이 있습니다"
      className="inline-flex items-center rounded-full bg-primary-700 text-white px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap"
    >
      웹 신청
    </span>
  )
}

export function StaleBadge() {
  return (
    <span
      title="마지막 활동 후 기준 일수가 지났습니다"
      className="inline-flex items-center rounded-full bg-accent-gold-light text-[#9A6B00] px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap"
    >
      방치
    </span>
  )
}

/** 개인정보 파기된 문의 */
export function PurgedBadge() {
  return (
    <span
      title="보관기간이 지나 개인정보가 파기되었습니다"
      className="inline-flex items-center rounded-full bg-gray-100 text-gray-700 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap"
    >
      파기됨
    </span>
  )
}
