# FigureHub 開發紀錄

## 2026-12-27

### security: 全面檢查後的五項修正

**變更檔案**
- `src/data/figures.ts`、`src/lib/actions.ts`、`src/components/FigureForm.tsx`
- `src/lib/validation.ts`、`src/lib/gdrive.ts`
- `next.config.ts`、`scripts/export-csv.ts`
- `package.json`、`package-lock.json`

**內容**
- 賣場頁、後台與刊登文章只讀取當頁模型的照片，不再讀整張 `figure_media`。原本任何帳號塞大量資料，就會超過 Neon 單次 64 MB 的回應上限，讓所有人的頁面打不開。
- 每個帳號上限改為 500 筆模型（原本 3,000）、照片加影片共 10,000 個；單筆模型維持 100 個。已超過上限的人仍可儲存沒有增加數量的修改。
- 模型表單輸入或數量不符規定時，在表單顯示訊息並保留填好的內容；原本會跳到錯誤頁。`createFigure`、`updateFigure` 失敗時回傳 `{ error }`。
- 照片與影片只收 `drive.google.com` 的檔案連結，取出檔案 ID 後由後端重組成固定網址再儲存；公開頁不會載入其他網站的圖片。手動貼上的分享連結會自動轉換。
- 關閉 `/_next/image`（`images.unoptimized`）：網站沒有使用 `next/image`，但任何人都能拿它縮圖、用掉免費額度。
- `npm run export:csv`：開頭是 `=`、`+`、`-`、`@`（含全形）的文字前面加上 `'`，避免 Excel 當成公式執行。用程式讀回時要去掉這個 `'`。
- 更新 `next` 16.5.3（含 12/15 安全更新）與 `es-toolkit` 1.54.0。`npm audit` 當時沒有列出 Next.js 這批漏洞，不能只靠它判斷。
- 沒有資料庫結構變更。

### feat(figure): 影片改為截圖，點了另開 Google 雲端硬碟

**變更檔案**
- `src/components/FigureVideo.tsx`、`src/lib/gdrive.ts`
- `next.config.ts`
- `src/app/api/drive/video/[fileId]/route.ts`、`src/lib/videoBudget.ts`（刪除）

**內容**
- 詳情頁的影片只顯示截圖與播放鈕，點了用新分頁開啟 Google 雲端硬碟的影片頁。影片不再經過 Vercel，不計入傳輸用量，也不需要 API Key。
- 代價：Drive 播放器會有聲音，網站無法預設靜音；買家會離開網站觀看（原分頁保留）。
- 連結只用檔案 ID 組成 `https://drive.google.com/file/d/<ID>/view`，不直接使用登記的網址（任何登入者都能填寫）。讀不出 ID 時只顯示說明、不給連結；截圖載入失敗時仍保留播放鈕與連結。
- 框依截圖判斷直式 9:16 或橫式 16:9，最高 75svh。
- 移除站內播放器、影片轉送路徑、流量上限與該路徑的標頭；CSP 的 `frame-src` 不再允許 `drive.google.com`。先前建議的 Vercel 防火牆限流也不需要了。
- 測過不用金鑰、讓瀏覽器直接播放 Drive 下載網址：Google 對其他網站嵌入的請求一律回 403，不可行。

### security: 影片轉送路徑與公開頁資料修正

**變更檔案**
- `src/app/api/drive/video/[fileId]/route.ts`
- `src/lib/videoBudget.ts`（新增）
- `next.config.ts`
- `src/data/figures.ts`、`src/components/FigureList.tsx`

**內容**
- 影片轉送只放行影片類型（mp4、quicktime、avi、webm、mkv），其他一律回 415，不再照抄 Drive 回傳的類型；開放任何人登入，登記的檔案內容不可信任。這個路徑另外設定 `default-src 'none'; sandbox` 的 CSP 與 `Cross-Origin-Resource-Policy: same-origin`（其他網站不能嵌入）。
- 影片維持不用登入就能看。沒指定結尾的請求每次最多回傳 8 MB，瀏覽器會自動接著要下一段；有指定結尾的範圍（iPhone）原樣轉送，因為縮短可能無法播放。
- 每個伺服器執行個體每 24 小時最多轉送 2 GB，用完回 429，前台自動改用 Google Drive 播放器。計數在記憶體裡，重新部署或閒置回收會歸零。
- 尚未設定：Vercel 防火牆限流（在 Vercel 後台，不在程式裡）。建議同一 IP 對 `/api/drive/video/` 每 10 分鐘最多 300 次請求。
- 賣場頁與首頁不再把 `driveFolderUrl`、`userId` 傳給瀏覽器（原本會出現在網頁原始碼）。公開頁改用 `PublicFigure`，後台編輯仍有資料夾連結。

### fix(figure): 影片預設靜音，手機點了看得到完整畫面

**變更檔案**
- `src/components/FigureVideo.tsx`（新增）
- `src/app/api/drive/video/[fileId]/route.ts`（新增）
- `src/components/FigureDetail.tsx`

**內容**
- 原因：影片原本用 Google Drive 的嵌入播放器，預設開聲音，網站無法從外部靜音；直式影片又放在 16:9 的框裡，手機一點就被它的控制列與暗色遮罩蓋住。
- 改用瀏覽器內建的 `<video>`：預設靜音（`muted`）、在頁面內播放（`playsInline`），點了才下載。框依預覽圖判斷直式 9:16 或橫式 16:9，最高 75svh。
- 影片由 `/api/drive/video/[fileId]` 轉送 Drive 原檔並支援 Range（iPhone Safari 播放與跳轉需要）。Drive 下載網址禁止其他網站嵌入，API 網址會暴露 API Key，所以不能直接給前端。只轉送 `figure_media` 裡登記的影片。
- 影片是 iPhone 的 HEVC 原檔，不支援的瀏覽器會自動換回 Drive 播放器（框已改為直式，但會有聲音）。
- 注意：影片流量會經過 Vercel，計入方案的傳輸用量（每支約 15–100 MB）。

