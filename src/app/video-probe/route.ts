import { db } from "@/lib/db";
import { figureMedia } from "@/lib/schema";
import { eq } from "drizzle-orm";
import { extractFileId, toImageUrl, toThumbUrl, toVideoPageUrl } from "@/lib/gdrive";
export const dynamic = "force-dynamic"; export const maxDuration = 60;
// 測試分支專用：未登入狀態檢查每支影片的影片頁與截圖，不讀出圖片內容
function size(b: Buffer): string { // JPEG / PNG 寬高
  if (b.readUInt32BE(0) === 0x89504e47) return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`;
  for (let i = 2; i < b.length - 9; ) { if (b[i] !== 0xff) return "?"; const m = b[i + 1]; if (m >= 0xc0 && m <= 0xc3) return `${b.readUInt16BE(i + 7)}x${b.readUInt16BE(i + 5)}`; i += 2 + b.readUInt16BE(i + 2); }
  return "?";
}
export async function GET() {
  const rows = await db.select().from(figureMedia).where(eq(figureMedia.type, "video"));
  const out: string[] = []; const sum: Record<string, number> = {}; let i = 0;
  await Promise.all(Array.from({ length: 12 }, async () => { while (i < rows.length) {
    const r = rows[i++]; const id = extractFileId(r.url); if (!id) { out.push(`NOID fig=${r.figureId}`); continue; }
    const p = await fetch(toVideoPageUrl(id), { cache: "no-store", redirect: "manual" }); const h = await p.text();
    const t = /<title>([^<]*)/.exec(h)?.[1] ?? ""; const im = await fetch(toThumbUrl(toImageUrl(id), 1200), { cache: "no-store" });
    const b = Buffer.from(await im.arrayBuffer()); const s = im.ok ? size(b) : "x"; const [w, hh] = s.split("x").map(Number);
    const k = `page=${p.status} mov=${/\.mov|\.mp4/i.test(t)} still=${im.status} ${im.headers.get("content-type")} ${w > hh ? "landscape" : "portrait"}`;
    sum[k] = (sum[k] ?? 0) + 1; out.push(`fig=${r.figureId} ${id} ${k} ${s} ${Math.round(b.length / 1024)}KB ${t}`);
  } }));
  return new Response(`${rows.length}\n${JSON.stringify(sum, null, 1)}\n${out.sort().join("\n")}`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
