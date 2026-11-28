'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { memo } from 'react'
import { ChevronLeft, LogOut, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { signOut } from '@/app/(auth)/login/actions'
import type { NavItem } from './nav-items'
import { BranchSwitcher, type BranchOption } from './branch-switcher'
import { AcademySwitcher, type AcademyOption } from './academy-switcher'
import { SocialLinks } from './social-links'

interface SidebarProps {
  navItems: NavItem[]
  /** 메뉴 href별 숫자 배지 */
  badges?: Record<string, number>
  isCollapsed: boolean
  isMobileOpen: boolean
  userName: string
  userRole: string
  academyName?: string | null
  businessName?: string | null
  branches?: BranchOption[]
  selectedBranchId?: string
  /** 여러 학원에 가입된 교사·학생의 학원 목록 (2개 이상일 때만 전환 메뉴 표시) */
  academies?: AcademyOption[]
  currentProfileId?: string
  onToggleCollapse: () => void
  onCloseMobile: () => void
}

const ROOT_HREFS = new Set(['/owner', '/teacher', '/student', '/admin'])

// 개별 NavLink를 memoize하여 pathname이 바뀌어도 활성/비활성 변화가 없는 링크는 리렌더 스킵
const NavLink = memo(function NavLink({
  item,
  collapsed,
  isActive,
  isGroupActive = false,
  isChild = false,
  badge,
  onClick,
}: {
  item: NavItem
  collapsed: boolean
  isActive: boolean
  /** 하위 메뉴가 활성인 상위 메뉴 */
  isGroupActive?: boolean
  isChild?: boolean
  badge?: number
  onClick?: () => void
}) {
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      prefetch
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      aria-label={badge ? `${item.label} (기한 지난 할 일 ${badge}건)` : undefined}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'relative flex items-center gap-3 mx-2 px-3 rounded-lg text-sm font-medium transition-colors',
        isChild ? 'ml-7 py-2 min-h-[40px]' : 'py-2.5',
        collapsed ? 'justify-center' : '',
        isActive
          ? 'bg-primary-700 text-white'
          : isGroupActive
            ? 'text-white hover:bg-primary-800'
            : 'text-blue-200 hover:bg-primary-800 hover:text-white',
      )}
    >
      <Icon size={isChild ? 16 : 18} className="shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
      {!!badge &&
        (collapsed ? (
          <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-accent-red" />
        ) : (
          <span className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-accent-red text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
            {badge > 99 ? '99+' : badge}
          </span>
        ))}
    </Link>
  )
})

function isPathActive(pathname: string, href: string) {
  if (pathname === href) return true
  if (ROOT_HREFS.has(href)) return false
  return pathname.startsWith(href + '/')
}

// 여러 메뉴가 동시에 매칭될 경우(예: /owner/tests, /owner/tests/questions)
// 가장 구체적인(긴 href) 메뉴 하나만 활성화 (하위 메뉴 포함)
function getActiveHref(pathname: string, navItems: NavItem[]) {
  let active: string | null = null
  for (const item of navItems.flatMap((i) => [i, ...(i.children ?? [])])) {
    if (isPathActive(pathname, item.href) && (!active || item.href.length > active.length)) {
      active = item.href
    }
  }
  return active
}

/** 상위 메뉴 + (펼친 사이드바에서 해당 경로 안일 때) 하위 메뉴 */
function NavTree({
  navItems,
  pathname,
  activeHref,
  collapsed,
  badges,
  onClick,
}: {
  navItems: NavItem[]
  pathname: string
  activeHref: string | null
  collapsed: boolean
  badges?: Record<string, number>
  onClick?: () => void
}) {
  return (
    <>
      {navItems.map((item) => {
        const groupOpen = !!item.children?.length && isPathActive(pathname, item.href)
        return (
          <div key={item.href} className="space-y-0.5">
            <NavLink
              item={item}
              collapsed={collapsed}
              // 접힌 사이드바에서는 하위 메뉴가 안 보이므로 상위 메뉴를 활성 표시
              isActive={item.href === activeHref || (collapsed && groupOpen)}
              isGroupActive={groupOpen}
              badge={badges?.[item.href]}
              onClick={onClick}
            />
            {groupOpen &&
              !collapsed &&
              item.children!.map((child) => (
                <NavLink
                  key={child.href}
                  item={child}
                  collapsed={false}
                  isChild
                  isActive={child.href === activeHref}
                  onClick={onClick}
                />
              ))}
          </div>
        )
      })}
    </>
  )
}

