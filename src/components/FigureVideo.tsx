"use client";

import { useState } from "react";
import { extractFileId, toImageUrl } from "@/lib/gdrive";

interface Props {
  url: string;
  title: string;
}

const BOX_CLASS =
  "block aspect-[9/16] max-h-[75svh] w-full rounded-lg border border-[var(--card-border)] bg-black";

/**
 * 詳情頁影片：用瀏覽器內建播放器播放，預設靜音、在頁面內播放。
 * Google Drive 的嵌入播放器無法從外部設定靜音，控制列在手機上也會蓋住畫面，所以只當備援。
 */
export default function FigureVideo({ url, title }: Props) {
  const [failed, setFailed] = useState(false);
  const fileId = extractFileId(url);

  if (!fileId || failed) {
    return (
      <iframe
        src={url}
        title={title}
        className={BOX_CLASS}
        allow="autoplay; fullscreen"
        allowFullScreen
      />
    );
  }

  return (
    <video
      src={`/api/drive/video/${fileId}`}
      poster={toImageUrl(fileId)}
      aria-label={title}
      className={`${BOX_CLASS} object-contain`}
      controls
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
  );
}
