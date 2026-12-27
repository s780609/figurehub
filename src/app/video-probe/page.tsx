import ClientProbe from "./ClientProbe";
export const dynamic = "force-dynamic";
// 暫時的診斷頁，只在 preview 分支，不會合進 main
const ID = "1imodCsnlSFzSXnxHQtGIfFPNoYcANumS";
const O = "https://figurehub.xyz";
async function probe(label: string, url: string, init: RequestInit) {
  try {
    const t = Date.now();
    const r = await fetch(url, { ...init, cache: "no-store" });
    const b = Buffer.from(await r.arrayBuffer());
    const s = b.toString("latin1");
    const tags = ["ftyp", "moov", "hvc1", "avc1", "<html"].filter((x) => s.includes(x));
    const h = ["content-type", "content-range", "access-control-allow-origin", "access-control-allow-headers", "access-control-allow-methods", "cross-origin-resource-policy", "content-disposition", "vary"].filter((k) => r.headers.get(k)).map((k) => `${k}: ${r.headers.get(k)}`).join(" | ");
    return `${label} -> ${r.status} bytes=${b.length} ${Date.now() - t}ms host=${new URL(r.url).host} ${tags}\n   ${h}`;
  } catch (e) { return `${label} ERR ${String(e).replace(/key=[^&\s]+/g, "")}`; }
}
export default async function P() {
  const key = process.env.GOOGLE_API_KEY;
  const direct = `https://drive.usercontent.google.com/download?id=${ID}&export=download&confirm=t`;
  const api = `https://www.googleapis.com/drive/v3/files/${ID}?alt=media&key=${key}`;
  const g = (range: string) => ({ headers: { Range: range, Origin: O, Referer: O + "/" } });
  const pre = { method: "OPTIONS", headers: { Origin: O, "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "range" } };
  const lh = ["=m18", "=m22", "=m37", "=dv", "=mm,hls"].map((x) => probe("lh3 " + x, `https://lh3.googleusercontent.com/d/${ID}${x}`, g("bytes=0-65535")));
  const out = await Promise.all([
    probe("direct GET", direct, g("bytes=0-65535")), probe("direct OPTIONS", direct, pre),
    probe("api GET", api, g("bytes=0-65535")), probe("api OPTIONS", api, pre), ...lh,
  ]);
  return <div className="p-2"><pre className="whitespace-pre-wrap text-xs">{out.join("\n")}</pre><ClientProbe /></div>;
}
