"use client";

import type { TextareaHTMLAttributes } from "react";
import { useAutoGrow } from "@/lib/useAutoGrow";

/**
 * 跟著內容自動長高的 textarea：完整顯示內容，不需要在框內捲動。
 * 受控（value）與非受控（defaultValue）都可用；最小高度由 rows 或 min-h-* 決定，外觀由 className 決定。
 */
export default function AutoGrowTextarea({
  className = "",
  value,
  onInput,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { ref, resize } = useAutoGrow(typeof value === "string" ? value : undefined);
  return (
    <textarea
      {...props}
      ref={ref}
      value={value}
      onInput={(e) => {
        onInput?.(e);
        resize();
      }}
      className={`block w-full resize-none overflow-hidden wrap-anywhere ${className}`}
    />
  );
}
