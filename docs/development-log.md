# FigureHub 開發紀錄

## 2026-11-29

### feat(mobile): 後台各頁面手機版排版

**變更檔案**
- `src/lib/useIsMobile.ts`（新增）
- `src/app/globals.css`
- `src/app/admin/layout.tsx`
- `src/components/AdminNav.tsx`
- `src/components/Modal.tsx`
- `src/components/FigureForm.tsx`
- `src/app/admin/figures/new/page.tsx`、`src/app/admin/figures/[id]/edit/page.tsx`
- `src/app/admin/preorders/new/page.tsx`、`src/app/admin/preorders/[id]/edit/page.tsx`
- `src/app/admin/page.tsx`
- `src/components/AdminFigureList.tsx`
- `src/app/admin/preorders/page.tsx`
- `src/components/AdminPreorderList.tsx`
- `src/components/PreorderMonthlyChart.tsx`
- `src/components/PreorderTimeline.tsx`
- `src/components/ArticleGenerator.tsx`
- `src/components/FigureList.tsx`
- `src/components/FigureDetail.tsx`

**內容**
- 手機斷點與 Tailwind `sm` 一致（< 640px）；新增 `useIsMobile()`（`useSyncExternalStore` + `matchMedia`）。
- 共用：導覽列在手機隱藏重複的 FigureHub 字樣，三個分頁平均分配寬度；編輯 Modal 在手機改為全螢幕；表單卡片內距縮小，模型表單的「銷售方式 / 交易方式 / 售出狀態」改為直排；手機上的 input / select / textarea 字級固定 16px，避免 iOS Safari 聚焦時自動放大。
- 模型列表：統計卡改為「總售出金額」整列 + 三張小卡；工具列改為「搜尋＋排序下拉」與「狀態篩選」兩列，按鈕文字不再被擠成直排；手機一律顯示卡片（隱藏表格 / 卡片切換）；卡片改為縮圖在左、售出狀態與操作按鈕移到底部，觸控按鈕加大到 36px。
- 預購管理：統計卡改為「預購總金額」整列 + 未到貨 / 已到貨兩欄；工具列改為「搜尋＋排序」「到貨篩選」「圖表 / 進度」三列；卡片底部放到貨狀態與操作按鈕。月份圖表在手機降低高度、縮小字級，Y 軸以「萬」為單位；進度總覽月份格改三欄。
- 手機上因沒有表格欄位標題可點，新增排序下拉選單（模型：價格、成交價、狀態、名稱；預購：到貨狀態、發售日、金額、名稱）。
- 刊登文章：售出文 / 競標文切換鈕滿版；模型清單在手機改為名稱一行、價格與標籤第二行，避免名稱被擠掉。
- 前台：賣場篩選列與詳情頁的銷售方式列允許換行，避免窄螢幕溢出。
- 平板以上（≥ 640px）的版面維持不變。

## 2026-10-02

### feat(figure): 新增成交日期欄位（deal_date）

**變更檔案**
- `src/lib/schema.ts`
- `src/lib/dealDate.ts`（新增）
- `src/lib/actions.ts`
- `src/data/figures.ts`
- `src/components/FigureForm.tsx`
- `src/components/FigureDetail.tsx`
- `src/components/HomeFigureList.tsx`
- `src/app/api/ecpay/callback/route.ts`
- `src/app/api/ecpay/result/route.ts`

**資料庫**
- `figures` 新增可為空的 `deal_date date` 欄位（直接以 `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` 套用到 Neon，未經 drizzle migration 檔）。
- 回填既有「已售出」資料：競標 24 筆由結標時間推算；出售 2 筆先用上架日期（台灣時間）。

**內容**
- 首頁表格、卡片與詳情頁的成交日期改讀 `deal_date`，取代原本即時由結標時間推算的做法（移除 `getDealDate()`）。
- 後台模型表單新增「成交日期」欄位，可手動填寫或修改。
- 之後標記為「已售出」而未填日期時自動帶入（`defaultDealDate()`）：競標用結標日、出售用當天（台灣時間）；適用於表單儲存、列表快速切換售出狀態、綠界付款成功。
- 售出狀態改回「未售出 / 準備中」時會清空成交日期。

