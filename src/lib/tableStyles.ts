/** 表格固定名稱欄的共用樣式（不放在 "use client" 檔案，伺服器元件也能匯入） */

/** 固定欄位右側分隔線（table 為 border-collapse，用 box-shadow 才會跟著固定欄位走） */
export const STICKY_COL_SHADOW = "shadow-[inset_-1px_0_0_var(--card-border)]";

/** 名稱欄手機寬度（所有表格一致）：手機只留重要欄位，名稱用掉剩下的寬度，表格不用左右捲 */
const NAME_COL_MOBILE_WIDTH = "w-full min-w-[110px]";

/** 手機隱藏、640px 以上才顯示的欄位 */
export const DESKTOP_COL = "hidden sm:table-cell";

/** 後台表格名稱欄寬度：手機自動，桌面固定 240px */
export const NAME_COL_WIDTH = `${NAME_COL_MOBILE_WIDTH} sm:w-[240px] sm:min-w-[240px] sm:max-w-[240px]`;

/** 公開表格（首頁、賣家頁）的名稱欄：固定在左側，手機用剩餘寬度，桌面自動寬度 */
export const PUBLIC_NAME_COL = `sticky left-0 z-10 ${NAME_COL_MOBILE_WIDTH} sm:w-auto sm:min-w-[240px] bg-[var(--card-bg)] px-3 py-3 sm:px-4 ${STICKY_COL_SHADOW}`;
