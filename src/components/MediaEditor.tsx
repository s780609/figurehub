"use client";

import { useState } from "react";
import { toThumbUrl } from "@/lib/gdrive";

export interface MediaItem {
  type: "image" | "video";
  url: string;
}

interface Props {
  items: MediaItem[];
  onChange: (items: MediaItem[]) => void;
}

const ICON_BUTTON =
  "inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--card-border)] text-sm transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:pointer-events-none disabled:opacity-25";

/** 封面是列表中的第一張照片（影片不當封面） */
export function coverIndex(items: MediaItem[]): number {
  return items.findIndex((m) => m.type === "image" && m.url.trim() !== "");
}

/** 把指定項目移到最前面 */
export function moveToFront(items: MediaItem[], index: number): MediaItem[] {
  if (index <= 0) return items;
  return [items[index], ...items.slice(0, index), ...items.slice(index + 1)];
}

/**
 * 模型表單的照片/影片編輯：預設為縮圖格，點縮圖即設為封面；
 * 「排序與刪除」模式改為清單，可上下移動、改連結、刪除。
 */
export default function MediaEditor({ items, onChange }: Props) {
  const [arranging, setArranging] = useState(false);
  /** 正在編輯連結的項目 */
  const [editing, setEditing] = useState<number | null>(null);

  const cover = coverIndex(items);

  const addItem = () => {
    onChange([...items, { type: "image", url: "" }]);
    setArranging(true);
    setEditing(items.length);
  };

  const removeItem = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
    setEditing(null);
  };

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const updated = [...items];
    const [item] = updated.splice(from, 1);
    updated.splice(to, 0, item);
    onChange(updated);
    setEditing(null);
  };

  const updateItem = (index: number, patch: Partial<MediaItem>) => {
    onChange(items.map((m, i) => (i === index ? { ...m, ...patch } : m)));
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-base font-medium">照片/影片（{items.length} 個）</span>
        <div className="flex gap-2">
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setArranging((v) => !v);
                setEditing(null);
              }}
              aria-pressed={arranging}
              className={`h-11 cursor-pointer rounded-lg border border-[var(--accent)] px-3 text-sm font-medium transition-colors ${
                arranging ? "bg-[var(--accent)] text-white" : "text-[var(--accent)]"
              }`}
            >
              {arranging ? "完成" : "排序與刪除"}
            </button>
          )}
          <button
            type="button"
            onClick={addItem}
            className="h-11 cursor-pointer rounded-lg border border-[var(--accent)] px-3 text-sm font-medium text-[var(--accent)] transition-colors"
          >
            + 手動新增
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-base text-[var(--foreground)]/40">
          尚未新增任何媒體，請貼上資料夾連結並點「抓取」
        </p>
      ) : (
        !arranging && (
          <p className="mb-2 text-sm text-[var(--foreground)]/60">點照片設為封面，儲存後生效</p>
        )
      )}

      {/* 縮圖格：點一下設為封面 */}
      {!arranging && items.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {items.map((m, i) => (
            <button
              key={`${m.url}-${i}`}
              type="button"
              onClick={() => onChange(moveToFront(items, i))}
              disabled={m.type !== "image" || m.url.trim() === ""}
              aria-label={i === cover ? `第 ${i + 1} 張，目前的封面` : m.type === "image" ? `把第 ${i + 1} 張設為封面` : `第 ${i + 1} 個，影片`}
              aria-pressed={i === cover}
              className={`relative aspect-square cursor-pointer overflow-hidden rounded-lg border-2 disabled:cursor-default ${
                i === cover ? "border-[var(--accent)]" : "border-[var(--card-border)]"
              }`}
            >
              <Thumb item={m} />
              {i === cover && (
                <span className="absolute left-1 top-1 rounded bg-[var(--accent-hover)] px-1.5 py-0.5 text-xs font-bold text-white">
                  封面
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* 排序與刪除 */}
      {arranging && items.length > 0 && (
        <ul className="space-y-2">
          {items.map((m, i) => (
            <li key={i} className="rounded-lg border border-[var(--card-border)] p-2">
              <div className="flex items-center gap-2">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded">
                  <Thumb item={m} />
                </div>
                <span className="min-w-0 flex-1 text-sm text-[var(--foreground)]/60">
                  {i + 1}
                  {i === cover && <span className="block font-bold text-[var(--accent)]">封面</span>}
                </span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => moveItem(i, i - 1)} disabled={i === 0} aria-label={`第 ${i + 1} 個上移`} className={ICON_BUTTON}>
                    &#9650;
                  </button>
                  <button type="button" onClick={() => moveItem(i, i + 1)} disabled={i === items.length - 1} aria-label={`第 ${i + 1} 個下移`} className={ICON_BUTTON}>
                    &#9660;
                  </button>
                  <button type="button" onClick={() => setEditing(editing === i ? null : i)} aria-expanded={editing === i} aria-label={`修改第 ${i + 1} 個的連結`} className={ICON_BUTTON}>
                    連結
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(i)}
                  aria-label={`移除第 ${i + 1} 個`}
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-red-500 text-sm text-red-500 transition-colors hover:bg-red-500 hover:text-white"
                >
                  X
                </button>
              </div>
              {editing === i && (
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={m.url}
                    onChange={(e) => updateItem(i, { url: e.target.value })}
                    placeholder="Google Drive 連結"
                    aria-label={`第 ${i + 1} 個的連結`}
                    className="min-w-0 flex-1 rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-base outline-none focus:border-[var(--accent)]"
                  />
                  <select
                    value={m.type}
                    onChange={(e) => updateItem(i, { type: e.target.value as MediaItem["type"] })}
                    aria-label={`第 ${i + 1} 個的類型`}
                    className="shrink-0 rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-2 py-2 text-base outline-none focus:border-[var(--accent)]"
                  >
                    <option value="image">照片</option>
                    <option value="video">影片</option>
                  </select>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Thumb({ item }: { item: MediaItem }) {
  if (item.type === "video" || item.url.trim() === "") {
    return (
      <span className="flex h-full w-full items-center justify-center bg-neutral-200 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
        {item.type === "video" ? "影片" : "無連結"}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={toThumbUrl(item.url)} alt="" loading="lazy" className="h-full w-full bg-neutral-200 object-cover dark:bg-neutral-800" />
  );
}
