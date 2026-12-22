"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PreorderNote, { NoteIcon } from "./PreorderNote";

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
  /** 備註／說明：有值時名稱旁顯示圖示，滑鼠移入顯示完整內容、點擊展開 */
  note?: string;
  /** 圖示的無障礙名稱用詞，例如「備註」「說明」，預設「備註」 */
  noteLabel?: string;
}

type Tip = { top: number; left: number; maxWidth: number; text: string; preLine: boolean };

/**
 * 表格中固定在左側的名稱欄位。
 * - 名稱最多顯示兩行，超出時滑鼠移入會顯示完整名稱的 tooltip
 * - 點擊（手機輕觸）可展開／收合完整名稱（有備註時一併展開備註）
 * - 有備註時名稱旁顯示備註圖示，滑鼠移入顯示完整備註
 */
export default function StickyNameCell({ name, odd, note, noteLabel = "備註" }: Props) {
  const textRef = useRef<HTMLSpanElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [tip, setTip] = useState<Tip | null>(null);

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

  /** 在 anchor 下方顯示 tooltip（fixed 定位，避免被表格的捲動容器裁切） */
  const openTip = (anchor: HTMLElement, text: string, preLine: boolean) => {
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

  const showNameTip = () => {
    const el = textRef.current;
    if (!el || expanded) return;
    const truncated = el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
    if (truncated) openTip(el, name, false);
  };

  const toggleExpanded = () => {
    setExpanded((v) => !v);
    setTip(null);
  };

  return (
    <td className={`sticky left-0 z-10 px-3 py-2.5 font-medium ${NAME_COL_WIDTH} ${STICKY_COL_SHADOW} ${odd ? BG_ODD : BG_EVEN} ${BG_HOVER}`}>
      <div className="flex items-start gap-1.5">
        <span
          ref={textRef}
          onMouseEnter={showNameTip}
          onMouseLeave={() => setTip(null)}
          onClick={toggleExpanded}
          className={`min-w-0 flex-1 cursor-pointer wrap-anywhere leading-snug ${expanded ? "block" : "line-clamp-2"}`}
        >
          {name}
        </span>
        {note && (
          <button
            type="button"
            aria-label={`${expanded ? "收合" : "查看"}${noteLabel}`}
            aria-expanded={expanded}
            onMouseEnter={(e) => !expanded && openTip(e.currentTarget, note, true)}
            onMouseLeave={() => setTip(null)}
            onClick={toggleExpanded}
            className={`mt-[3px] shrink-0 cursor-pointer transition-colors hover:text-[var(--accent)] ${expanded ? "text-[var(--accent)]" : "text-[var(--foreground)]/40"}`}
          >
            <NoteIcon className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {expanded && note && <PreorderNote note={note} className="mt-1.5 font-normal" />}
      {tip &&
        createPortal(
          <div
            role="tooltip"
            style={{ top: tip.top, left: tip.left, maxWidth: tip.maxWidth }}
            className={`pointer-events-none fixed z-[60] rounded-md bg-neutral-900 px-2.5 py-1.5 text-xs font-normal leading-relaxed text-white shadow-lg wrap-anywhere dark:bg-neutral-100 dark:text-neutral-900 ${tip.preLine ? "whitespace-pre-line" : ""}`}
          >
            {tip.text}
          </div>,
          document.body
        )}
    </td>
  );
}
