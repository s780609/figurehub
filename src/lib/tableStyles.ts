/** 表格固定名稱欄的共用樣式（不放在 "use client" 檔案，伺服器元件也能匯入） */

/** 固定欄位右側分隔線（table 為 border-collapse，用 box-shadow 才會跟著固定欄位走） */
export const STICKY_COL_SHADOW = "shadow-[inset_-1px_0_0_var(--card-border)]";

/** 後台表格名稱欄寬度：手機版收窄，避免固定欄位吃掉太多畫面 */
export const NAME_COL_WIDTH = "w-[150px] min-w-[150px] max-w-[150px] sm:w-[240px] sm:min-w-[240px] sm:max-w-[240px]";

/** 公開表格（首頁、賣家頁）的名稱欄：固定在左側，手機 160px，桌面自動寬度 */
export const PUBLIC_NAME_COL = `sticky left-0 z-10 w-[160px] min-w-[160px] max-w-[160px] sm:w-auto sm:min-w-[240px] sm:max-w-none bg-[var(--card-bg)] px-4 py-3 ${STICKY_COL_SHADOW}`;
