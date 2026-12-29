import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Noto_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { translations } from "@/lib/i18n";

const notoSans = Noto_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "900"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-noto-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://title-copy.vercel.app"),
  title: {
    default: translations.en.title,
    template: `%s | ${translations.en.title}`,
  },
  description: translations.en.metadataDescription,
  keywords: [
    "Spotify",
    "Spotify track URL",
    "copy song info",
    "copy song title",
    "copy artist name",
    "music tool",
    "copy to clipboard",
  ],
  authors: [{ name: translations.en.title }],
  creator: translations.en.title,
  publisher: translations.en.title,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: ["ko_KR", "ja_JP"],
    siteName: translations.en.title,
    title: translations.en.title,
    description: translations.en.metadataDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: translations.en.title,
    description: translations.en.metadataDescription,
  },
  verification: {},
  category: "Music Tools",
};

// ThemeContext와 같은 규칙: 저장한 값, 없으면 시스템 설정
const THEME_SCRIPT = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.classList.add(t)}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={notoSans.variable}>
      <head>
        {/* 저장한 테마를 첫 화면을 그리기 전에 적용해 다크 화면이 번쩍이지 않게 한다 */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="font-body">
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
