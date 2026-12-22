"use client";

import type { PointerEvent } from "react";
import { isTruncated, useTooltip } from "@/lib/useTooltip";

/**
 * 限制行數的文字（行數由 className 的 line-clamp-* 決定），被截斷時滑鼠移入顯示完整內容的自訂 tooltip。
 * 只回應滑鼠：公開卡片整張是連結，手機輕觸會直接進詳情頁，不需要 tooltip。
 */
export default function ClampText({
  text,
  as = "span",
  preLine = false,
  className = "",
}: {
  text: string;
  as?: "span" | "h2";
  /** tooltip 保留換行（說明、備註） */
  preLine?: boolean;
  className?: string;
}) {
  const { show, hide, tooltip } = useTooltip();

  const props = {
    className,
    onPointerEnter: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse" && isTruncated(e.currentTarget)) show(e.currentTarget, text, preLine);
    },
    onPointerLeave: hide,
  };

  return (
    <>
      {as === "h2" ? <h2 {...props}>{text}</h2> : <span {...props}>{text}</span>}
      {tooltip}
    </>
  );
}
