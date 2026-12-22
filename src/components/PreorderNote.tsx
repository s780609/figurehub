"use client";

import { useLayoutEffect, useRef, useState } from "react";

/** 備註圖示（列表、卡片共用） */
export function NoteIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h10M7 16h6M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />
    </svg>
  );
}

interface Props {
  note: string;
  className?: string;
  /** 設定時預設只顯示前 3 行，超出才出現「顯示全部」可展開（用於可能很長的模型說明） */
  collapsible?: boolean;
}

/** 備註／說明文字：保留換行、長字串可換行；只在有內容時使用（預購備註、模型說明共用） */
export default function PreorderNote({ note, className = "", collapsible = false }: Props) {
  const textRef = useRef<HTMLSpanElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const clamped = collapsible && !expanded;

  // 收合狀態下量測是否超過 3 行，決定要不要顯示「顯示全部」
  useLayoutEffect(() => {
    if (!collapsible || expanded) return;
    const measure = () => {
      const el = textRef.current;
      if (el) setOverflowing(el.scrollHeight > el.clientHeight + 1);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [collapsible, expanded, note]);

  return (
    <div className={`flex gap-1.5 text-xs leading-relaxed text-[var(--foreground)]/60 ${className}`}>
      <NoteIcon className="mt-[3px] h-3 w-3 shrink-0" />
      <div className="min-w-0 flex-1">
        <span ref={textRef} className={`whitespace-pre-line wrap-anywhere ${clamped ? "line-clamp-3" : "block"}`}>
          {note}
        </span>
        {collapsible && (overflowing || expanded) && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="mt-0.5 cursor-pointer font-medium text-[var(--accent)] hover:underline"
          >
            {expanded ? "收合" : "顯示全部"}
          </button>
        )}
      </div>
    </div>
  );
}