### feat(home): 首頁與詳情頁顯示成交日期

**變更檔案**
- `src/data/figures.ts`
- `src/components/HomeFigureList.tsx`
- `src/components/FigureDetail.tsx`

**內容**
- 資料庫沒有成交日期欄位，改由結標時間（`bidEndTime`）推算：新增 `getDealDate()`，擷取其中的 `YYYY/MM/DD`。
- 首頁表格新增「成交日期」欄、卡片新增「成交日期」一行；詳情頁（賣場與首頁共用）在已售出時於銷售方式列顯示成交日期。
- 沒有結標時間的模型（例如「出售」）無法推算，顯示「—」。

### feat(home): 首頁模型詳情頁獨立為 /figure/[id]

**變更檔案**
- `src/app/figure/[id]/page.tsx`（新增）
- `src/components/FigureDetail.tsx`（新增）
- `src/app/u/[slug]/figure/[id]/page.tsx`
- `src/components/HomeFigureList.tsx`
- `src/data/figures.ts`

**內容**
- 首頁的表格與卡片改連到新的 `/figure/<id>`，返回連結為「回到首頁」，不再出現「回到 XXX 的收藏」。
- 詳情頁內容抽成共用元件 `FigureDetail`，賣場詳情頁（`/u/<slug>/figure/<id>`）與首頁詳情頁共用，差別只在返回連結。
- 新頁面的 canonical 與 og:url 指回賣場網址，避免重複內容；sitemap 不變。
- 新增 `getUserById()`。

### feat(home): 首頁新增卡片檢視、無限捲動與成交價格排序

**變更檔案**
- `src/components/HomeFigureList.tsx`（新增）
- `src/app/page.tsx`
- `src/data/figures.ts`
- `src/lib/actions.ts`

**內容**
- 首頁成交紀錄可在「表格 / 卡片」之間切換；卡片樣式比照個人賣場的 `FigureCard`（首張照片、狀況、盒況、銷售方式），金額顯示成交價格並附賣家名稱。
- 檢視偏好存在 `localStorage`（`home-view`）；未設定時手機寬度預設卡片、其餘預設表格。
- 無限捲動：每批 24 筆，捲到底部附近時以 `IntersectionObserver` 觸發 server action `loadSoldFigures()` 載入下一批，兩種檢視共用。
- 表格「成交價格」欄標題可點擊排序（低到高 → 高到低 → 取消）；排序在資料庫端以 `coalesce(deal_price, price)` 進行，切換時從第一批重新載入。
- `getSoldFigures()` 改為分頁版本，回傳 `{ items, hasMore }` 並附帶首張照片。

### feat(admin): 模型與預購模型編輯改為彈出式 Modal

**變更檔案**
- `src/components/Modal.tsx`（新增）
- `src/app/admin/@modal/default.tsx`（新增）
- `src/app/admin/@modal/page.tsx`（新增）
- `src/app/admin/@modal/[...catchAll]/page.tsx`（新增）
- `src/app/admin/@modal/(.)figures/[id]/edit/page.tsx`（新增）
- `src/app/admin/@modal/(.)preorders/[id]/edit/page.tsx`（新增）
- `src/app/admin/layout.tsx`

**內容**
- 以 Next.js Parallel Routes + Intercepting Routes 實作：從列表點「編輯」時，編輯表單以大型 Modal（最寬 `max-w-4xl`、最高 92vh、內容可捲動）疊在列表上，網址仍會變成 `/admin/.../edit`。
- 關閉方式：右上角 ×、點背景遮罩、按 Esc（皆為回上一頁）；儲存成功後 server action 導回列表，Modal 自動關閉。
- 直接開啟或重新整理編輯網址時，仍顯示原本的整頁編輯頁。
- `@modal/page.tsx` 與 `[...catchAll]/page.tsx` 回傳 `null`，確保導回列表或其他後台頁面時 Modal 會關閉。

### fix(layout): 左上角 FigureHub 連結固定回首頁

**變更檔案**
- `src/app/layout.tsx`

