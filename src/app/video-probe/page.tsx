import { db } from "@/lib/db";
import { figureMedia } from "@/lib/schema";
import { eq } from "drizzle-orm";
import { extractFileId } from "@/lib/gdrive";
export const dynamic = "force-dynamic";
// 暫時的診斷頁，只在 preview 分支，不會合進 main
export default async function P() {
  const key = process.env.GOOGLE_API_KEY;
  const rows = await db.select().from(figureMedia).where(eq(figureMedia.type, "video"));
  const lines = await Promise.all(rows.map(async (r) => {
    const id = extractFileId(r.url);
    if (!id) return `NOID ${r.figureId} ${r.url.slice(0, 60)}`;
    try {
      const u = `https://www.googleapis.com/drive/v3/files/${id}`;
      const m = await (await fetch(`${u}?fields=size,mimeType,videoMediaMetadata&key=${key}`, { cache: "no-store" })).json();
      const size = Number(m.size);
      const t = await fetch(`${u}?alt=media&key=${key}`, { headers: { Range: `bytes=${Math.max(0, size - 400000)}-${size - 1}` }, cache: "no-store" });
      const s = Buffer.from(await t.arrayBuffer()).toString("latin1");
      const v = m.videoMediaMetadata ?? {};
      return `${v.width}x${v.height} ${(size / 1e6).toFixed(0)}MB ${(v.durationMillis / 1000).toFixed(0)}s ${["hvc1", "avc1", "moov"].filter((x) => s.includes(x))} ${t.status} etag=${t.headers.get("etag")} ${m.mimeType} fig=${r.figureId} ${id}`;
    } catch (e) { return `ERR ${id} ${String(e).replace(/key=[^&\s]+/g, "")}`; }
  }));
  return <pre>{`count=${rows.length}\n` + lines.sort().join("\n")}</pre>;
}
