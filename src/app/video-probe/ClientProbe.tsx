"use client";
import { useEffect, useState } from "react";
const U = (id: string) => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
/** 影片元素不放進頁面，只記錄事件文字 */
function load(src: string, cors: boolean): Promise<string> {
  return new Promise((done) => {
    const v = document.createElement("video"); const t = performance.now(); v.muted = true; v.preload = "auto"; if (cors) v.crossOrigin = "anonymous";
    const end = (s: string) => { clearTimeout(to); v.onerror = null; v.removeAttribute("src"); v.load(); done(`${s} ${Math.round(performance.now() - t)}ms`); };
    const to = setTimeout(() => end(`TIMEOUT ready=${v.readyState} net=${v.networkState}`), 25000);
    v.onloadedmetadata = () => end(`META ${v.videoWidth}x${v.videoHeight} ${v.duration.toFixed(1)}s`);
    v.onerror = () => end(`ERROR ${v.error?.code} [${v.error?.message}]`);
    v.src = src;
  });
}
/** 瀏覽器自己（帶 CORS）讀影片開頭和結尾，確認資料真的拿得到 */
async function read(id: string): Promise<{ ok: boolean; text: string }> {
  const t = performance.now();
  try {
    const a = await fetch(U(id), { headers: { Range: "bytes=0-31" } }); const s = new TextDecoder("latin1").decode(await a.arrayBuffer());
    const b = await fetch(U(id), { headers: { Range: "bytes=1000000-1000999" } }); const n = (await b.arrayBuffer()).byteLength;
    return { ok: a.status === 206 && s.includes("ftyp") && (b.status === 416 || n === 1000), text: `${a.status}/${b.status} ftyp=${s.includes("ftyp")} n=${n} ${a.type} ${Math.round(performance.now() - t)}ms` };
  } catch (e) { return { ok: false, text: `${e} ${Math.round(performance.now() - t)}ms` }; }
}
export default function ClientProbe({ ids }: { ids: string[] }) {
  const [out, setOut] = useState("");
  useEffect(() => { (async () => {
    const L: string[] = []; const say = (s: string) => { L.push(s); setOut(L.join("\n")); };
    const a = "1imodCsnlSFzSXnxHQtGIfFPNoYcANumS";
    const csp: string[] = []; document.addEventListener("securitypolicyviolation", (e) => csp.push(`${e.violatedDirective} ${e.blockedURI}`));
    say("clip same headers, cors: " + (await load("/video-probe/clip", true)));
    say("control via site: " + (await load(`/api/drive/video/${a}`, false)));
    say("direct cors: " + (await load(U(a), true)));
    say("fetch: " + (await read(a)).text);
    say("fetch no-cors: " + (await fetch(U(a), { mode: "no-cors", headers: { Range: "bytes=0-31" } }).then((r) => `${r.type}`, (e) => `${e}`)));
    const r: { ok: boolean; text: string }[] = []; let i = 0;
    await Promise.all([0, 1, 2, 3].map(async () => { while (i < ids.length) { const k = i++; r[k] = await read(ids[k]); } }));
    say(`browser read: ok=${r.filter((x) => x.ok).length}/${ids.length}`); r.forEach((x, k) => { if (!x.ok && k < 8) say(`FAIL ${ids[k].slice(0, 8)} ${x.text}`); });
    const res = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    const st: Record<string, number> = {}; res.filter((e) => e.name.includes("usercontent")).forEach((e) => { const k = `${e.initiatorType}:${e.responseStatus}`; st[k] = (st[k] ?? 0) + 1; });
    say(`google status: ${JSON.stringify(st)} csp=${csp.slice(0, 3).join(";")}`);
    say("ALLDONE");
  })(); }, [ids]);
  return <pre className="whitespace-pre-wrap text-xs">{out}</pre>;
}
