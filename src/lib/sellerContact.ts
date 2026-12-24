/** 網站開發者的 LINE ID（頁尾顯示） */
export const SITE_LINE_ID = "huanhuan0506";

/**
 * 賣家的 LINE ID（以賣場網址 slug 對應）。
 * 使用者資料表沒有聯絡方式欄位，先在這裡維護；沒列出的賣家不顯示聯絡按鈕，避免買家聯絡到別人。
 */
const SELLER_LINE_IDS = new Map<string, string>([["s780609", SITE_LINE_ID]]);

export function getSellerLineId(slug: string): string | null {
  return SELLER_LINE_IDS.get(slug) ?? null;
}

/** 開啟 LINE 加好友頁的連結 */
export function lineAddFriendUrl(lineId: string): string {
  return `https://line.me/ti/p/~${encodeURIComponent(lineId)}`;
}
