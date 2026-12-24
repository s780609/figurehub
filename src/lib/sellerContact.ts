/** 網站開發者的 LINE ID（頁尾顯示） */
export const SITE_LINE_ID = "huanhuan0506";

/**
 * 賣家的 Facebook 帳號：用戶名稱或數字 ID（以賣場網址 slug 對應）。
 * 使用者資料表沒有聯絡方式欄位，先在這裡維護；沒列出的賣家不顯示聯絡按鈕，避免買家聯絡到別人。
 */
const SELLER_FACEBOOK_IDS = new Map<string, string>([["s780609", "100000125302729"]]);

/** 開啟與賣家 Messenger 對話的連結；沒設定的賣家回傳 null */
export function getSellerMessengerUrl(slug: string): string | null {
  const facebookId = SELLER_FACEBOOK_IDS.get(slug);
  return facebookId ? `https://m.me/${encodeURIComponent(facebookId)}` : null;
}
