"use client";
import { useEffect, useRef, useState } from "react";
const U = (id: string) => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
const A = "1imodCsnlSFzSXnxHQtGIfFPNoYcANumS", B = "1PwzHKSK4dU3ejWxfU5xhmB9xugTUp8L4";
const CASES: { n: string; id: string; cors: boolean; type?: string }[] = [
  { n: "no-cors", id: A, cors: false }, { n: "cors src", id: A, cors: true }, { n: "cors source mp4", id: B, cors: true, type: "video/mp4" }, { n: "cors source quicktime", id: B, cors: true, type: "video/quicktime" },
];
function One({ c }: { c: (typeof CASES)[number] }) {
  const r = useRef<HTMLVideoElement>(null); const [l, setL] = useState("");
  useEffect(() => {
    const v = r.current!; const t = performance.now();
    const log = (e: Event) => setL((x) => x + `\n${e.type} ${Math.round(performance.now() - t)}ms ${v.videoWidth}x${v.videoHeight} dur=${v.duration} t=${v.currentTime.toFixed(1)} muted=${v.muted} err=${v.error ? v.error.code + " " + v.error.message : "-"}`);
    ["loadedmetadata", "canplay", "playing", "seeked", "error"].forEach((e) => v.addEventListener(e, log, true));
    v.addEventListener("canplay", () => { v.currentTime = v.duration * 0.7; }, { once: true });
    if (c.type) { const s = document.createElement("source"); s.src = U(c.id); s.type = c.type; v.append(s); v.load(); } else v.src = U(c.id);
  }, [c]);
  return <div><video ref={r} muted playsInline controls preload="auto" crossOrigin={c.cors ? "anonymous" : undefined} style={{ width: 120 }} /><pre className="whitespace-pre-wrap text-xs">{c.n}{l}</pre></div>;
}
export default function ClientProbe() {
  const [f, setF] = useState("");
  useEffect(() => { (async () => { try { const x = await fetch(U(B), { headers: { Range: "bytes=20000000-21000000" } }); const b = await x.arrayBuffer(); setF(`fetch cors ${x.status} ${x.type} ${b.byteLength}`); } catch (e) { setF("fetch ERR " + e); } })(); }, []);
  return <div><pre className="text-xs">{f}</pre>{CASES.map((c) => <One key={c.n} c={c} />)}</div>;
}
