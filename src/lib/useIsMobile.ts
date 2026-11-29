"use client";

import { useSyncExternalStore } from "react";

/** 與 Tailwind `sm` 斷點（640px）一致：寬度小於 640px 視為手機 */
const MOBILE_QUERY = "(max-width: 639px)";

function subscribe(callback: () => void) {
  const mql = window.matchMedia(MOBILE_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getSnapshot() {
  return window.matchMedia(MOBILE_QUERY).matches;
}

function getServerSnapshot() {
  return false;
}

/** 目前視窗是否為手機寬度（SSR 時一律回傳 false） */
export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