## 2026-12-24

### feat(mobile): 四個小修（標籤、成交價、預購排序、手機表格）

**變更檔案**
- `src/components/HomeFigureList.tsx`、`FigureCard.tsx`、`SellerFigureTable.tsx`
- `src/components/AdminFigureList.tsx`、`AdminPreorderList.tsx`、`StickyNameCell.tsx`
- `src/lib/tableStyles.ts`

**內容**
- 已售出的卡片不再顯示「出售」標籤，競標仍標示。
- 後台模型卡片以成交價為主，定價／起標價改小字並提高對比；表格成交價用強調色。
- 預購預設排序：異常 → 未到貨（發售月份近的在前，沒填月份的接在後面）→ 已到貨（最近發售的在前）。
- 手機表格（640px 以下）不再左右捲：首頁留名稱、成交價格、成交日期；賣家頁留名稱、價格、狀態；後台模型留名稱、價格、狀態、編輯；預購留名稱、發售（含狀態）、金額、編輯。刪除與複製在卡片模式。

### feat(mobile): 聯絡按鈕改為 Messenger

**變更檔案**
- `src/lib/sellerContact.ts`、`src/components/ContactBar.tsx`、`src/components/FigureDetail.tsx`

**內容**
- 詳情頁聯絡列的「LINE 詢問」與「複製 ID」改為單一「Messenger 詢問」，連到 `https://m.me/<Facebook ID>`。
- 仍以賣場 slug 對應賣家（`SELLER_FACEBOOK_IDS`），沒設定的賣家不顯示聯絡列。頁尾的 LINE ID 保留。

### feat(mobile): 手機版體驗改善

**變更檔案**
- `src/components/ContactBar.tsx`（新增）
- `src/components/PhotoGallery.tsx`（新增）
- `src/components/MediaEditor.tsx`（新增）
- `src/lib/sellerContact.ts`（新增）
- `src/components/FigureDetail.tsx`、`Footer.tsx`、`FigureForm.tsx`、`AdminFigureList.tsx`
- `src/data/figures.ts`、`src/lib/gdrive.ts`
- `src/app/page.tsx`、`src/app/layout.tsx`、`src/app/globals.css`

**內容**
- 詳情頁聯絡列：未售出的模型在手機底部固定顯示價格、「複製 ID」、「LINE 詢問」，640px 以上為一般區塊；底部以 `env(safe-area-inset-bottom)` 避開 iPhone 橫條（`viewport-fit=cover`）。
- LINE ID 在 `sellerContact.ts` 以賣場 slug 對應：`users` 資料表沒有聯絡方式欄位，沒設定的賣家不顯示聯絡列，避免買家聯絡到別人。日後要讓賣家自行填寫，需新增資料表欄位。
- 詳情頁照片：手機改為左右滑動並顯示張數，桌面維持兩欄；點照片開啟全螢幕檢視（原生 `dialog`，可滑動、方向鍵、Esc 關閉）。
- 首頁：最上方新增「在售中」，列出所有賣家最新上架的未售出模型（`getForSaleFigures()`，最多 12 筆），下方為「成交紀錄」。
- 模型表單：媒體改為縮圖格，點照片設為封面；排序、改連結、刪除在「排序與刪除」模式，按鈕 44px。重新抓取資料夾時，原本的封面還在就保留。縮圖用 `toThumbUrl()` 取小尺寸，儲存的網址不變。
- 後台模型列表：預設新的在前；卡片的刪除與編輯分到兩側並放大；「已售出」改回「未售出」會清掉成交日期，先跳確認。
- 未變更資料庫結構。

## 2026-12-23

### fix(ui): 修正網路慢時照片一直透明

**變更檔案**
- `src/components/SkeletonImage.tsx`

**內容**
- 問題：賣家頁卡片、詳情頁的照片寫在伺服器送出的 HTML 裡，若照片比 JS 先載入完成（例如手機 4G），`onLoad` 在 React 接手前就已觸發、之後不會再觸發，照片已下載卻永遠停在 `opacity-0`，看起來像照片不見。
- 修正：掛載後檢查圖片是否已載入完成（`complete` 且 `naturalWidth > 0`），是的話直接顯示。
- 驗證：在正式站延遲 JS 載入可重現（3 張照片全部載入完成，30 秒後仍透明）；本機以相同方式測試，修正前 3 張都透明，修正後全部顯示。
- 附註：首頁顯示「?」的是沒有照片紀錄的模型（12/23 成交的 40 筆，媒體與雲端資料夾皆為空），與此問題無關，需補上照片資料。

## 2026-12-19

### security: 資安全面檢查與修正

**變更檔案**
- `src/lib/auth.ts`
- `src/data/figures.ts`
- `src/lib/actions.ts`
- `.gitignore`
- `src/app/figure/[id]/page.tsx`、`src/app/u/[slug]/figure/[id]/page.tsx`
- `package.json`、`package-lock.json`

**檢查後確認沒問題的部分**
- 權限：所有後台頁面與 Server Action 都檢查登入與資料擁有者；未綁定資料不可修改，認領僅限管理員。
- 輸入驗證：伺服器端重新驗證所有欄位、列舉、長度；媒體網址只允許 https；ID 檢查 uuid；Drive 資料夾 ID 嚴格比對。
- XSS：React 自動跳脫；JSON-LD 以 `safeJsonLd()` 輸出；內嵌 script 只使用固定字串。
- SQL：全部經 drizzle 參數化。
- 安全標頭：CSP、X-Frame-Options、nosniff、Referrer-Policy、Permissions-Policy、HSTS，並關閉 X-Powered-By。
- 密鑰：Google API Key 只在伺服器使用；git 歷史中沒有提交過 .env 等密鑰檔；`npm audit` 0 個弱點。

