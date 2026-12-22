"use client";

import { useEffect, useState } from "react";

export type ViewMode = "table" | "card";

/**
 * 表格／卡片模式：記住使用者的選擇（localStorage）。
 *
 * 伺服器產生頁面時不知道螢幕寬度，也讀不到 localStorage，所以掛載前回傳 null（自動）：
 * 兩種模式都先畫出來，由 CSS 依寬度只顯示一種（手機卡片、640px 以上表格），避免先出現錯的模式再跳成正確的。
 * 掛載後換成上次的選擇；沒選過就依目前寬度決定。
 */
export function useViewMode(storageKey: string) {
  const [view, setView] = useState<ViewMode | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    setView(saved === "table" || saved === "card" ? saved : window.innerWidth < 640 ? "card" : "table");
  }, [storageKey]);

  const changeView = (v: ViewMode) => {
    setView(v);
    localStorage.setItem(storageKey, v);
  };

  return [view, changeView] as const;
}

/**
 * 某個模式要不要畫、要加什麼 class：null 表示不畫；
 * 自動（掛載前）時兩種都畫，用 CSS 依寬度隱藏其中一種（不覆蓋元素本身的 display）。
 */
export function viewClass(view: ViewMode | null, target: ViewMode): string | null {
  if (view === null) return target === "table" ? "max-sm:hidden" : "sm:hidden";
  return view === target ? "" : null;
}
