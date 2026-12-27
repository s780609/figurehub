/**
 * 影片轉送的總流量上限。
 * 轉送路徑不需登入，影片又大（最多約 100 MB），Vercel 免費方案每月只有 10 GB，
 * 所以限制每 24 小時的轉送量；用完時前台會自動改用 Google Drive 播放器，影片仍看得到。
 *
 * 記在伺服器執行個體的記憶體裡：重新部署或閒置回收後會歸零，多個執行個體各自計算。
 * 這是避免短時間被刷爆的保險，不是精確的用量統計。
 */
const WINDOW_MS = 24 * 60 * 60 * 1000;
export const VIDEO_BUDGET_BYTES = 2 * 1024 ** 3;

let windowStart = 0;
let usedBytes = 0;

/** 先預扣整段回應的大小，避免大量同時連線一起通過檢查；額度不足回傳 null */
export function reserveVideoBytes(size: number): ((unsentBytes: number) => void) | null {
  const now = Date.now();
  if (now - windowStart >= WINDOW_MS) {
    windowStart = now;
    usedBytes = 0;
  }
  if (usedBytes + size > VIDEO_BUDGET_BYTES) return null;

  usedBytes += size;
  const reservedIn = windowStart;
  // 觀看者中途離開或跳轉時，把沒送出的部分還回來
  return (unsentBytes) => {
    if (reservedIn === windowStart) usedBytes = Math.max(0, usedBytes - unsentBytes);
  };
}
