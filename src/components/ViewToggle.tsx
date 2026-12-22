import type { ViewMode } from "@/lib/useViewMode";

const ACTIVE = "bg-[var(--accent)] text-white";
const INACTIVE = "hover:bg-[var(--foreground)]/5";
/** 自動（掛載前）：依寬度標示目前顯示的模式，與 viewClass 一致 */
const AUTO: Record<ViewMode, string> = {
  table: "sm:bg-[var(--accent)] sm:text-white max-sm:hover:bg-[var(--foreground)]/5",
  card: "max-sm:bg-[var(--accent)] max-sm:text-white sm:hover:bg-[var(--foreground)]/5",
};

const ICONS: Record<ViewMode, string> = {
  table: "M3.75 6h16.5M3.75 12h16.5m-16.5 6h16.5",
  card: "M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zm9.75 0A2.25 2.25 0 0115.75 3.75H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zm-9.75 9.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zm9.75 0a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25a2.25 2.25 0 01-2.25-2.25v-2.25z",
};

const LABELS: Record<ViewMode, string> = { table: "表格", card: "卡片" };

/** 表格／卡片切換按鈕（首頁、賣家頁、後台共用） */
export default function ViewToggle({
  view,
  onChange,
  className = "",
}: {
  view: ViewMode | null;
  onChange: (v: ViewMode) => void;
  className?: string;
}) {
  return (
    <div className={`flex overflow-hidden rounded-lg border border-[var(--card-border)] ${className}`}>
      {(["table", "card"] as const).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          aria-pressed={view === null ? undefined : view === v}
          className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-sm font-medium transition-colors sm:flex-none ${
            view === null ? AUTO[v] : view === v ? ACTIVE : INACTIVE
          }`}
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={ICONS[v]} />
          </svg>
          {LABELS[v]}
        </button>
      ))}
    </div>
  );
}
