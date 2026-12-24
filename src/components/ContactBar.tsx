"use client";

import { useState } from "react";
import { lineAddFriendUrl } from "@/lib/sellerContact";

interface Props {
  lineId: string;
  priceLabel: string;
  price: number;
}

/**
 * 詳情頁的聯絡列：手機固定在畫面底部（避開 iPhone 底部橫條），640px 以上改為一般區塊。
 * 頁面底部的留白由 globals.css 依 data-contact-bar 加上，避免頁尾被蓋住。
 */
export default function ContactBar({ lineId, priceLabel, price }: Props) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(lineId);
      setCopyState("copied");
      setTimeout(() => setCopyState("idle"), 2000);
    } catch {
      // 部分 App 內建瀏覽器不允許複製，直接顯示 ID
      setCopyState("failed");
    }
  };

  return (
    <div
      data-contact-bar=""
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--card-border)] bg-[var(--card-bg)] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:static sm:z-auto sm:mb-6 sm:rounded-lg sm:border sm:py-3"
    >
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-xs text-[var(--foreground)]/60 sm:hidden">{priceLabel}</div>
          <div className="truncate text-xl font-bold leading-tight text-[var(--accent)] sm:hidden">
            NT${price.toLocaleString()}
          </div>
          <div className="hidden text-base text-[var(--foreground)]/80 sm:block">想購買或有問題，歡迎用 LINE 詢問</div>
        </div>
        <button
          type="button"
          onClick={copyId}
          className="h-11 shrink-0 cursor-pointer rounded-lg border border-[var(--card-border)] px-3 text-sm font-medium transition-colors hover:bg-[var(--foreground)]/5"
        >
          <span aria-live="polite" className={copyState === "failed" ? "select-all" : undefined}>
            {copyState === "copied" ? "已複製" : copyState === "failed" ? lineId : "複製 ID"}
          </span>
        </button>
        <a
          href={lineAddFriendUrl(lineId)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-[#067a38] px-5 text-base font-bold text-white transition-colors hover:bg-[#05632d]"
        >
          LINE 詢問
        </a>
      </div>
    </div>
  );
}
