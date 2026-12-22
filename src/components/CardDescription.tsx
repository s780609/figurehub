import { NoteIcon } from "./PreorderNote";

/**
 * 公開卡片與首頁表格的說明：最多兩行、保留換行、長字串可換行，滑鼠移入可看內容。
 * 卡片整張是連結，不放展開按鈕；完整說明在詳情頁。
 */
export default function CardDescription({ text, className = "mt-2" }: { text: string; className?: string }) {
  return (
    <p title={text} className={`flex gap-1.5 text-xs font-normal leading-relaxed text-[var(--foreground)]/60 ${className}`}>
      <NoteIcon className="mt-[3px] h-3 w-3 shrink-0" />
      <span className="line-clamp-2 min-w-0 whitespace-pre-line wrap-anywhere">{text}</span>
    </p>
  );
}