// 렌더 함수 밖에 정의해야 한다. 안에서 정의하면 상태 변경(모바일 사이드바 닫기 등) 시
// 컴포넌트가 새로 만들어져 form이 언마운트되고, 제출이 취소되어 로그아웃이 동작하지 않는다.
function LogoutBtn({ collapsed }: { collapsed: boolean }) {
  return (
    <form action={signOut}>
      <button
        type="submit"
        title={collapsed ? '로그아웃' : undefined}
        className={cn(
          'flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-blue-200 hover:bg-primary-800 hover:text-white transition-colors',
          collapsed ? 'justify-center' : 'mx-2'
        )}
      >
        <LogOut size={18} className="shrink-0" />
        {!collapsed && <span>로그아웃</span>}
      </button>
    </form>
  )
}

export function Sidebar({
  navItems,
  badges,
  isCollapsed,
  isMobileOpen,
  userName,
  userRole,
  academyName,
  businessName,
  branches,
  selectedBranchId,
  academies,
  currentProfileId,
  onToggleCollapse,
  onCloseMobile,
}: SidebarProps) {
  const showAcademySwitcher = !!academies && academies.length > 1 && !!currentProfileId
  const pathname = usePathname()
  const activeHref = getActiveHref(pathname, navItems)

  // 로고에 표시할 이름: businessName > academyName > '위고업잉글리시'
  const displayName = businessName || academyName || '위고업잉글리시'
  const isSuperAdmin = !academyName && !businessName

  return (
    <>
      {/* ── 데스크톱 사이드바 ─────────────────────── */}
      <aside
        className={cn(
          'hidden md:flex flex-col h-screen bg-primary-900 shrink-0 transition-all duration-200 ease-in-out',
          isCollapsed ? 'w-[68px]' : 'w-64'
        )}
      >
        {/* 로고 영역 */}
        <div className="relative flex items-center h-16 border-b border-primary-800 shrink-0 px-3">
          {isCollapsed ? (
            /* 접힌 상태: 원형 이니셜 + 위고업잉글리시 워드마크 */
            <button
              onClick={onToggleCollapse}
              title="사이드바 펼치기"
              className="flex flex-col items-center gap-1 w-full hover:opacity-80 transition-opacity"
            >
              <div className="w-8 h-8 rounded-full bg-primary-700 flex items-center justify-center text-white font-bold text-sm shrink-0">
                {displayName.charAt(0)}
              </div>
              <span className="text-[10px] text-gray-400 leading-none">위고업잉글리시</span>
            </button>
          ) : (
            /* 펼친 상태: 텍스트 이름 + 위고업잉글리시 워드마크 */
            <>
              <div className="min-w-0 flex-1">
                {isSuperAdmin ? (
                  <>
                    <p className="text-lg font-bold text-white truncate leading-tight">위고업잉글리시</p>
                    <p className="text-xs text-gray-400">Admin</p>
                  </>
                ) : (
                  <>
                    <p className="text-lg font-bold text-white truncate leading-tight">{displayName}</p>
                    <p className="text-xs text-gray-400">위고업잉글리시</p>
                  </>
                )}
              </div>
              <button
                onClick={onToggleCollapse}
                className="p-1.5 rounded-md text-blue-200 hover:bg-primary-800 hover:text-white shrink-0 transition-colors"
                title="사이드바 접기"
              >
                <ChevronLeft size={16} />
              </button>
            </>
          )}
        </div>

        {/* 지점 선택기 (학원장 + 다지점 플랜) */}
        {branches && branches.length > 0 && (
          <div className="pt-2 pb-1 border-b border-primary-800">
            <BranchSwitcher
              branches={branches}
              selectedId={selectedBranchId ?? 'all'}
              collapsed={isCollapsed}
            />
          </div>
        )}

        {/* 학원 선택기 (여러 학원에 가입된 교사·학생) */}
        {showAcademySwitcher && (
          <div className="pt-2 pb-1 border-b border-primary-800">
            <AcademySwitcher
              academies={academies}
              currentProfileId={currentProfileId}
              collapsed={isCollapsed}
            />
          </div>
        )}

        {/* 내비게이션 */}
        <nav className="flex-1 py-3 space-y-0.5 overflow-y-auto">
          <NavTree
            navItems={navItems}
            pathname={pathname}
            activeHref={activeHref}
            collapsed={isCollapsed}
            badges={badges}
          />
        </nav>

        {/* 하단: 사용자 정보 + 로그아웃 */}
        <div className="border-t border-primary-800 py-3">
          <SocialLinks collapsed={isCollapsed} />
          {!isCollapsed && (
            <div className="flex items-center gap-3 px-5 py-2 mb-1">
              <div className="w-8 h-8 rounded-full bg-primary-700 flex items-center justify-center text-white text-sm font-semibold shrink-0">
                {userName.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">{userName}</p>
                <p className="text-xs text-blue-200">{userRole}</p>
              </div>
            </div>
          )}
          <LogoutBtn collapsed={isCollapsed} />
        </div>
      </aside>

      {/* ── 모바일 오버레이 백드롭 ───────────────── */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* ── 모바일 사이드바 ──────────────────────── */}
      <aside
        className={cn(
          'app-safe-fixed fixed inset-y-0 left-0 z-50 flex flex-col w-72 bg-primary-900 md:hidden transition-transform duration-200 ease-in-out',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* 로고 + 닫기 */}
        <div className="flex items-center justify-between h-16 border-b border-primary-800 px-4 shrink-0">
          <div className="min-w-0">
            {isSuperAdmin ? (
              <>
                <p className="text-lg font-bold text-white truncate leading-tight">위고업잉글리시</p>
                <p className="text-xs text-gray-400">Admin</p>
              </>
            ) : (
              <>
                <p className="text-lg font-bold text-white truncate leading-tight">{displayName}</p>
                <p className="text-xs text-gray-400">위고업잉글리시</p>
              </>
            )}
          </div>
          <button
            onClick={onCloseMobile}
            className="p-1.5 rounded-md text-blue-200 hover:bg-primary-800 hover:text-white transition-colors shrink-0"
            aria-label="닫기"
          >
            <X size={18} />
          </button>
        </div>

        {/* 지점 선택기 (모바일) */}
        {branches && branches.length > 0 && (
          <div className="pt-2 pb-1 border-b border-primary-800">
            <BranchSwitcher
              branches={branches}
              selectedId={selectedBranchId ?? 'all'}
              collapsed={false}
            />
          </div>
        )}

        {/* 학원 선택기 (모바일) */}
        {showAcademySwitcher && (
          <div className="pt-2 pb-1 border-b border-primary-800">
            <AcademySwitcher
              academies={academies}
              currentProfileId={currentProfileId}
              collapsed={false}
            />
          </div>
        )}

        {/* 내비게이션 */}
        <nav className="flex-1 py-3 space-y-0.5 overflow-y-auto">
          <NavTree
            navItems={navItems}
            pathname={pathname}
            activeHref={activeHref}
            collapsed={false}
            badges={badges}
            onClick={onCloseMobile}
          />
        </nav>

        {/* 사용자 정보 + 로그아웃 */}
        <div className="border-t border-primary-800 py-3">
          <SocialLinks collapsed={false} />
          <div className="flex items-center gap-3 px-5 py-2 mb-1">
            <div className="w-9 h-9 rounded-full bg-primary-700 flex items-center justify-center text-white text-sm font-semibold shrink-0">
              {userName.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{userName}</p>
              <p className="text-xs text-blue-200">{userRole}</p>
            </div>
          </div>
          <LogoutBtn collapsed={false} />
        </div>
      </aside>
    </>
  )
}
