export const dynamic = "force-dynamic";
// 暫時的診斷頁，只在 preview 分支，不會合進 main
const IDS = ["1imodCsnlSFzSXnxHQtGIfFPNoYcANumS", "1PwzHKSK4dU3ejWxfU5xhmB9xugTUp8L4"];
const KEEP = ["content-type","content-length","content-range","accept-ranges","content-disposition","cross-origin-resource-policy","access-control-allow-origin","content-security-policy","cache-control","location","x-content-type-options"];
async function probe(label: string, url: string, range: string) {
  try {
    const t = Date.now();
    const r = await fetch(url, { headers: { Range: range }, cache: "no-store" });
    const b = Buffer.from(await r.arrayBuffer());
    const s = b.toString("latin1");
    const tags = ["ftyp","moov","mdat","hvc1","hev1","avc1","dvh1","mp4a","sowt","lpcm"].filter((x) => s.includes(x));
    const h = KEEP.filter((k) => r.headers.get(k)).map((k) => `${k}: ${r.headers.get(k)}`).join("\n  ");
    return `${label} [${range}] -> ${r.status} bytes=${b.length} ${Date.now() - t}ms host=${new URL(r.url).host} tags=${tags}\n  ${h}\n`;
  } catch (e) { return `${label} ERR ${String(e).replace(/key=[^&\s]+/g, "key=…")}\n`; }
}
export default async function P() {
  const key = process.env.GOOGLE_API_KEY;
  const out: string[] = [];
  for (const id of IDS) {
    const m = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?fields=size,mimeType,videoMediaMetadata&key=${key}`, { cache: "no-store" });
    const meta = await m.text(); out.push(`META ${id} ${m.status} ${meta}`);
    const size = Number(/"size":\s*"(\d+)"/.exec(meta)?.[1] ?? 0);
    const direct = `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
    const api = `https://www.googleapis.com/drive/v3/files/${id}?alt=media&key=${key}`;
    out.push(await probe("uc", `https://drive.google.com/uc?export=download&id=${id}`, "bytes=0-1"));
    out.push(await probe("usercontent", direct, "bytes=0-1"));
    out.push(await probe("usercontent-mid", direct, "bytes=5000000-6000000"));
    out.push(await probe("api", api, "bytes=0-65535"));
    out.push(await probe("api-tail", api, `bytes=${Math.max(0, size - 600000)}-${size - 1}`));
  }
  const js = `document.querySelectorAll('video').forEach(v=>{const l=document.createElement('pre');v.after(l);const log=m=>{l.textContent+=m+'\\n'};const t=performance.now();['loadedmetadata','loadeddata','canplay','playing','seeked','error','stalled','volumechange'].forEach(e=>v.addEventListener(e,()=>log(e+' '+Math.round(performance.now()-t)+'ms '+v.videoWidth+'x'+v.videoHeight+' cur='+v.currentTime.toFixed(1)+' dur='+v.duration+' muted='+v.muted+' err='+(v.error?v.error.code+' '+v.error.message:'-'))));v.src=v.dataset.src;});const c=document.createElement('pre');const q=document.createElement('video');c.textContent='canPlay hevc='+q.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"')+' avc='+q.canPlayType('video/mp4; codecs="avc1.640028"');document.body.prepend(c);`;
  return (<div><pre style={{ whiteSpace: "pre-wrap", fontSize: 11 }}>{out.join("\n")}</pre>
    {IDS.map((id) => (<div key={id}>
      <p>direct {id}</p><video data-src={`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`} muted playsInline controls preload="metadata" style={{ width: 300 }} />
      <p>stream {id}</p><video data-src={`/video-probe/stream/${id}`} muted playsInline controls preload="metadata" style={{ width: 300 }} />
    </div>))}
    <script dangerouslySetInnerHTML={{ __html: js }} /></div>);
}
