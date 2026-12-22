"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

/**
 * 讓 textarea 高度跟著內容自動長高，完整顯示內容而不需要在框內捲動。
 * - value 改變（受控元件）或視窗寬度改變時會重新計算高度
 * - 非受控元件請在 onInput 呼叫回傳的 resize()
 * - 最小高度由 CSS（min-h-*、rows）決定
 */
export function useAutoGrow(value?: string) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const resize = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    // scrollHeight 不含邊框，補上 offsetHeight 與 clientHeight 的差值
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, []);

  useLayoutEffect(() => {
    resize();
  }, [resize, value]);

  useLayoutEffect(() => {
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [resize]);

  return { ref, resize };
}
