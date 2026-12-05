/** 預購模型的狀態 */
export type PreorderStatus = "未到貨" | "已到貨" | "異常";

/** 未到貨且發售日期已過多少個月以上，視為異常 */
const ABNORMAL_AFTER_MONTHS = 12;

/** 目前的年月（台灣時間），格式 YYYY-MM */
function currentMonthInTaipei(now: Date): string {
  return now.toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" }).slice(0, 7);
}

/** 將 YYYY-MM 往前推 n 個月 */
function subtractMonths(yearMonth: string, n: number): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const total = y * 12 + (m - 1) - n;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  return `${year}-${String(month).padStart(2, "0")}`;
}

/**
 * 依到貨與發售日期（YYYY-MM）判斷狀態。
 * 發售日期只到月份，以該月最後一天起算：未到貨且整整超過一年才算「異常」。
 * 例：今天 2026-12-05，發售日期 2025-11 以前算異常，2025-12 要到 2027-01 才算。
 */
export function getPreorderStatus(arrived: boolean, releaseDate: string, now: Date = new Date()): PreorderStatus {
  if (arrived) return "已到貨";
  if (!/^\d{4}-\d{2}$/.test(releaseDate)) return "未到貨";
  const cutoff = subtractMonths(currentMonthInTaipei(now), ABNORMAL_AFTER_MONTHS);
  return releaseDate < cutoff ? "異常" : "未到貨";
}
