"use client";

import { useState, useCallback, useEffect, useRef } from "react";

interface SkeletonImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: "eager" | "lazy";
}

export default function SkeletonImage({
  src,
  alt,
  className = "",
  loading = "lazy",
}: SkeletonImageProps) {
  const [ready, setReady] = useState(false);

  const imgRef = useRef<HTMLImageElement>(null);

  const reveal = useCallback((img: HTMLImageElement) => {
    // decode() 確保圖片完全解碼、可以整張渲染後才顯示
    img
      .decode()
      .then(() => setReady(true))
      .catch(() => setReady(true)); // decode 失敗仍顯示圖片
  }, []);

  // 圖片寫在伺服器送出的 HTML 裡，可能在 React 接手前就載入完成（網路慢、JS 較晚到時），
  // 這時 onLoad 不會再觸發，需在掛載後補檢查一次，否則照片會一直是透明的
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) reveal(img);
  }, [reveal]);

  return (
    <>
      {/* 骨架：淡出而非瞬間消失 */}
      <div
        className={`absolute inset-0 skeleton-pulse transition-opacity duration-500 ${
          ready ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        onLoad={(e) => reveal(e.currentTarget)}
        className={`transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"} ${className}`}
      />
    </>
  );
}
