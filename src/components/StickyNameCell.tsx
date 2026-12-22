"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** 固定欄位需要不透明背景，否則水平捲動時後方欄位會透出來；顏色與表格的斑馬紋／hover 對齊 */
const BG_EVEN = "bg-[var(--background)]";
const BG_ODD = "bg-[color-mix(in_srgb,var(--card-bg)_30%,var(--background))]";
const BG_HOVER = "group-hover:bg-[color-mix(in_srgb,var(--card-bg)_50%,var(--background))]";

/** 固定欄位右側分隔線（table 為 border-collapse，用 box-shadow 才會跟著固定欄位走） */
export const STICKY_COL_SHADOW = "shadow-[inset_-1px_0_0_var(--card-border)]";

/** 名稱欄寬度：手機版收窄，避免固定欄位吃掉太多畫面 */
export const NAME_COL_WIDTH = "w-[150px] min-w-[150px] max-w-[150px] sm:w-[240px] sm:min-w-[240px] sm:max-w-[240px]";

interface Props {
  name: string;
  /** 是否為奇數列（斑馬紋） */
  odd: boolean;
}

/**
 * 表格中固定在左側的名稱欄位。
 * - 名稱最多顯示兩行，超出時滑鼠移入會顯示完整名稱的 tooltip
 * - 點擊（手機輕觸）可展開／收合完整名稱
 */
export default function StickyNameCell({ name, odd }: Props) {
  const textRef = useRef<HTMLSpanElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [tip, setTip] = useState<{ top: number; left: number; maxWidth: number } | null>(null);

  // tooltip 為 fixed 定位，捲動時位置會跑掉，直接關閉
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

  const showTip = () => {
    const el = textRef.current;
    if (!el || expanded) return;
    const truncated = el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
    if (!truncated) return;
    const rect = el.getBoundingClientRect();
    const maxWidth = Math.min(360, window.innerWidth - 16);
    setTip({
      top: rect.bottom + 6,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - maxWidth - 8)),
      maxWidth,
    });
  };

  return (
    <td className={`sticky left-0 z-10 px-3 py-2.5 font-medium ${NAME_COL_WIDTH} ${STICKY_COL_SHADOW} ${odd ? BG_ODD : BG_EVEN} ${BG_HOVER}`}>
      <span
        ref={textRef}
        onMouseEnter={showTip}
        onMouseLeave={() => setTip(null)}
        onClick={() => {
          setExpanded((v) => !v);
          setTip(null);
        }}
        className={`cursor-pointer wrap-anywhere leading-snug ${expanded ? "block" : "line-clamp-2"}`}
      >
        {name}
      </span>
      {tip &&
        createPortal(
          <div
            role="tooltip"
            style={{ top: tip.top, left: tip.left, maxWidth: tip.maxWidth }}
            className="pointer-events-none fixed z-[60] rounded-md bg-neutral-900 px-2.5 py-1.5 text-xs font-normal leading-relaxed text-white shadow-lg dark:bg-neutral-100 dark:text-neutral-900"
          >
            {name}
          </div>,
          document.body
        )}
    </td>
  );
}
