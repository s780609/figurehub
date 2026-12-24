"use client";

import { useRef, useState } from "react";
import { isTruncated, useTooltip } from "@/lib/useTooltip";
import { NAME_COL_WIDTH, STICKY_COL_SHADOW } from "@/lib/tableStyles";
import NoteText, { NoteIcon } from "./NoteText";

/** 固定欄位需要不透明背景，否則水平捲動時後方欄位會透出來；顏色與表格的斑馬紋／hover 對齊 */
const BG_EVEN = "bg-[var(--background)]";
const BG_ODD = "bg-[color-mix(in_srgb,var(--card-bg)_30%,var(--background))]";
const BG_HOVER = "group-hover:bg-[color-mix(in_srgb,var(--card-bg)_50%,var(--background))]";

interface Props {
  name: string;
  /** 是否為奇數列（斑馬紋） */
  odd: boolean;
  /** 備註／說明：有值時名稱旁顯示圖示，滑鼠移入顯示完整內容、點擊展開 */
  note?: string;
  /** 圖示的無障礙名稱用詞，例如「備註」「說明」，預設「備註」 */
  noteLabel?: string;
}

/**
 * 表格中固定在左側的名稱欄位。
 * - 名稱最多顯示兩行，超出時滑鼠移入會顯示完整名稱的 tooltip
 * - 點擊（手機輕觸）可展開／收合完整名稱（有備註時一併展開備註）
 * - 有備註時名稱旁顯示備註圖示，滑鼠移入顯示完整備註
 */
export default function StickyNameCell({ name, odd, note, noteLabel = "備註" }: Props) {
  const textRef = useRef<HTMLSpanElement>(null);
  const [expanded, setExpanded] = useState(false);
  const { show: openTip, hide: hideTip, tooltip } = useTooltip();

  const showNameTip = () => {
    const el = textRef.current;
    if (el && !expanded && isTruncated(el)) openTip(el, name);
  };

  const toggleExpanded = () => {
    setExpanded((v) => !v);
    hideTip();
  };

  return (
    <td className={`sticky left-0 z-10 px-2 py-2.5 sm:px-3 font-medium ${NAME_COL_WIDTH} ${STICKY_COL_SHADOW} ${odd ? BG_ODD : BG_EVEN} ${BG_HOVER}`}>
      <div className="flex items-start gap-1.5">
        <span
          ref={textRef}
          onMouseEnter={showNameTip}
          onMouseLeave={hideTip}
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
            onMouseLeave={hideTip}
            onClick={toggleExpanded}
            className={`mt-[3px] shrink-0 cursor-pointer transition-colors hover:text-[var(--accent)] ${expanded ? "text-[var(--accent)]" : "text-[var(--foreground)]/40"}`}
          >
            <NoteIcon className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {expanded && note && <NoteText note={note} className="mt-1.5 font-normal" />}
      {tooltip}
    </td>
  );
}