**修正**
- 登入只接受 Google 已驗證的 email（`email_verified`）：管理員權限以 email 判斷。
- 新使用者的賣場網址改用 10 碼隨機字串：原本用 email 前綴，Gmail 使用者等於公開 email。既有使用者不變，避免已分享的連結失效。
- 公開頁的 `getUserBySlug()`、`getUserById()` 只查 id、name、slug、avatarUrl，不帶出 email、googleId。
- 每人模型、預購各限 3000 筆（開放任何 Google 帳號登入，避免大量寫入）；公開的 `loadSoldFigures` offset 上限 10000。
- `.gitignore` 排除所有 `.env*`（保留 `.env.example`）。
- 移除未使用的 `jose` 套件。
- 順帶修正：詳情頁分享預覽圖（og:image）網址重複加上網域。
- 驗證：以 PGlite 執行實際的 auth／actions 程式，測試未驗證 email 被拒、隨機 slug 與碰撞重試、公開查詢欄位、數量上限（第 3001 筆被擋、其他帳號不受影響）、offset 上限，全部通過。

**Vercel 設定（需在 Vercel 後台處理，未自動變更）**
- 已停用的綠界付款金鑰（`ECPAY_*`、`NEXT_PUBLIC_ECPAY_ENV`、`NEXT_PUBLIC_ENABLE_CREDIT_CARD`）與未使用的 `JWT_SECRET` 仍在環境變數中，建議刪除。
- 環境變數是 `ADMIN_EMAIL`，程式讀的是 `ADMIN_EMAILS`，認領功能目前對所有人關閉。
- 密鑰類環境變數建議改為 Sensitive（建立後不可讀取）。
- 預覽部署（preview）與正式環境共用同一個資料庫。
- 防火牆為預設設定，沒有速率限制規則。

### feat(ui): 公開頁提示框改成自訂樣式

**變更檔案**
- `src/lib/useTooltip.tsx`（新增）
- `src/components/ClampText.tsx`（新增）
- `src/components/StickyNameCell.tsx`
- `src/components/CardDescription.tsx`
- `src/components/FigureCard.tsx`
- `src/components/HomeFigureList.tsx`

**內容**
- 原本公開頁（首頁、賣家頁）卡片名稱與說明用瀏覽器內建的 `title` 提示框：出現慢、不分是否截斷都會出現、不保留換行樣式且與後台不一致。
- 將後台名稱欄的自訂 tooltip 抽成 `useTooltip()`（fixed 定位、放到 `body` 不被裁切、捲動或調整視窗時關閉）與 `isTruncated()`；`StickyNameCell` 改用它，行為不變。
- 新增 `ClampText`：限制行數的文字，被截斷時滑鼠移入立即顯示完整內容（說明保留換行）。用於首頁、賣家頁卡片名稱，以及卡片與表格的說明（`CardDescription`）。
- 只回應滑鼠（`pointerType === "mouse"`）：卡片整張是連結，手機輕觸直接進詳情頁，不顯示 tooltip。
- 驗證：截斷的名稱與 6 行說明會顯示完整內容（換行保留），未截斷的不顯示；捲動時關閉；手機輕觸不出現；公開頁已無 `title` 屬性；後台名稱與說明圖示的 tooltip、點擊展開照常。

### style(ui): 統一表格名稱欄手機寬度

**變更檔案**
- `src/lib/tableStyles.ts`

**內容**
- 後台模型管理、預購表格的名稱欄手機寬度由 150px 改為 160px，與首頁、賣家頁一致；手機寬度集中由 `NAME_COL_MOBILE_WIDTH` 定義，`NAME_COL_WIDTH`（後台）與 `PUBLIC_NAME_COL`（公開頁）共用。
- 桌面寬度不變：後台固定 240px，公開頁自動寬度（最少 240px）。

### fix(ui): 改用 cookie 記住表格／卡片模式，完全不閃

**變更檔案**
- `src/components/ViewRoot.tsx`（新增）
- `src/lib/useViewMode.ts`
- `src/components/ViewToggle.tsx`
- `src/app/globals.css`
- `src/components/HomeFigureList.tsx`、`FigureList.tsx`、`SellerFigureTable.tsx`、`AdminFigureList.tsx`、`AdminPreorderList.tsx`

**內容**
- 問題：選擇存在 localStorage，伺服器與第一次畫面都讀不到，選過「與預設相反」模式的使用者打開頁面仍會先看到預設模式再切換。
- 選擇改存 cookie（`home-view`、`seller-view`、`admin-view`、`admin-preorder-view`，值為 `table`／`card`，一年，`path=/`）；沒有 cookie 時沿用舊的 localStorage 設定，切換後改寫 cookie 並清掉 localStorage。
- `ViewRoot`：列表外層，伺服器畫面帶一段內嵌 script，在列表畫出前讀 cookie 設定 `data-view`；`globals.css` 依 `data-view`（沒選過時依寬度）隱藏另一種模式（`data-view-pane`）並標示按鈕（`data-view-btn`）。瀏覽器接手後只保留一種模式的 DOM，script 不再輸出。
- `useViewMode` 改用 `useSyncExternalStore`：伺服器與接手時為 `null`（交給 CSS），站內換頁直接在瀏覽器產生時立即是正確模式；沒選過時跟著視窗寬度變化。
- 伺服器不讀 cookie：首頁、賣家頁有 `revalidate = 60` 快取，讀 cookie 會讓每次訪問都重新產生頁面並查資料庫。
- 驗證：首頁、賣家頁、後台模型／預購，在 375／1280 寬度，分別測沒選過、cookie 為相反模式、只有舊 localStorage 三種情況：擋掉 JS 接手時（只有伺服器畫面＋內嵌 script）、接手後、站內換頁都是正確模式；切換會寫入 cookie、重整後維持；React 開發版無 hydration 或 script 警告。

