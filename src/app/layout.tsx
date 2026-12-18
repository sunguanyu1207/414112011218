import type { Metadata, Viewport } from "next";
import { Noto_Sans_TC } from "next/font/google";
import "./globals.css";

const notoSansTC = Noto_Sans_TC({
  variable: "--font-noto-tc",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "楠梓食光地圖｜高雄楠梓區餐廳推薦與即時營業探索",
  description:
    "專為高大學生、楠梓園區上班族與在地居民打造的美食探索地圖。支援生活圈篩選、台灣時間即時營業過濾、GPS 距離排序與隨機抽卡推薦。",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#EA580C",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant" className={`${notoSansTC.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#FAF8F5] text-stone-900 font-sans selection:bg-orange-200 selection:text-orange-950">
        {children}
      </body>
    </html>
  );
}
