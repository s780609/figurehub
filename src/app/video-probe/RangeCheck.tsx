"use client";
import { useEffect, useState } from "react";
export default function RangeCheck() {
  const [out, setOut] = useState("");
  const [v, setV] = useState("");
  useEffect(() => {
    const el = document.querySelector("video");
    const ev = ["loadedmetadata", "playing", "pause", "seeked", "error", "volumechange", "timeupdate"];
    const log = () => el && setV(`t=${el.currentTime.toFixed(1)}/${el.duration} ${el.videoWidth}x${el.videoHeight} muted=${el.muted} paused=${el.paused} err=${el.error?.code ?? "-"}`);
    ev.forEach((e) => el?.addEventListener(e, log)); log();
    (async () => {
      const lines: string[] = [];
      for (const [id, r] of [["1PwzHKSK4dU3ejWxfU5xhmB9xugTUp8L4", "bytes=0-1"], ["1PwzHKSK4dU3ejWxfU5xhmB9xugTUp8L4", "bytes=49071105-49671104"], ["1PwzHKSK4dU3ejWxfU5xhmB9xugTUp8L4", "bytes=20000000-24000000"], ["1qdpuHMHiwHS638NJYtfcoEciNMACMRwU", "bytes=0-1"], ["1AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "bytes=0-1"], ["1PwzHKSK4dU3ejWxfU5xhmB9xugTUp8L4", "bytes=99999999999-"]]) {
        const t = performance.now();
        const x = await fetch(`/api/drive/video/${id}`, { headers: { Range: r }, cache: "no-store" });
        const ttfb = performance.now() - t; const b = await x.arrayBuffer();
        lines.push(`${id.slice(0, 5)} ${r} -> ${x.status} ${x.headers.get("content-type")} ${x.headers.get("content-range")} cc=${x.headers.get("cache-control")} ar=${x.headers.get("accept-ranges")} got=${b.byteLength} ttfb=${ttfb.toFixed(0)}ms total=${(performance.now() - t).toFixed(0)}ms`);
        setOut(lines.join("\n"));
      }
      setOut(lines.join("\n") + "\nDONE");
    })();
  }, []);
  return <pre className="whitespace-pre-wrap text-xs">{v}{"\n"}{out}</pre>;
}
