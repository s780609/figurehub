interface Props {
  messengerUrl: string;
  priceLabel: string;
  price: number;
}

/**
 * 詳情頁的聯絡列：手機固定在畫面底部（避開 iPhone 底部橫條），640px 以上改為一般區塊。
 * 頁面底部的留白由 globals.css 依 data-contact-bar 加上，避免頁尾被蓋住。
 */
export default function ContactBar({ messengerUrl, priceLabel, price }: Props) {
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
          <div className="hidden text-base text-[var(--foreground)]/80 sm:block">
            想購買或有問題，歡迎用 Messenger 詢問
          </div>
        </div>
        <a
          href={messengerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-[#0866ff] px-5 text-base font-bold text-white transition-colors hover:bg-[#0654d4]"
        >
          Messenger 詢問
        </a>
      </div>
    </div>
  );
}
