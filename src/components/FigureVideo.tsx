"use client";

import { useEffect, useRef, useState } from "react";
import { extractFileId, toImageUrl } from "@/lib/gdrive";

interface Props {
  url: string;
  title: string;
}

const BOX_CLASS = "block max-h-[75svh] w-full rounded-lg border border-[var(--card-border)] bg-black";

/**
 * 詳情頁影片：用瀏覽器內建播放器播放，預設靜音、在頁面內播放。
 * Google Drive 的嵌入播放器無法從外部設定靜音，控制列在手機上也會蓋住畫面，所以只當備援。
 */
export default function FigureVideo({ url, title }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [landscape, setLandscape] = useState(false);
  const fileId = extractFileId(url);
  const poster = fileId ? toImageUrl(fileId) : null;
  const boxClass = `${BOX_CLASS} ${landscape ? "aspect-video" : "aspect-[9/16]"}`;

  // 影片點了才下載，所以先由預覽圖判斷直式或橫式（多數是手機拍的直式）
  useEffect(() => {
    if (!poster) return;
    const img = new Image();
    img.onload = () => setLandscape(img.naturalWidth > img.naturalHeight);
    img.src = poster;
    return () => {
      img.onload = null;
    };
  }, [poster]);

  if (!fileId || !poster || failed) {
    return (
      <iframe
        src={url}
        title={title}
        className={boxClass}
        allow="autoplay; fullscreen"
        allowFullScreen
      />
    );
  }

  const handleStart = () => {
    setStarted(true);
    // 播放失敗由 onError 切換到備援，這裡不用另外處理
    videoRef.current?.play().catch(() => {});
  };

  return (
    <div className="relative">
      <video
        ref={videoRef}
        src={`/api/drive/video/${fileId}`}
        poster={poster}
        aria-label={title}
        className={`${boxClass} object-contain`}
        controls={started}
        muted
        playsInline
        // 點了才下載，避免一開頁就載入幾十 MB
        preload="none"
        onError={() => setFailed(true)}
        onLoadedMetadata={(e) => {
          // 瀏覽器不支援影片編碼（iPhone 的 HEVC）時可能只播聲音、沒有畫面，也改用備援
          if (e.currentTarget.videoWidth === 0) setFailed(true);
        }}
      />
      {!started && (
        <button
          type="button"
          onClick={handleStart}
          aria-label={`播放${title}`}
          className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-lg"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/70 text-white">
            <svg className="ml-1 h-8 w-8" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
