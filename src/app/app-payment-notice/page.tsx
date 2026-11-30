import type { Metadata } from 'next'
import Link from 'next/link'
import { Info } from 'lucide-react'

export const metadata: Metadata = {
  title: '위고업잉글리시',
}

/**
 * 모바일 앱(WebView)에서 결제·구독·크레딧 구매 경로로 들어왔을 때 미들웨어가 보여주는 안내.
 * 스토어 결제 정책 때문에 외부 결제 링크·웹사이트 주소 링크는 물론 "웹에서 이용하세요" 같은 유도 문구도 넣지 않는다.
 */
export default function AppPaymentNoticePage() {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-gray-50 px-6">
      <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary-700/10">
          <Info className="h-6 w-6 text-primary-700" />
        </div>
        <h1 className="text-lg font-bold text-gray-900">앱에서는 이용할 수 없는 화면이에요</h1>
        <p className="mt-2 text-sm text-gray-500">
          이 기능은 앱에서 제공하지 않아요.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary-700 text-sm font-semibold text-white hover:bg-primary-800"
        >
          홈으로
        </Link>
      </div>
    </main>
  )
}
