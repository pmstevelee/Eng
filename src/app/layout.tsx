import type { Metadata, Viewport } from "next";
import { APP_SHELL_UA_MARKER } from "@/lib/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "위고업잉글리시",
  description: "영어학원 학습관리 시스템",
};

// 모바일 앱(WebView)이 노치·홈 바 영역까지 그리도록 cover. 여백은 globals.css 의 safe-area 규칙이 처리
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// 첫 페인트 전에 앱 여부를 <html data-app-shell> 로 표시 → 결제 링크가 잠깐이라도 보이지 않게
const APP_SHELL_SCRIPT = `if(navigator.userAgent.indexOf(${JSON.stringify(APP_SHELL_UA_MARKER)})!==-1){document.documentElement.setAttribute('data-app-shell','')}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: APP_SHELL_SCRIPT }} />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" />
      </head>
      <body>{children}</body>
    </html>
  );
}