### refactor(ui): 整理共用樣式與元件（畫面不變）

**變更檔案**
- `src/lib/badgeColors.ts`（新增）
- `src/lib/tableStyles.ts`（新增）
- `src/components/AutoGrowTextarea.tsx`（新增）
- `src/components/NoteText.tsx`（由 `PreorderNote.tsx` 改名）
- `src/components/FigureCard.tsx`、`FigureDetail.tsx`、`HomeFigureList.tsx`、`SellerFigureTable.tsx`、`ArticleGenerator.tsx`、`AdminFigureList.tsx`、`AdminPreorderList.tsx`、`StickyNameCell.tsx`、`CardDescription.tsx`、`PreorderTimeline.tsx`、`NameInput.tsx`、`FigureForm.tsx`、`PreorderForm.tsx`

**內容**
- 標籤顏色：狀況、盒況、銷售方式、售出狀態的配色集中到 `badgeColors.ts`（`conditionColor()`、`BOX_COLORS`、`saleMethodColor()`、`soldStatusColor()`），原本散在 7 個檔案、盒況配色表有 3 份。
- 表格樣式：首頁與賣家頁重複的固定名稱欄樣式抽成 `PUBLIC_NAME_COL`；後台的 `NAME_COL_WIDTH`、`STICKY_COL_SHADOW` 也移到 `tableStyles.ts`。放在非 `"use client"` 檔案，伺服器元件（`SellerFigureTable`）也能匯入。
- 自動長高輸入框：原本有 `NameInput`、表單內直接用 hook、產生文章頁自訂元件三種寫法，統一改用 `AutoGrowTextarea`（受控、非受控皆可，自動長高所需的 class 由元件提供，外觀由 `className` 決定）。
- `PreorderNote` 改名為 `NoteText`：此元件也用來顯示模型說明。
- 驗證：以修改前後兩個版本，用同樣資料畫出首頁、賣家頁、後台模型／預購（表格與卡片）、詳情頁、時間軸、兩個表單、產生文章頁，在 375／1280 寬度逐像素比對截圖（含展開說明、在輸入框打字後），全部相同。

### fix(ui): 各頁面顯示一致性小修正

**變更檔案**
- `src/components/HomeFigureList.tsx`
- `src/components/AdminPreorderList.tsx`
- `src/components/FigureForm.tsx`

**內容**
- 首頁表格「狀況」欄由純文字改為彩色標籤，與賣家頁表格、卡片一致。
- 後台預購卡片的備註改為可收合（先顯示三行、可點「顯示全部」），與模型卡片的說明一致。
- 模型「說明」輸入框加上 `maxLength={5000}`，與伺服器驗證上限一致（名稱 200、備註 1000 原本就有）。

### fix(ui): 修正表格／卡片切換閃爍並共用切換邏輯

**變更檔案**
- `src/lib/useViewMode.ts`（新增）
- `src/components/ViewToggle.tsx`（新增）
- `src/components/HomeFigureList.tsx`
- `src/components/FigureList.tsx`
- `src/components/SellerFigureTable.tsx`
- `src/components/AdminFigureList.tsx`
- `src/components/AdminPreorderList.tsx`

**內容**
- 問題：伺服器產生頁面時不知道螢幕寬度，第一次畫面固定用寫死的模式（首頁、後台為表格，賣家頁為卡片），瀏覽器接手後才換成正確模式，造成閃一下（例如賣家頁桌面每次先出現卡片）。
- `useViewMode(storageKey)`：掛載前回傳 `null`（自動），兩種模式都畫出，由 CSS 依寬度只顯示一種（手機卡片、640px 以上表格，`viewClass()` 產生 `max-sm:hidden`／`sm:hidden`）；掛載後換成 localStorage 記住的選擇，沒選過就依寬度決定，之後只保留一種模式的 DOM。
- 只有「選過與預設相反模式」的使用者，打開時仍會先看到預設模式再切換。
- `ViewToggle`：首頁、賣家頁、後台模型管理、預購共用同一個切換按鈕（帶圖示，沿用後台樣式）；自動狀態下依寬度標示目前顯示的模式，並加上 `aria-pressed`。
- `SellerFigureTable` 新增 `className` 參數；移除 `AdminFigureList`、`AdminPreorderList` 設定了但沒用到的 `mounted` 狀態。

### feat(seller): 賣家頁桌面版預設顯示表格

**變更檔案**
- `src/components/FigureList.tsx`

**內容**
- 賣家頁沒有選過模式時，桌面（寬度 640px 以上）預設表格、手機預設卡片，與首頁一致；已選過的訪客維持上次的選擇（`localStorage` 的 `seller-view`）。

### feat(seller): 賣家頁新增表格模式

**變更檔案**
- `src/components/SellerFigureTable.tsx`（新增）
- `src/components/FigureList.tsx`
- `src/components/FigureCard.tsx`

**內容**
- 賣家頁（`/u/[slug]`）篩選器下方新增「表格／卡片」切換，選擇記在 `localStorage`（`seller-view`）。預設維持卡片（公開頁面，不改變訪客原本看到的畫面）。
- 表格欄位：模型名稱、狀況、盒況、交易方式、銷售方式、價格、狀態；標籤配色與卡片一致（`BOX_COLORS` 由 `FigureCard` 匯出共用）。
- 名稱欄固定在左側（手機 160px），名稱連到詳情頁，下方以 `CardDescription` 顯示說明（最多兩行、寬度上限 360px），樣式與首頁表格一致。
- 售出狀態與銷售方式篩選同樣套用於表格。

### feat(home): 首頁表格顯示模型說明

**變更檔案**
- `src/components/HomeFigureList.tsx`
- `src/components/CardDescription.tsx`

