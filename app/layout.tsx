import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import localFont from "next/font/local";

import { loader, meta } from "@/content/client";
import { palette, themeCssVars } from "@/content/theme";
import { sprite } from "@/lib/assets";
import "./globals.css";

/*
  Foresta Monesta là font khách gửi kèm file thiết kế (brand/design-source).
  Đã kiểm tra đủ bộ dấu tiếng Việt (ơ ư đ, dấu chồng) nên dùng thẳng cho mọi
  tiêu đề có dấu. Tên cô dâu chú rể ở hero là hình vector lấy từ PDF, không
  phụ thuộc font.

  Montserrat lấy từ Google Fonts (có subset vietnamese) và khai cả italic
  thật — italic giả do trình duyệt kéo nghiêng làm méo dấu.
*/
const display = localFont({
  src: "./fonts/Foresta-Monesta.ttf",
  variable: "--ff-display",
  display: "swap",
});

const body = Montserrat({
  variable: "--ff-body",
  subsets: ["latin", "vietnamese"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(meta.siteUrl),
  title: meta.title,
  description: meta.description,
  openGraph: {
    title: meta.title,
    description: meta.description,
    locale: meta.locale,
    images: [{ url: meta.ogImage }],
  },
  twitter: { card: "summary_large_image", images: [meta.ogImage] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  /* Cho layout chạm tới sát tai thỏ — đó là điều làm env(safe-area-inset-*)
     trong globals.css có tác dụng. */
  viewportFit: "cover",
  themeColor: palette.wine,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const whiteLily = loader.enabled ? sprite("lily-white-bloom") : null;
  const redLily = loader.enabled ? sprite("lily-red-bloom") : null;

  return (
    <html
      lang={meta.lang}
      className={`${display.variable} ${body.variable}`}
    >
      <head>
        {/* Token của content/theme.ts, in ra dưới dạng CSS variable */}
        <style>{themeCssVars()}</style>
        {whiteLily ? (
          <link rel="preload" as="image" href={whiteLily.src} fetchPriority="high" />
        ) : null}
        {redLily ? <link rel="preload" as="image" href={redLily.src} /> : null}
        {/* JS tắt thì không ai làm chúng hiện — trả lại opacity và ẩn màn loader */}
        <noscript>
          <style>{`[data-reveal],[data-fly]{opacity:1 !important}.page-loader{display:none !important}`}</style>
        </noscript>
      </head>
      <body>{children}</body>
    </html>
  );
}