**內容**
- Logo 連結原本登入後會導到自己的賣場（`/u/<slug>`），改為一律連到首頁 `/`。

### feat(admin): 預購模型列表預設依到貨狀態排序

**變更檔案**
- `src/components/AdminPreorderList.tsx`

**內容**
- 預購模型列表預設以「到貨狀態」遞增排序，未到貨排在上面、已到貨在下面；同狀態內維持原本的建立順序。
- 仍可點欄位標題切換其他排序。

### feat(admin): 預購模型可複製到模型列表

**變更檔案**
- `src/components/AdminPreorderList.tsx`
- `src/components/FigureForm.tsx`
- `src/app/admin/figures/new/page.tsx`

**內容**
- 預購模型的表格與卡片操作區新增「複製」按鈕，連到 `/admin/figures/new?fromPreorder=<id>`。
- 新增模型頁會讀取該筆預購資料（限本人所有），將名稱與價格預填進表單，其餘欄位由使用者確認後送出。
- `FigureForm` 新增 `initial` 預填參數；預購資料本身不會被修改或刪除。
- 表格右側固定欄寬由 156px 調整為 216px 以容納第三顆按鈕。

### refactor(admin): 移除訂單管理模組

**變更檔案**
- `src/app/admin/orders/page.tsx`（刪除）
- `src/components/AdminOrderList.tsx`（刪除）
- `src/data/orders.ts`（刪除）
- `src/app/admin/layout.tsx`
- `src/lib/actions.ts`

**內容**
- 移除後台「訂單管理」頁面、列表元件、`getAllOrders()` 與 `updateOrderStatus()`，並拿掉後台導覽列的入口。
- `orders` 資料表與綠界金流（`/api/ecpay/*`）維持不動，付款流程仍會寫入訂單。

### feat(home): 首頁改為二手模型資訊（成交價格一覽）

**變更檔案**
- `src/app/page.tsx`
- `src/data/figures.ts`

**內容**
- 首頁標題改為「二手模型資訊」，由賣場列表改為列出所有賣家「已售出」模型的成交價格表格。
- 成交價格以 `dealPrice` 為準，無則用原價（與後台總售出金額計算一致）。
- 模型名稱連到模型詳情頁，賣家名稱連到該賣家賣場。
- 新增 `getSoldFigures()`；`getAllSellers()` 仍供 sitemap 使用，予以保留。

### feat(figure): 競標模型詳情頁顯示起標價與最後成交金額

**變更檔案**
- `src/app/u/[slug]/figure/[id]/page.tsx`

**內容**
- 銷售方式為「競標」時，金額改為顯示「起標價」與「最後成交金額」；尚無成交價格時顯示「尚未成交」。
- 銷售方式為「出售」時維持原本的價格顯示。

## 2026-07-24

### fix(admin): 保留預購表格到貨狀態欄並固定在操作欄左側

**變更檔案**
- `src/components/AdminPreorderList.tsx`

**內容**
- 預購模型表格將「到貨狀態」欄位加回可見區，與「操作」欄一起固定在右側。
- 設定右側兩欄固定寬度與層級，避免操作欄覆蓋到貨狀態欄。

### fix(admin): 預購模型表格補上可見的編輯與刪除操作欄

**變更檔案**
- `src/components/AdminPreorderList.tsx`

**內容**
- 預購模型「表格模式」的操作欄改為靠右固定（sticky），避免在窄視窗或水平捲動時看不到編輯/刪除按鈕。
- 操作欄每列背景依奇偶列維持一致，避免固定欄位造成視覺斷層。

## 2026-07-14

### feat(admin): 模型列表售出統計

**變更檔案**
- `src/app/admin/page.tsx`

**內容**
- 後台模型列表頁（`/admin`）頂部統計區，在「總售出金額」旁新增售出狀態數量：
  - 已售出（紅色）
  - 準備中（黃色）
  - 未售出（綠色）
- 總售出金額仍只計算 `soldStatus === "已售出"` 的模型，以成交價格（無則用原價）加總
- 配色與列表售出狀態徽章一致（`AdminFigureList` 的 `SoldStatusBadge`）