**內容**
- 首頁表格模式在名稱欄的名稱下方顯示說明（有填才顯示），與卡片相同：最多兩行、保留換行、長字串可換行，滑鼠移入可看內容。
- 說明區塊限制最寬 360px：桌面版名稱欄為自動寬度，避免長說明把欄位撐寬；手機版名稱欄維持 160px。表格總寬度不變、不會出現水平捲動。
- `CardDescription` 新增 `className` 參數（預設 `mt-2`）以調整間距與寬度。

### feat(seller): 賣家頁卡片顯示模型說明

**變更檔案**
- `src/components/CardDescription.tsx`（新增）
- `src/components/FigureCard.tsx`
- `src/components/HomeFigureList.tsx`

**內容**
- 賣家頁（`/u/[slug]`）卡片在標籤下方顯示說明，與首頁卡片相同：有填才顯示、最多兩行、保留換行、長字串可換行，滑鼠移入可看內容；卡片整張是連結，完整說明在詳情頁。
- 賣家頁資料（`getFiguresBySlug()`）原本就包含說明，不需改查詢。
- 將首頁卡片的說明區塊抽成共用元件 `CardDescription`，首頁與賣家頁共用，首頁顯示不變。

### fix(figure): 詳情頁說明保留換行

**變更檔案**
- `src/components/FigureDetail.tsx`

**內容**
- 詳情頁（`/figure/[id]`、`/u/[slug]/figure/[id]`）的說明原本不保留換行，多行說明會被擠成一段；改用 `whitespace-pre-line`，與首頁卡片、後台顯示一致。
- 同時加上 `wrap-anywhere`，無空白的長字串會換行。

### feat(home): 首頁卡片顯示模型說明

**變更檔案**
- `src/data/figures.ts`
- `src/components/HomeFigureList.tsx`

**內容**
- `getSoldFigures()` 一併取出說明，`SoldFigure` 新增 `description`；為減少首頁傳輸量，只傳前 300 字（超過加「…」）。說明原本就公開顯示於詳情頁，未增加公開資料。
- 首頁卡片模式在標籤下方顯示說明（有填才顯示），最多兩行、保留換行、長字串可換行；滑鼠移入可看內容（`title`）。
- 首頁卡片整張是連結，不放「顯示全部」按鈕（連結內不能放按鈕，點擊也會跳頁）；完整說明請點進詳情頁。
- 表格模式不顯示說明。

### feat(admin): 模型管理卡片模式顯示說明

**變更檔案**
- `src/components/AdminFigureList.tsx`
- `src/components/PreorderNote.tsx`

**內容**
- 模型管理「卡片模式」在標籤下方顯示說明（有填才顯示，保留換行、長字串可換行）。
- 說明上限 5000 字，為避免卡片過長，預設最多顯示 3 行；超出時出現「顯示全部」可展開，展開後可「收合」。3 行以內直接完整顯示、不出現按鈕。
- `PreorderNote` 改為 client component 並新增 `collapsible` 參數；預購卡片、時間軸與表格展開的備註未使用此參數，維持完整顯示。

### feat(admin): 模型表格名稱旁顯示說明圖示

**變更檔案**
- `src/components/AdminFigureList.tsx`
- `src/components/StickyNameCell.tsx`
- `src/components/PreorderNote.tsx`

**內容**
- 模型管理「表格模式」中，有填說明的模型在固定名稱欄的名稱旁顯示圖示（與預購備註相同）：滑鼠移入以 tooltip 顯示完整說明（保留換行），點擊（手機輕觸）於名稱下方展開。
- 搭配「搜尋名稱或說明」，只有說明符合關鍵字時也能直接在列表看到內容。
- `StickyNameCell` 新增 `noteLabel` 參數（預設「備註」），圖示的無障礙名稱依用途顯示「查看說明」或「查看備註」。

### feat(admin): 模型管理搜尋可比對說明內容

**變更檔案**
- `src/components/AdminFigureList.tsx`

**內容**
- 模型管理列表搜尋框改為同時比對名稱與說明（不分大小寫）；表格與卡片模式皆適用。
- 搜尋框提示文字改為「搜尋名稱或說明...」。

### feat(admin): 預購搜尋可比對備註內容

**變更檔案**
- `src/components/AdminPreorderList.tsx`

**內容**
- 預購列表搜尋框改為同時比對名稱與備註（不分大小寫），例如輸入訂單編號即可找到對應預購；表格與卡片模式皆適用。
- 搜尋框提示文字改為「搜尋名稱或備註...」。

### feat(admin): 預購表格名稱旁顯示備註圖示

**變更檔案**
- `src/components/StickyNameCell.tsx`
- `src/components/PreorderNote.tsx`
- `src/components/AdminPreorderList.tsx`

**內容**
- 預購列表「表格模式」中，有填備註的預購會在固定名稱欄的名稱旁顯示備註圖示；沒有備註不顯示。
- 桌面：滑鼠移入圖示，以與名稱相同樣式的 tooltip 顯示完整備註（保留換行）。
- 手機：點擊圖示（或名稱）展開，於名稱下方顯示完整備註，再點一次收合。
- `StickyNameCell` 新增可選的 `note` 參數，tooltip 改為可顯示任意文字；模型管理表格未傳入 `note`，行為不變。
- 備註圖示抽成 `NoteIcon`，與卡片、時間軸的備註共用。

### feat(admin): 預購模型新增備註欄位

**變更檔案**
- `src/lib/schema.ts`
- `src/lib/migrations.ts`
- `src/data/preorders.ts`
- `src/lib/validation.ts`
- `src/lib/actions.ts`
- `scripts/export-csv.ts`
- `src/components/PreorderForm.tsx`
- `src/components/PreorderNote.tsx`（新增）
- `src/components/AdminPreorderList.tsx`
- `src/components/PreorderTimeline.tsx`

