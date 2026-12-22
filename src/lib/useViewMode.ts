"use client";

import { useSyncExternalStore } from "react";

export type ViewMode = "table" | "card";

const MAX_AGE = 60 * 60 * 24 * 365;
const CHANGE_EVENT = "view-mode-change";

/** 讀取記住的選擇：cookie 優先，其次是舊版存在 localStorage 的選擇（沿用既有使用者的設定） */
function readSaved(key: string): ViewMode | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${key}=(table|card)(?:;|$)`));
  if (m) return m[1] as ViewMode;
  try {
    const v = localStorage.getItem(key);
    if (v === "table" || v === "card") return v;
  } catch {}
  return null;
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  // 沒選過時依寬度決定，旋轉螢幕或調整視窗時跟著變（與接手前的 CSS 一致）
  window.addEventListener("resize", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("resize", onChange);
  };
}

/**
 * 表格／卡片模式，選擇記在 cookie（`<key>=table|card`）。
 *
 * - 伺服器產生的畫面回傳 null：兩種模式都畫出，交給 ViewRoot 的內嵌 script 與 globals.css 決定顯示哪一種
 *   （有選過依 cookie，沒選過依寬度：手機卡片、640px 以上表格），所以瀏覽器接手前就是正確的模式，不會閃。
 *   伺服器不讀 cookie：首頁、賣家頁有 60 秒快取，讀 cookie 會讓每次訪問都重新產生頁面。
 * - 瀏覽器接手後（或站內換頁直接在瀏覽器產生時）回傳實際模式，只留下一種模式的 DOM。
 */
export function useViewMode(key: string) {
  const view = useSyncExternalStore<ViewMode | null>(
    subscribe,
    () => readSaved(key) ?? (window.innerWidth < 640 ? "card" : "table"),
    () => null,
  );

  const changeView = (v: ViewMode) => {
    document.cookie = `${key}=${v}; path=/; max-age=${MAX_AGE}; samesite=lax`;
    try {
      localStorage.removeItem(key);
    } catch {}
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  return [view, changeView] as const;
}

/** 這個模式要不要畫：接手前（null）兩種都畫，由 CSS 決定顯示哪一種 */
export function showView(view: ViewMode | null, target: ViewMode): boolean {
  return view === null || view === target;
}

/**
 * ViewRoot 的內嵌 script：在瀏覽器畫出列表之前執行，把記住的選擇寫到外層的 data-view，
 * globals.css 依此隱藏另一種模式。key 只會是程式內的固定字串。
 */
export function viewModeScript(key: string): string {
  return `(function(e){try{var m=document.cookie.match(/(?:^|; )${key}=(table|card)(?:;|$)/),v=m?m[1]:localStorage.getItem(${JSON.stringify(key)});if(v==="table"||v==="card")e.setAttribute("data-view",v)}catch(_){}})(document.currentScript.parentElement)`;
}
