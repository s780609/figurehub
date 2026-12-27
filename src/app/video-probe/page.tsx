import { db } from "@/lib/db";
import { figureMedia } from "@/lib/schema";
import { eq } from "drizzle-orm";
import { extractFileId } from "@/lib/gdrive";
import ClientProbe from "./ClientProbe";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
// 暫時的診斷頁，只在 preview 分支，不會合進 main；全程不使用金鑰
const O = { Origin: "https://figurehub.xyz", Referer: "https://figurehub.xyz/" };
const U = (id: string) => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
const H = (r: Response, ks: string[]) => ks.map((k) => `${k}=${r.headers.get(k)}`).join(" ");
async function check(id: string) {
  try {
    const t = Date.now();
    const a = await fetch(U(id), { headers: { ...O, Range: "bytes=0-31" }, cache: "no-store", redirect: "manual" });
    const ab = Buffer.from(await a.arrayBuffer());
    const size = Number(a.headers.get("content-range")?.split("/")[1] ?? 0);
    const b = await fetch(U(id), { headers: { ...O, Range: `bytes=${size - 1000}-${size - 1}` }, cache: "no-store", redirect: "manual" });
    const n = (await b.arrayBuffer()).byteLength;
    const ok = a.status === 206 && b.status === 206 && n === 1000 && ab.toString("latin1").includes("ftyp") && a.headers.get("access-control-allow-origin") === "*";
    return { id, ok, size, line: `${ok ? "OK" : "BAD"} ${id.slice(0, 8)} ${(size / 1e6).toFixed(0)}MB ${a.status}/${b.status} acao=${a.headers.get("access-control-allow-origin")} ct=${a.headers.get("content-type")} ${Date.now() - t}ms` };
  } catch (e) { return { id, ok: false, size: 0, line: `ERR ${id.slice(0, 8)} ${e}` }; }
}
export default async function P() {
  const rows = await db.select({ url: figureMedia.url }).from(figureMedia).where(eq(figureMedia.type, "video"));
  const ids = [...new Set(rows.map((r) => extractFileId(r.url)).filter((x): x is string => !!x))];
  const res: Awaited<ReturnType<typeof check>>[] = [];
  for (let i = 0; i < ids.length; i += 10) res.push(...(await Promise.all(ids.slice(i, i + 10).map(check))));
  const big = res.reduce((m, r) => (r.size > m.size ? r : m));
  const extra: string[] = [];
  for (const [n, u, init] of [
    ["full headers", U(big.id), { headers: { ...O, Range: "bytes=0-1" } }],
    ["no confirm", U(big.id).replace("&confirm=t", ""), { headers: { ...O, Range: "bytes=0-1" } }],
    ["old uc", `https://drive.google.com/uc?export=download&id=${big.id}`, { headers: { ...O, Range: "bytes=0-1" } }],
    ["OPTIONS range", U(big.id), { method: "OPTIONS", headers: { ...O, "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "range" } }],
  ] as [string, string, RequestInit][]) {
    const r = await fetch(u, { ...init, cache: "no-store", redirect: "manual" });
    const body = (await r.text()).slice(0, 20000);
    extra.push(`${n}: ${r.status} html=${/<html/i.test(body)} ${H(r, ["content-type", "x-content-type-options", "content-range", "accept-ranges", "access-control-allow-origin", "access-control-allow-headers", "cross-origin-resource-policy", "content-disposition", "cache-control", "location"])}`);
  }
  return <div><pre className="whitespace-pre-wrap text-xs">{`rows=${rows.length} unique=${ids.length} ok=${res.filter((r) => r.ok).length} total=${(res.reduce((s, r) => s + r.size, 0) / 1e6).toFixed(0)}MB types=${[...new Set(res.map((r) => r.line.split("ct=")[1]?.split(" ")[0]))]}\n${res.filter((r) => !r.ok).map((r) => r.line).join("\n")}\n--\n${extra.join("\n")}`}</pre><ClientProbe ids={ids} /></div>;
}