**資料庫**
- `preorder_figures` 新增可為空的 `note text` 欄位，既有資料為空值。
- 由程式自動套用：第一次讀寫預購資料前執行 `ALTER TABLE preorder_figures ADD COLUMN IF NOT EXISTS note text`（`ensurePreorderNoteColumn()`），避免新程式部署早於資料庫變更而查詢失敗；冪等，每個伺服器執行個體只執行一次，失敗會在下次重試。`npm run export:csv` 也會先補欄位。
- 已用 PGlite（PostgreSQL）驗證：補欄位前查詢失敗、補欄位重複執行不出錯、舊資料為 null、新增／清空備註正常。

**內容**
- 預購表單新增「備註」欄位（可不填、可換行、上限 1000 字），跟著內容自動長高；位置在預購店家／平台下方。
- 預購列表「卡片模式」與「進度」時間軸明細，有填備註時顯示（保留換行、長字串可換行）；表格模式不顯示。

### fix(admin): 模型表單說明欄位跟著內容長高

**變更檔案**
- `src/components/FigureForm.tsx`

**內容**
- 模型新增／編輯表單（含編輯彈窗）的「說明」欄位原本固定 3 行高，較長的說明需在框內捲動。
- 改用 `useAutoGrow`：載入既有說明時即依內容長高，輸入時跟著長高、刪減時縮回，最少維持 3 行；長字串以 `wrap-anywhere` 換行。
- Enter 仍為換行（不會送出表單）；因高度改為自動計算，移除原本可手動拖曳調整高度（`resize-y`）。

### fix(admin): 產生文章頁說明與備註欄位跟著內容長高

**變更檔案**
- `src/components/ArticleGenerator.tsx`

**內容**
- 售文與競標文的「說明」「備註」共 4 個欄位原本固定 3 行高（`rows={3}`）；競標文預設的說明（手機）與備註（5 行）超出 3 行，需在框內捲動才看得到後段。
- 新增元件內的 `AutoGrowTextarea`（使用 `useAutoGrow`），欄位跟著內容自動長高、最少維持 3 行，刪減內容時會縮回；長字串以 `wrap-anywhere` 換行。
- 因高度改為自動計算，移除原本可手動拖曳調整高度。

### fix(admin): 產生文章頁預覽框跟著內容長高

**變更檔案**
- `src/lib/useAutoGrow.ts`（新增）
- `src/components/NameInput.tsx`
- `src/components/ArticleGenerator.tsx`

**內容**
- 產生文章頁的「預覽文章」原本是固定 300px 高的 textarea，實測 3 件模型時售文約 900px、競標文約 1550px（手機），只看得到 1/3～1/5，需在框內捲動才能確認整篇。
- 預覽框改為跟著文章內容自動長高（最小仍為 300px），切換售文／競標文、勾選模型、手動編輯文字時都會重新計算高度；名稱等長字串以 `wrap-anywhere` 換行。
- 因高度改為自動計算，移除原本可手動拖曳調整高度（`resize-y`）。
- 將 `NameInput` 的自動長高邏輯抽成共用 hook `useAutoGrow`，兩處共用，`NameInput` 行為不變。

### fix(admin): 預購進度時間軸明細完整顯示名稱

**變更檔案**
- `src/components/PreorderTimeline.tsx`

**內容**
- 預購模型「進度」時間軸點開月份後的未到貨明細，名稱原本單行截斷（`truncate`），長名稱看不到後半段。
- 名稱改為完整換行顯示（`wrap-anywhere`，長英文字串也會換行）。
- 手機上價格與「查看」按鈕移到名稱下方並靠右，讓名稱有完整寬度；`sm` 以上維持同一列。
- 月份圖表（`PreorderMonthlyChart`）不顯示名稱，不需調整。

### fix(admin): 產生文章頁模型清單完整顯示名稱

**變更檔案**
- `src/components/ArticleGenerator.tsx`

**內容**
- 產生文章頁（`/admin/generate`）的模型勾選清單，名稱原本單行截斷（`truncate`），長名稱看不到後半段。
- 名稱改為完整換行顯示（`wrap-anywhere`，長英文字串也會換行）。
- 手機上價格與標籤換到名稱下一行，讓名稱有完整寬度；`sm` 以上維持同一行，名稱過長時自行換行。
- 勾選框改為靠上對齊，價格與標籤不換行，避免被擠壓。

### fix(admin): 編輯頁模型名稱輸入框完整顯示長名稱

**變更檔案**
- `src/components/NameInput.tsx`（新增）
- `src/components/FigureForm.tsx`
- `src/components/PreorderForm.tsx`

**內容**
- 模型與預購模型的新增／編輯表單（含彈窗），名稱原本是單行 `<input>`，長名稱只看得到前段，需移動游標才能確認後半段。
- 改為會自動長高的 `<textarea>`（`NameInput`）：長名稱自動換行完整顯示，視窗寬度改變時重新計算高度；短名稱高度與原本輸入框相同。
- 名稱仍為單行資料：按 Enter 送出表單（與原本行為一致，中文輸入法選字時的 Enter 不會送出），貼上的換行會轉成空格。
- 加上 `maxLength={200}`，與伺服器端名稱長度上限一致。

### fix(figure): 模型詳情頁長名稱撐破版面

**變更檔案**
- `src/components/FigureDetail.tsx`

**內容**
- 詳情頁（`/figure/[id]`、`/u/[slug]/figure/[id]` 共用）標題遇到無空白的長英文名稱時不會換行，手機上整頁被撐到約 950px 寬而出現水平捲動。
- 標題改用 `wrap-anywhere`，長字串會換行，名稱仍完整顯示。

### fix(seller): 賣家頁面卡片長名稱換行並可查看完整名稱

**變更檔案**
- `src/components/FigureCard.tsx`

**內容**
- 賣家頁面（`/u/[slug]`）只有卡片列表，沒有表格。
- 卡片標題改用 `wrap-anywhere`，無空白的長英文字串會換行（仍最多兩行＋省略號），不再被直接切掉。
- 卡片標題加上 `title`，滑鼠移入可看完整名稱。

