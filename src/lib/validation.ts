import { defaultDealDate } from "@/lib/dealDate";
import { toStoredMediaUrl } from "@/lib/gdrive";

/**
 * 伺服器端輸入驗證。
 * Server Action 與 API Route 都可被直接呼叫（不經過前端表單），
 * 因此所有寫入資料庫的欄位都必須在伺服器端重新驗證。
 */

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

const CONDITIONS = ["全新未拆", "拆擺"] as const;
const BOX_CONDITIONS = ["佳", "普通", "差", "無盒"] as const;
const SHIPPING_METHODS = ["賣貨便", "郵寄", "黑貓"] as const;
const SALE_METHODS = ["出售", "競標"] as const;
const SOLD_STATUSES = ["未售出", "準備中", "已售出"] as const;
const MEDIA_TYPES = ["image", "video"] as const;

const MAX_PRICE = 100_000_000;
const MAX_MEDIA = 100;

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function requiredText(formData: FormData, key: string, label: string, max: number): string {
  const v = str(formData, key);
  if (!v) throw new ValidationError(`${label}為必填`);
  if (v.length > max) throw new ValidationError(`${label}不可超過 ${max} 字`);
  return v;
}

function optionalText(formData: FormData, key: string, label: string, max: number): string | null {
  const v = str(formData, key);
  if (!v) return null;
  if (v.length > max) throw new ValidationError(`${label}不可超過 ${max} 字`);
  return v;
}

function oneOf<T extends string>(formData: FormData, key: string, label: string, allowed: readonly T[]): T {
  const v = str(formData, key);
  if (!(allowed as readonly string[]).includes(v)) throw new ValidationError(`${label}不正確`);
  return v as T;
}

function parsePrice(raw: string, label: string): number {
  if (!/^\d+$/.test(raw)) throw new ValidationError(`${label}必須是正整數`);
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n > MAX_PRICE) throw new ValidationError(`${label}超出範圍`);
  return n;
}

/** 只允許 https 網址或站內相對路徑，擋掉 javascript:、data: 等危險協定 */
export function isSafeUrl(url: string): boolean {
  if (url.length > 2000) return false;
  if (url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/\\")) return true;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

function parseMedia(raw: string): { type: (typeof MEDIA_TYPES)[number]; url: string }[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new ValidationError("媒體資料格式錯誤");
  }
  if (!Array.isArray(parsed)) throw new ValidationError("媒體資料格式錯誤");
  if (parsed.length > MAX_MEDIA) throw new ValidationError(`照片/影片最多 ${MAX_MEDIA} 個`);

  return parsed.map((m, i) => {
    const type = (m as { type?: unknown })?.type;
    const url = (m as { url?: unknown })?.url;
    if (typeof type !== "string" || !(MEDIA_TYPES as readonly string[]).includes(type)) {
      throw new ValidationError("媒體類型不正確");
    }
    const mediaType = type as (typeof MEDIA_TYPES)[number];
    const storedUrl = typeof url === "string" ? toStoredMediaUrl(mediaType, url.trim()) : null;
    if (!storedUrl) {
      throw new ValidationError(`第 ${i + 1} 個照片/影片不是 Google 雲端硬碟的檔案連結`);
    }
    return { type: mediaType, url: storedUrl };
  });
}

/** 解析並驗證模型表單 */
export function parseFigureForm(formData: FormData) {
  const name = requiredText(formData, "name", "名稱", 200);
  const price = parsePrice(str(formData, "price"), "價格");
  const condition = oneOf(formData, "condition", "品項", CONDITIONS);
  const boxCondition = oneOf(formData, "boxCondition", "盒況", BOX_CONDITIONS);
  const shippingMethod = oneOf(formData, "shippingMethod", "交易方式", SHIPPING_METHODS);
  const saleMethod = oneOf(formData, "saleMethod", "銷售方式", SALE_METHODS);
  const bidEndTime = optionalText(formData, "bidEndTime", "結標時間", 100);
  const dealPriceRaw = str(formData, "dealPrice");
  const dealPrice = dealPriceRaw ? parsePrice(dealPriceRaw, "成交價格") : null;
  const soldStatus = oneOf(formData, "soldStatus", "售出狀態", SOLD_STATUSES);

  const dealDateRaw = str(formData, "dealDate");
  if (dealDateRaw && !/^\d{4}-\d{2}-\d{2}$/.test(dealDateRaw)) {
    throw new ValidationError("成交日期格式不正確");
  }
  // 成交日期：已售出時未填則自動帶入預設值，未售出則清空
  const dealDate =
    soldStatus === "已售出" ? dealDateRaw || defaultDealDate(saleMethod, bidEndTime) : null;

  const description = optionalText(formData, "description", "說明", 5000);
  const driveFolderUrl = optionalText(formData, "driveFolderUrl", "雲端資料夾網址", 500);
  if (driveFolderUrl && !isSafeUrl(driveFolderUrl)) {
    throw new ValidationError("雲端資料夾網址必須是 https 開頭");
  }
  const media = parseMedia(str(formData, "media"));

  return {
    values: {
      name, price, condition, boxCondition, shippingMethod, saleMethod,
      bidEndTime, dealPrice, dealDate, soldStatus, description, driveFolderUrl,
    },
    media,
  };
}

/** 解析並驗證預購表單 */
export function parsePreorderForm(formData: FormData) {
  const name = requiredText(formData, "name", "名稱", 200);
  const releaseDate = str(formData, "releaseDate");
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(releaseDate)) {
    throw new ValidationError("發售日期格式不正確");
  }
  const price = parsePrice(str(formData, "price"), "金額");
  const arrived = str(formData, "arrived") === "true";
  const store = requiredText(formData, "store", "店家", 100);
  const platform = requiredText(formData, "platform", "平台", 100);
  const note = optionalText(formData, "note", "備註", 1000);
  return { name, releaseDate, price, arrived, store, platform, note };
}

/** 驗證資料庫 ID（uuid），避免把任意字串丟進查詢 */
export function isUuid(id: unknown): id is string {
  return typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

/**
 * 安全輸出 JSON-LD：JSON.stringify 不會跳脫 `<`，
 * 若資料含 `</script>` 會提前結束 script 標籤造成 XSS。
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
