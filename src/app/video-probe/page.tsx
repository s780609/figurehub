"use client";
import { useRef, useState } from "react";
export default function P() {
  const r = useRef<HTMLVideoElement>(null);
  const [log, setLog] = useState("");
  const steps = useRef([0.9, 0.2, 0.6, 0.97]);
  const on = (e: { type: string }) => {
    const v = r.current!;
    const reqs = performance.getEntriesByType("resource").filter((x) => x.name.includes("/api/drive/video/")).length;
    setLog((l) => l + `\n${e.type} ${v.videoWidth}x${v.videoHeight} t=${v.currentTime.toFixed(2)}/${v.duration} muted=${v.muted} res=${reqs} err=${v.error?.message ?? "-"}`);
    if (e.type === "playing") setTimeout(() => { const s = steps.current.shift(); if (s) v.currentTime = v.duration * s; }, 700);
  };
  return <div><video ref={r} src="/api/drive/video/PROBE_h264_sample" muted playsInline controls preload="none" style={{ width: 200 }}
    onLoadedMetadata={on} onPlaying={on} onSeeked={on} onEnded={on} onError={on} />
    <button onClick={() => r.current?.play()}>PLAY</button><pre>{log}</pre></div>;
}