### fix(home): 首頁成交表格固定名稱欄並修正長名稱顯示

**變更檔案**
- `src/components/HomeFigureList.tsx`

**內容**
- 表格「模型名稱」欄原本沒有寬度上限，長名稱在手機上會整串排成一行把表格撐到 1000px 以上；改為固定在左側（sticky），手機欄寬 160px、桌面至少 240px，名稱完整換行顯示。
- 名稱與卡片標題改用 `wrap-anywhere`，無空白的長英文字串也會換行，不再被直接切掉。
- 卡片標題（最多兩行）加上 `title`，滑鼠移入可看完整名稱；點擊卡片仍會進入詳情頁。

### fix(admin): 長英文名稱撐破卡片與名稱欄

**變更檔案**
- `src/components/AdminFigureList.tsx`
- `src/components/AdminPreorderList.tsx`
- `src/components/StickyNameCell.tsx`

**內容**
- 卡片模式名稱遇到無空白的長英文字串（例如型號）時，會把狀態徽章與圖片擠出卡片；名稱改用 `wrap-anywhere`（`overflow-wrap: anywhere`），文字區塊補上 `min-w-0`。
- 表格固定名稱欄同樣改用 `wrap-anywhere`，避免長字串撐寬固定欄。

### feat(admin): 模型管理與預購模型表格固定名稱欄並可查看完整名稱

**變更檔案**
- `src/components/StickyNameCell.tsx`（新增）
- `src/components/AdminFigureList.tsx`
- `src/components/AdminPreorderList.tsx`

**內容**
- 兩個表格的「名稱」欄改為固定在左側（sticky），水平捲動查看右側欄位（到貨狀態、售出狀態等）時仍看得到名稱。
- 名稱由單行截斷改為最多顯示兩行；被截斷時滑鼠移入會顯示完整名稱的 tooltip（以 portal + fixed 定位，不會被表格捲動容器裁切，捲動時自動關閉）。
- 點擊（手機輕觸）名稱可展開／收合完整名稱。
- 名稱欄寬：手機 150px、桌面 240px；固定欄使用不透明背景並對齊斑馬紋與 hover 顏色，右側以 inset box-shadow 顯示分隔線。

## 2026-12-06

### build(deps): 升級相依套件與 Node.js 26

**變更檔案**
- `package.json`
- `package-lock.json`

**內容**
- Node.js 由 24.x 升級為 **26.x**（目前 LTS，Vercel 預設版本），`engines.node` 改為 `26.x`，`@types/node` 同步升到 26。
- 升級：react / react-dom 19.3、recharts 3.11、@neondatabase/serverless 1.2、jose 6.3、tailwindcss / @tailwindcss/postcss 4.3、postcss、tsx、drizzle-kit 0.31.11、@types/react、dotenv 18。
- drizzle-kit 底下的舊版 esbuild 有已知漏洞（dev server 可被跨站讀取），以 `overrides` 強制改用新版 esbuild；`npm audit` 全部 0 漏洞。
- 刻意不升級：TypeScript 7（Go 重寫版，Next.js 型別檢查仍依賴 TS 5 的 JS API）；next-auth 的 npm `latest` 標籤指向較舊的 v4，維持 v5 beta。
- 已用 Node 26.14 驗證：型別檢查、Next.js 編譯、drizzle-kit 讀取 schema 皆正常。

### feat(db): 登入後自動清理訂單資料表

**變更檔案**
- `src/lib/migrations.ts`（新增）
- `src/lib/auth.ts`

**資料庫**
- 使用者登入後（next-auth `events.signIn`）自動執行 `DROP TABLE IF EXISTS orders` 與 `DROP TYPE IF EXISTS order_status`。

**內容**
- 冪等（`IF EXISTS`），同一個伺服器執行個體成功一次後不再執行；失敗只寫 log，不影響登入。
- 確認正式資料庫已清理後，可移除 `src/lib/migrations.ts` 與 `auth.ts` 中的呼叫。

### refactor(db): 移除訂單資料表 orders

**變更檔案**
- `src/lib/schema.ts`
- `scripts/export-csv.ts`

**資料庫**
- 確定不保留歷史訂單。`schema.ts` 移除 `orders` 資料表與 `order_status` 列舉；實際刪除改為登入後自動執行（見下方「登入後自動清理訂單資料表」）。

**內容**
- `npm run export:csv` 不再匯出 `orders_訂單.csv`。

### refactor(payment): 移除綠界信用卡付款功能

**刪除檔案**
- `src/components/EcpayPayment.tsx`
- `src/components/PaymentBanner.tsx`
- `src/app/api/ecpay/checkout/route.ts`
- `src/app/api/ecpay/callback/route.ts`
- `src/app/api/ecpay/result/route.ts`
- `src/lib/ecpay.ts`

**變更檔案**
- `src/components/FigureDetail.tsx`
- `src/lib/schema.ts`
- `src/lib/validation.ts`
- `next.config.ts`

**資料庫**
- 無變更。`orders` 資料表定義保留在 `schema.ts`，避免 `drizzle-kit push` 刪掉資料表與歷史訂單；`scripts/export-csv.ts` 仍會匯出訂單。

**內容**
- 模型詳情頁移除信用卡付款區塊與付款結果提示。
- 移除綠界結帳、ReturnURL、OrderResultURL 三個 API 路由與金流模組；`/api/ecpay/*` 改回 404。
- 移除只給結帳 API 使用的 `isEmail()`。
- 以下環境變數已不再使用，可從 Vercel 刪除：`ECPAY_MERCHANT_ID`、`ECPAY_HASH_KEY`、`ECPAY_HASH_IV`、`ECPAY_ENV`、`ECPAY_SELLER_SLUG`、`NEXT_PUBLIC_ENABLE_CREDIT_CARD`。

### security: 全站資安防護強化

