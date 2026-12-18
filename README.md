# 楠梓食光地圖｜高雄市楠梓區美食推薦網站

專為 **高大學生、楠梓科技產業園區上班族與在地居民** 打造的動態餐廳推薦網站，可免費部署於 **Vercel Hobby + Supabase 免費方案**。

## 核心功能

- **桌面雙欄 / 手機一鍵切換**：桌機左列表右地圖，手機底部浮動按鈕一鍵切換清單與全螢幕地圖，點選地標即顯示預覽卡片。
- **免費圖資整合**：採用 **Leaflet + OpenStreetMap / CARTO Voyager**，免信用卡、無 API 計費上限。
- **台灣時間 (`Asia/Taipei`) 即時營業引擎**：支援午休空班、跨夜宵夜（例如 `17:30-02:00`）、公休日計算，準確顯示「營業中 / 即將打烊 / 休息中 / 今日公休」。
- **多維度篩選 + 防呆機制**：支援楠梓四大生活圈（高大特區、楠梓火車站、後勁/捷運站、德賢/右昌商圈）、價位帶、料理分類、情境標籤、GPS 距離排序；結果為 0 間時自動提供放寬條件推薦。
- **選擇困難抽卡**：點擊「隨機選一間」從目前符合篩選的餐廳抽出 1 間，並附 Google Maps 導航連結。
- **社區互動與資料維護**：
  - 免登入即可按讚（搭配安全 RPC 與本地狀態紀錄）
  - Google 一鍵登入後可評分留言、推薦楠梓新店投稿（進入審核佇列）
  - 任何人皆可回報歇業或營業時間有誤

## 本地開發

```bash
npm install
npm run dev
```

未設定 `.env.local` 時會自動以 **本地展示模式** 載入內建 18 間楠梓精選種子店家，方便立即預覽介面與地圖。

## 連接 Supabase 與部署到 Vercel

1. **建立 Supabase 專案**：前往 [Supabase](https://supabase.com) 建立免費專案。
2. **建立資料表與權限**：在 Supabase SQL Editor 依序執行：
   - `supabase/schema.sql`
   - `supabase/seed.sql`
3. **開啟 Google OAuth 登入**：
   - Supabase Dashboard -> Authentication -> Providers -> Google，填入 Google Cloud OAuth Client ID & Secret。
   - 在 Authentication -> URL Configuration 的 Redirect URLs 加入：
     - `http://localhost:3000/auth/callback`
     - `https://你的專案.vercel.app/auth/callback`
4. **設定環境變數**：複製 `.env.example` 為 `.env.local`（本地）或在 Vercel Project Settings -> Environment Variables 加入：
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL`
5. **部署上線**：將專案推上 GitHub 後匯入 Vercel 即可自動部署（已於 `next.config.ts` 設定 `images: { unoptimized: true }` 避免消耗免費圖片最佳化額度）。
