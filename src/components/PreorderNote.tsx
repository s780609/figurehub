/** 備註圖示（列表、卡片共用） */
export function NoteIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h10M7 16h6M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />
    </svg>
  );
}

/** 備註／說明文字：保留換行、長字串可換行；只在有內容時使用（預購備註、模型說明共用） */
export default function PreorderNote({ note, className = "" }: { note: string; className?: string }) {
  return (
    <p className={`flex gap-1.5 text-xs leading-relaxed text-[var(--foreground)]/60 ${className}`}>
      <NoteIcon className="mt-[3px] h-3 w-3 shrink-0" />
      <span className="min-w-0 whitespace-pre-line wrap-anywhere">{note}</span>
    </p>
  );
}
