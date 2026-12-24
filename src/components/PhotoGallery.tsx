"use client";

import { useCallback, useEffect, useRef, useState, type UIEvent } from "react";
import SkeletonImage from "./SkeletonImage";

interface Props {
  name: string;
  urls: string[];
}

/** 由捲動位置算出目前是第幾張（每張寬度等於容器寬度） */
function indexFromScroll(el: HTMLElement): number {
  return el.clientWidth > 0 ? Math.round(el.scrollLeft / el.clientWidth) : 0;
}

/**
 * 詳情頁照片：手機為左右滑動的相簿（含張數），640px 以上維持兩欄；點照片開啟全螢幕檢視。
 */
export default function PhotoGallery({ name, urls }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const handleScroll = (e: UIEvent<HTMLDivElement>) => {
    const i = Math.min(indexFromScroll(e.currentTarget), urls.length - 1);
    if (i !== current) setCurrent(i);
  };

  // 關閉全螢幕時，手機相簿停在剛才看的那張
  const handleClose = useCallback((lastIndex: number) => {
    setOpenIndex(null);
    const el = scrollerRef.current;
    if (el) el.scrollLeft = lastIndex * el.clientWidth;
  }, []);

  return (
    <div className="mb-6">
      <div className="relative">
        <div
          ref={scrollerRef}
          onScroll={handleScroll}
          className="flex snap-x snap-mandatory overflow-x-auto rounded-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:snap-none sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:rounded-none"
        >
          {urls.map((url, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setOpenIndex(i)}
              aria-label={`放大第 ${i + 1} 張照片，共 ${urls.length} 張`}
              className="relative flex aspect-[3/4] max-h-[70svh] w-full shrink-0 cursor-zoom-in snap-center snap-always items-center justify-center overflow-hidden border border-[var(--card-border)] bg-neutral-100 dark:bg-neutral-800 sm:aspect-auto sm:max-h-none sm:min-h-[200px] sm:rounded-lg"
            >
              {/* 橫向捲動容器裡的 lazy 圖片要滑到才開始載入，所以目前這張與下一張先載入 */}
              <SkeletonImage
                src={url}
                alt={`${name} 照片 ${i + 1}`}
                className="max-h-full max-w-full object-contain sm:h-auto sm:max-h-none"
                loading={i <= current + 1 ? "eager" : "lazy"}
              />
            </button>
          ))}
        </div>
        {urls.length > 1 && (
          <div className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-sm font-medium text-white sm:hidden">
            {current + 1} / {urls.length}
          </div>
        )}
      </div>
      {urls.length > 1 && (
        <p className="mt-2 text-center text-sm text-[var(--foreground)]/60 sm:hidden">左右滑動看更多，點照片放大</p>
      )}

      {openIndex !== null && (
        <Lightbox name={name} urls={urls} startIndex={openIndex} onClose={handleClose} />
      )}
    </div>
  );
}

/** 全螢幕檢視：左右滑動換張，電腦可用方向鍵或兩側按鈕，Esc 或關閉鈕離開 */
function Lightbox({
  name,
  urls,
  startIndex,
  onClose,
}: Props & { startIndex: number; onClose: (lastIndex: number) => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(startIndex);

  // 用原生 dialog：焦點會留在視窗內，關閉後回到原本的照片
  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !scroller) return;
    if (!dialog.open) dialog.showModal();
    scroller.scrollLeft = startIndex * scroller.clientWidth;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [startIndex]);

  const goTo = (i: number) => {
    const el = scrollerRef.current;
    if (!el || i < 0 || i >= urls.length) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={`${name} 照片`}
      onClose={() => onClose(current)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          goTo(current + (e.key === "ArrowRight" ? 1 : -1));
        }
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-black text-white"
    >
      <div
        ref={scrollerRef}
        onScroll={(e) => {
          const i = Math.min(indexFromScroll(e.currentTarget), urls.length - 1);
          if (i !== current) setCurrent(i);
        }}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {urls.map((url, i) => (
          <div key={i} className="flex h-full w-full shrink-0 snap-center snap-always items-center justify-center">
            {/* 只載入目前這張與前後各一張 */}
            {Math.abs(i - current) <= 1 && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt={`${name} 照片 ${i + 1}`} className="max-h-full max-w-full object-contain" />
            )}
          </div>
        ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between pt-[calc(0.75rem+env(safe-area-inset-top))] pr-[calc(1rem+env(safe-area-inset-right))] pl-[calc(1rem+env(safe-area-inset-left))]">
        <span className="rounded-full bg-black/70 px-3 py-1 text-sm font-medium">
          {current + 1} / {urls.length}
        </span>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="關閉"
          className="pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black/70 text-2xl leading-none"
        >
          &times;
        </button>
      </div>

      {current > 0 && <ArrowButton side="left" onClick={() => goTo(current - 1)} />}
      {current < urls.length - 1 && <ArrowButton side="right" onClick={() => goTo(current + 1)} />}
    </dialog>
  );
}

/** 電腦用的上一張／下一張（手機直接滑動，不顯示） */
function ArrowButton({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "上一張" : "下一張"}
      className={`absolute top-1/2 hidden h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/70 sm:flex ${
        side === "left" ? "left-4" : "right-4"
      }`}
    >
      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={side === "left" ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"} />
      </svg>
    </button>
  );
}
