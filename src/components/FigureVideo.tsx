"use client";

import { useEffect, useRef, useState } from "react";
import { extractFileId, toImageUrl, toThumbUrl, toVideoPageUrl } from "@/lib/gdrive";

interface Props {
  url: string;
  title: string;
}

const BOX_CLASS =
  "relative flex max-h-[75svh] w-full items-center justify-center overflow-hidden rounded-lg border border-[var(--card-border)] bg-neutral-900 text-white";

type Still = "loading" | "portrait" | "landscape" | "failed";

/**
 * 詳情頁影片：只顯示截圖與播放鈕，點了另開 Google 雲端硬碟的影片頁。
 * 影片不在站內播放，所以不需要 API Key，也不會用到網站的傳輸流量。
 */
export default function FigureVideo({ url, title }: Props) {
  const imgRef = useRef<HTMLImageElement>(null);
  // 多數是手機拍的直式影片，截圖載入前先用直式的框
  const [still, setStill] = useState<Still>("loading");
  const fileId = extractFileId(url);

  const measure = (img: HTMLImageElement) => {
    if (img.naturalWidth === 0) setStill("failed");
    else setStill(img.naturalWidth > img.naturalHeight ? "landscape" : "portrait");
  };

  // 截圖可能在 React 接手前就載入完成或失敗，這時 onLoad / onError 不會再觸發，掛載後補檢查一次
  useEffect(() => {
    if (imgRef.current?.complete) measure(imgRef.current);
  }, []);

  // 登記的網址讀不出檔案 ID：不連到來路不明的網址，只顯示說明
  if (!fileId) {
    return (
      <div className={`${BOX_CLASS} aspect-video px-4 text-center text-base`}>
        這支影片的連結無法開啟
      </div>
    );
  }

  const wide = still === "landscape" || still === "failed";

  return (
    <a
      // 網址只用檔案 ID 組成，不直接使用登記的網址（任何登入者都能填寫）
      href={toVideoPageUrl(fileId)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`在 Google 雲端硬碟播放${title}（另開分頁）`}
      className={`${BOX_CLASS} ${wide ? "aspect-video" : "aspect-[9/16]"}`}
    >
      {still !== "failed" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={toThumbUrl(toImageUrl(fileId), 1200)}
          alt=""
          onLoad={(e) => measure(e.currentTarget)}
          onError={() => setStill("failed")}
          className="absolute inset-0 h-full w-full object-contain"
        />
      )}
      <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-black/70 ring-2 ring-white/80">
        <svg className="ml-1 h-8 w-8" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8 5v14l11-7z" />
        </svg>
      </span>
      <span className="absolute inset-x-0 bottom-0 bg-black/70 px-3 py-2 text-center text-sm font-medium">
        在 Google 雲端硬碟播放 ↗
      </span>
    </a>
  );
}
