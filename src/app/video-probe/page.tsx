"use client";
import { useEffect, useRef, useState } from "react";
const EV = ["loadstart", "loadedmetadata", "canplay", "playing", "seeking", "seeked", "stalled", "ended", "error"];
function One({ id, points }: { id: string; points: number[] }) {
  const r = useRef<HTMLVideoElement>(null);
  const [log, setLog] = useState("");
  useEffect(() => {
    const v = r.current!; const t0 = performance.now(); const left = [...points];
    const on = (e: Event) => {
      setLog((l) => l + `${Math.round(performance.now() - t0)}ms ${e.type} ${v.videoWidth}x${v.videoHeight} t=${v.currentTime.toFixed(1)}/${v.duration} ${v.error?.message ?? ""}\n`);
      if (e.type === "playing") setTimeout(() => { const s = left.shift(); if (s !== undefined) v.currentTime = v.duration * s; }, 800);
    };
    EV.forEach((n) => v.addEventListener(n, on));
    v.src = `/api/drive/video/${id}`; v.play().catch((x) => setLog((l) => l + `play: ${x}\n`));
    return () => { EV.forEach((n) => v.removeEventListener(n, on)); v.removeAttribute("src"); v.load(); };
  }, [id, points]);
  return <div><video ref={r} muted playsInline style={{ width: 160 }} /><pre style={{ fontSize: 11 }}>{id + "\n" + log}</pre></div>;
}
const A = [0.85, 0.2, 0.55, 0.97];
export default function P() {
  return <div style={{ display: "flex", gap: 12 }}><One id="PROBE_h264_sam30" points={A} /><One id="PROBE_h264_sintel" points={A} /><One id="PROBE_h264_sample" points={A} /></div>;
}
