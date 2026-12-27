"use client";
import { useEffect, useState } from "react";
const U = (id: string) => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
type Opt = { cors: boolean; type?: string; seek?: boolean };
/** 影片元素不放進頁面，只記錄事件文字 */
function load(id: string, o: Opt): Promise<string> {
  return new Promise((done) => {
    const v = document.createElement("video"); const t = performance.now(); const ev: string[] = [];
    v.muted = true; v.preload = "auto"; if (o.cors) v.crossOrigin = "anonymous";
    const at = () => `${Math.round(performance.now() - t)}ms`;
    const end = (s: string) => { clearTimeout(to); ev.push(s); v.removeAttribute("src"); v.replaceChildren(); v.load(); done(ev.join(" | ")); };
    const to = setTimeout(() => end(`TIMEOUT ready=${v.readyState} net=${v.networkState}`), 25000);
    v.onloadedmetadata = () => { ev.push(`meta ${at()} ${v.videoWidth}x${v.videoHeight} dur=${v.duration.toFixed(1)}`); if (!o.seek) end("done"); };
    v.oncanplay = () => { v.oncanplay = null; if (o.seek) { ev.push(`canplay ${at()}`); v.onseeked = () => end(`seeked ${at()} t=${v.currentTime.toFixed(1)}`); v.currentTime = v.duration * 0.7; } };
    v.onerror = () => end(`error ${at()} ${v.error?.code} ${v.error?.message}`);
    if (o.type) { const s = document.createElement("source"); s.src = U(id); s.type = o.type; s.onerror = () => end(`source-error ${at()}`); v.append(s); v.load(); } else v.src = U(id);
  });
}
export default function ClientProbe({ ids }: { ids: string[] }) {
  const [out, setOut] = useState("");
  useEffect(() => { (async () => {
    const L: string[] = []; const say = (s: string) => { L.push(s); setOut(L.join("\n")); };
    const a = "1imodCsnlSFzSXnxHQtGIfFPNoYcANumS";
    say("no-cors: " + (await load(a, { cors: false })));
    say("cors src+seek: " + (await load(a, { cors: true, seek: true })));
    say("cors source mp4+seek: " + (await load("1PwzHKSK4dU3ejWxfU5xhmB9xugTUp8L4", { cors: true, type: "video/mp4", seek: true })));
    say("cors source quicktime: " + (await load(a, { cors: true, type: "video/quicktime" })));
    const r: string[] = new Array(ids.length); let i = 0;
    await Promise.all([0, 1, 2, 3].map(async () => { while (i < ids.length) { const k = i++; r[k] = await load(ids[k], { cors: true }); } }));
    const good = r.filter((x) => x.startsWith("meta")).length;
    say(`all: loaded=${good}/${ids.length}`); r.forEach((x, k) => { if (!x.startsWith("meta")) say(`FAIL ${ids[k].slice(0, 8)} ${x}`); }); say("sample " + r.slice(0, 3).join(" ;; "));
    const res = performance.getEntriesByType("resource").map((e) => new URL(e.name)); say(`hosts: ${JSON.stringify(Object.fromEntries([...new Set(res.map((u) => u.host))].map((h) => [h, res.filter((u) => u.host === h).length])))} apiVideo=${res.filter((u) => u.pathname.startsWith("/api/drive/video")).length}`);
    say("ALLDONE");
  })(); }, [ids]);
  return <pre className="whitespace-pre-wrap text-xs">{out}</pre>;
}
