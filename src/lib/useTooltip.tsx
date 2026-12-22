"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Tip = { top: number; left: number; maxWidth: number; text: string; preLine: boolean };

/** 文字是否被截斷（line-clamp 或單行省略） */
export function isTruncated(el: HTMLElement): boolean {
  return el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
}

/**
 * 自訂 tooltip（後台表格、公開卡片共用）：顯示在 anchor 下方，fixed 定位並放到 body，
 * 不會被表格的捲動容器或卡片的 overflow 裁切；捲動或調整視窗時關閉（fixed 位置會跑掉）。
 * 回傳的 tooltip 需放進元件輸出中。
 */
export function useTooltip() {
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    if (!tip) return;
    const hide = () => setTip(null);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [tip]);

  const show = (anchor: HTMLElement, text: string, preLine = false) => {
    const rect = anchor.getBoundingClientRect();
    const maxWidth = Math.min(360, window.innerWidth - 16);
    setTip({
      top: rect.bottom + 6,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - maxWidth - 8)),
      maxWidth,
      text,
      preLine,
    });
  };

  const hide = () => setTip(null);

  const tooltip: ReactNode =
    tip &&
    createPortal(
      <div
        role="tooltip"
        style={{ top: tip.top, left: tip.left, maxWidth: tip.maxWidth }}
        className={`pointer-events-none fixed z-[60] rounded-md bg-neutral-900 px-2.5 py-1.5 text-left text-xs font-normal leading-relaxed text-white shadow-lg wrap-anywhere dark:bg-neutral-100 dark:text-neutral-900 ${tip.preLine ? "whitespace-pre-line" : ""}`}
      >
        {tip.text}
      </div>,
      document.body
    );

  return { show, hide, tooltip };
}
