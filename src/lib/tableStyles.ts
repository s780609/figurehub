/** 表格固定名稱欄的共用樣式（不放在 "use client" 檔案，伺服器元件也能匯入） */

/** 固定欄位右側分隔線（table 為 border-collapse，用 box-shadow 才會跟著固定欄位走） */
export const STICKY_COL_SHADOW = "shadow-[inset_-1px_0_0_var(--card-border)]";

/** 名稱欄手機寬度（所有表格一致）：收窄，避免固定欄位吃掉太多畫面 */
const NAME_COL_MOBILE_WIDTH = "w-[160px] min-w-[160px] max-w-[160px]";

/** 後台表格名稱欄寬度：手機 160px，桌面固定 240px */
export const NAME_COL_WIDTH = `${NAME_COL_MOBILE_WIDTH} sm:w-[240px] sm:min-w-[240px] sm:max-w-[240px]`;

/** 公開表格（首頁、賣家頁）的名稱欄：固定在左側，手機 160px，桌面自動寬度 */
export const PUBLIC_NAME_COL = `sticky left-0 z-10 ${NAME_COL_MOBILE_WIDTH} sm:w-auto sm:min-w-[240px] sm:max-w-none bg-[var(--card-bg)] px-4 py-3 ${STICKY_COL_SHADOW}`;