**變更檔案**
- `src/lib/validation.ts`（新增）
- `src/lib/actions.ts`
- `src/lib/auth.ts`
- `src/lib/ecpay.ts`
- `src/data/figures.ts`
- `src/data/preorders.ts`
- `src/app/admin/page.tsx`
- `src/app/admin/figures/[id]/edit/page.tsx`
- `src/app/admin/@modal/(.)figures/[id]/edit/page.tsx`
- `src/app/admin/preorders/[id]/edit/page.tsx`
- `src/app/admin/@modal/(.)preorders/[id]/edit/page.tsx`
- `src/app/api/drive/folder/[folderId]/route.ts`
- `src/app/api/ecpay/checkout/route.ts`
- `src/app/api/ecpay/callback/route.ts`
- `src/app/api/ecpay/result/route.ts`
- `src/components/FigureDetail.tsx`
- `src/app/u/[slug]/page.tsx`
- `next.config.ts`
- `package.json`、`package-lock.json`

**環境變數**
- 新增 `ADMIN_EMAILS`（逗號分隔的管理員 email）。只有名單內的帳號能看到並使用「認領未綁定模型」；未設定時此功能對所有人隱藏。

**內容**
- **XSS**：JSON-LD（`<script type="application/ld+json">`）改用 `safeJsonLd()` 跳脫 `<`、`>`、`&`，避免模型名稱含 `</script>` 時在公開頁面執行任意腳本。
- **權限（IDOR）**：所有模型／預購的修改、刪除、快速切換與編輯頁，改為嚴格比對擁有者；未綁定使用者（`user_id` 為 null）的資料不再能被任何登入者修改。
- **認領未綁定模型**：因開放任何 Google 帳號登入，認領改為僅限 `ADMIN_EMAILS` 管理員。
- **伺服器端輸入驗證**（`parseFigureForm` / `parsePreorderForm`）：必填與長度上限、價格必須為非負整數、列舉值白名單、日期格式；照片／影片與雲端資料夾網址只允許 `https://` 或站內路徑，擋掉 `javascript:`、`data:` 等協定；媒體最多 100 筆。
- **ID 檢查**：`getFigureById` / `getPreorderById` 遇到非 uuid 直接回傳 null（404），不再讓資料庫拋錯變成 500。
- **Google Drive API**：需登入才能使用；資料夾 ID 嚴格檢查格式，避免注入 Drive 查詢語法；上游錯誤細節只寫入伺服器 log。
- **綠界金流**：結帳 API 檢查 JSON 格式、商品 ID 與 Email 格式，500 錯誤不回傳內部訊息；付款通知（ReturnURL / OrderResultURL）在 CheckMacValue 之外再比對特店編號與交易金額；`mtn` 查詢參數限制為 20 碼英數字。
- **HTTP 安全標頭**：CSP 新增 `object-src 'none'`、`base-uri 'self'`、`frame-ancestors 'none'`；新增 `X-Frame-Options`、`X-Content-Type-Options`、`Referrer-Policy`、`Permissions-Policy`、`Strict-Transport-Security`；關閉 `X-Powered-By`。未加 `form-action`，以免擋到 Google 登入與綠界付款的表單跳轉。
- **相依套件**：`npm audit fix` 修補 next、@auth/core、drizzle-orm、postcss、sharp 等已知漏洞（正式環境相依套件 0 漏洞），並調高 `package.json` 的版本下限。
- 移除 `getFigureById()` 未使用的擁有者 email 查詢，減少個資外流風險。

### fix(admin): 改善後台模型與預購列表的手機版排版

**變更檔案**
- `src/components/AdminFigureList.tsx`
- `src/components/AdminPreorderList.tsx`
- `src/app/admin/page.tsx`
- `src/components/AdminNav.tsx`

**內容**
- 工具列在手機（`sm` 以下）改為分列堆疊：搜尋框滿版一列、篩選分頁滿版一列（各分頁平均分配、文字不換行），檢視切換／圖表／進度另起一列；`sm` 以上維持原本單列排版。修正篩選分頁文字被擠成直排的問題。
- 搜尋框在手機改用 16px 字級，避免 iOS 聚焦時自動放大畫面。
- 卡片模式的狀態徽章（已售出／未到貨等）加上不換行與不縮小，避免長名稱時徽章被擠成直排。
- 模型列表統計卡片改為手機 2 欄、`sm` 以上 4 欄，避免總售出金額被截斷（與預購頁一致）。
- 後台導覽列在手機隱藏重複的「FigureHub」字樣（頁首已有），三個分頁按鈕平均分配寬度。

## 2026-12-05

### feat(admin): 預購模型新增「異常」狀態

**變更檔案**
- `src/lib/preorderStatus.ts`（新增）
- `src/data/preorders.ts`
- `src/components/AdminPreorderList.tsx`
- `src/components/PreorderForm.tsx`

**資料庫**
- 無變更。「異常」由既有的 `arrived` 與 `release_date` 推算，不另存欄位。

**內容**
- 預購模型狀態由「未到貨 / 已到貨」擴充為「未到貨 / 已到貨 / 異常」：未到貨且發售日期已整整超過一年即為「異常」（`getPreorderStatus()`）。
- 發售日期只到月份，以該月最後一天起算、以台灣時間判斷。例：2026-12 時，發售日期 2025-11 以前的未到貨模型為異常，2025-12 要到 2027-01 才算。
- `PreorderFigure` 新增 `status` 欄位，於 `mapRow()` 推算。
- 預購列表：新增「異常」統計卡片與篩選分頁；狀態標籤為紅色「異常」，點擊一樣切換為已到貨；狀態排序改為 異常 → 未到貨 → 已到貨，異常排最前面。
- 「未到貨」統計與分頁不再包含異常的模型；圖表與進度總覽仍以是否到貨區分，維持原樣。
- 編輯表單：依目前選的發售日期與到貨開關，即時提示是否會顯示為「異常」。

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