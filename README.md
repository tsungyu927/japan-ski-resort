# Japan Ski Resort（日本滑雪場互動地圖誌）

以 **React 18 + TypeScript + Tailwind CSS + MapLibre GL JS × OpenFreeMap** 打造的深色機能風日本滑雪場互動地圖誌（目前收錄越後湯澤六大雪場，採資料與邏輯分離設計，方便持續擴充更多日本雪場）。

## 功能特色

- **真實向量地圖（免 API Key）**：整合 MapLibre GL JS 與 OpenFreeMap（支援 `峽灣` / `暗夜` / `地形` 與 `標準 OSM` 圖磚切換），含同源 `maplibre-gl-csp-worker.js` 支援。
- **縮放自動顯示動態雪道＆場內設施**：放大至雪場範圍（或點擊詳情頁按鈕一鍵縮放涵蓋整座雪場）即自動呈現依難易度著色的真實雪道、纜車虛線與場內設施圖釘（`餐廳` / `廁所` / `醫療` / `租借` / `接駁`），皆支援點擊彈窗與圖層篩選。
- **雪場規格總覽表＋並排 PK**：支援依接駁時間、參考票價、S-Turn 評等排序、篩選夜滑，以及任選 2–3 座雪場並排對照。
- **行前與單板練功檢查清單**：內建裝備檢查表與通用避坑提醒，支援新增／刪除個人自訂項目並自動保存於瀏覽器 `localStorage`。
- **響應式設計**：桌機為左右分割面板；手機為全螢幕地圖搭配 Google Maps 風格三段式底部滑動抽屜。

## 快速啟動

```bash
npm install
npm run dev
```

建置正式靜態檔（輸出至 `dist/`，可直接部署至 GitHub Pages、Vercel 或 Cloudflare Pages）：

```bash
npm run build
npm run preview
```

## 資料與邏輯架構（如何新增雪場）

所有雪場與頁面設定皆集中於 `src/data/`，元件與邏輯（`src/lib/`、`src/hooks/`、`src/components/`）不含任何寫死的雪場 ID：

- `src/data/resorts.json`：雪場基本資料、座標、營業時間、雪票、接駁、租借與 S-Turn 攻略。新增一座雪場只需在陣列尾端加入一筆物件即可自動顯示於地圖、比較表與 PK。
- `src/data/trails.json`：各雪場動態雪道（`runs`）、纜車（`lifts`）、場內設施圖釘（`pois`）與涵蓋範圍（`boundsByResort`）。
- `src/data/siteConfig.json`：網站標題、雪季標籤、中心交通樞紐與預設地圖視角。
- `src/data/checklist.json`：預設行前檢查清單與行前通用提醒。
