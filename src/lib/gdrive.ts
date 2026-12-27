export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  type: "image" | "video";
  /** 可直接嵌入的 URL */
  url: string;
}

/**
 * 從 Google Drive 資料夾共用連結擷取 folder ID
 */
export function extractFolderId(url: string): string | null {
  const match = url.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

/**
 * 從 Google Drive 檔案共用連結擷取 file ID
 */
export function extractFileId(url: string): string | null {
  const match1 = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (match1) return match1[1];

  const match2 = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (match2) return match2[1];

  return null;
}

/**
 * 直接使用 Google Drive thumbnail URL
 */
export function toImageUrl(fileId: string): string {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w2000`;
}

/**
 * 把 Google Drive 檔案連結轉成要儲存的固定格式，不是 Drive 檔案連結時回傳 null。
 * 只取檔案 ID 重組網址：任何登入者都能填寫，不可讓公開頁載入其他網站的圖片（對方會看到訪客 IP）。
 */
export function toStoredMediaUrl(type: DriveFile["type"], input: string): string | null {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname !== "drive.google.com") return null;

  const fileId = url.pathname.match(/^\/file\/(?:u\/\d+\/)?d\/([^/]+)/)?.[1] ?? url.searchParams.get("id");
  if (!fileId || !/^[A-Za-z0-9_-]{10,100}$/.test(fileId)) return null;

  return type === "image" ? toImageUrl(fileId) : `https://drive.google.com/file/d/${fileId}/preview`;
}

/**
 * 後台縮圖用的小尺寸網址：只改 Google Drive thumbnail 的 sz 參數，其他網址原樣回傳
 */
export function toThumbUrl(url: string, width = 400): string {
  return url.startsWith("https://drive.google.com/thumbnail")
    ? url.replace(/([?&]sz=)w\d+/, `$1w${width}`)
    : url;
}

/**
 * Google Drive 影片頁網址（另開分頁觀看用）
 */
export function toVideoPageUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/view`;
}

/**
 * 透過後端 API route 列出資料夾內所有圖片與影片（API Key 不暴露給前端）
 */
export async function listFolderMedia(
  folderId: string
): Promise<DriveFile[]> {
  const res = await fetch(`/api/drive/folder/${folderId}`);
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error ?? `API error: ${res.status}`);
  }

  const data = await res.json();
  return data.files ?? [];
}
