import https from "node:https";
export const dynamic = "force-dynamic"; export const maxDuration = 60;
// 用不同瀏覽器會送的標頭，從伺服器端問同一個公開網址，比較 Google 的回應（不使用金鑰）
const ID = "1imodCsnlSFzSXnxHQtGIfFPNoYcANumS";
const CH = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36";
const IP = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1";
const F = (site: string, mode: string, dest: string) => ({ "Sec-Fetch-Site": site, "Sec-Fetch-Mode": mode, "Sec-Fetch-Dest": dest });
const O = { Origin: "https://figurehub.xyz", Referer: "https://figurehub.xyz/" };
const cases: [string, Record<string, string>][] = [
  ["plain", {}],
  ["origin only", O],
  ["ua chrome only", { ...O, "User-Agent": CH }],
  ["chrome cors video", { ...O, "User-Agent": CH, ...F("cross-site", "cors", "video") }],
  ["chrome cors fetch", { ...O, "User-Agent": CH, ...F("cross-site", "cors", "empty") }],
  ["chrome no-cors video", { Referer: O.Referer, "User-Agent": CH, ...F("cross-site", "no-cors", "video") }],
  ["iphone cors video", { ...O, "User-Agent": IP, ...F("cross-site", "cors", "video") }],
  ["iphone no-cors video", { Referer: O.Referer, "User-Agent": IP, ...F("cross-site", "no-cors", "video") }],
  ["iphone, no sec-fetch", { ...O, "User-Agent": IP }],
  ["chrome navigate", { "User-Agent": CH, ...F("none", "navigate", "document") }],
];
const ask = (h: Record<string, string>) => new Promise<string>((done) => {
  const r = https.get(`https://drive.usercontent.google.com/download?id=${ID}&export=download&confirm=t`, { headers: { Range: "bytes=0-31", Accept: "*/*", ...h } }, (s) => {
    let n = 0; let head = ""; s.on("data", (d: Buffer) => { n += d.length; if (head.length < 3000) head += d.toString("latin1"); });
    s.on("end", () => done(`${s.statusCode} ct=${s.headers["content-type"]} acao=${s.headers["access-control-allow-origin"]} corp=${s.headers["cross-origin-resource-policy"]} loc=${s.headers.location ? new URL(s.headers.location, "https://x").host : ""} n=${n} ${s.statusCode! > 299 ? head.replace(/<style[\s\S]*?<\/style>|<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 160) : ""}`));
  }); r.on("error", (e) => done(String(e)));
});
export async function GET() {
  const L: string[] = []; for (const [n, h] of cases) L.push(`${n}: ${await ask(h)}`);
  return new Response(L.join("\n"), { headers: { "Content-Type": "text/plain" } });
}
