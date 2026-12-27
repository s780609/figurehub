import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { figureMedia } from "@/lib/schema";
import { extractFileId } from "@/lib/gdrive";
import { GET as video } from "@/app/api/drive/video/[fileId]/route";
export const dynamic = "force-dynamic";
// 暫時的診斷路徑，只在受保護的預覽版
async function ask(id: string, range: string | null) {
  const r = await video(new Request("https://x/", { headers: range ? { range } : {} }), { params: Promise.resolve({ fileId: id }) });
  const n = r.body ? (await r.arrayBuffer()).byteLength : 0;
  return { s: r.status, n, type: r.headers.get("content-type"), cr: r.headers.get("content-range") };
}
export async function GET() {
  const rows = await db.select({ url: figureMedia.url }).from(figureMedia).where(eq(figureMedia.type, "video"));
  const ids = [...new Set(rows.map((r) => extractFileId(r.url)).filter((x): x is string => !!x))];
  const out: Record<string, unknown>[] = [];
  for (let i = 0; i < ids.length; i += 8) out.push(...(await Promise.all(ids.slice(i, i + 8).map(async (id) => ({ id: id.slice(0, 6), ...(await ask(id, "bytes=0-1")) })))));
  const sizes = out.map((o) => Number(String(o.cr).split("/")[1])).sort((a, b) => a - b);
  const big = ids[out.findIndex((o) => String(o.cr).endsWith(`/${sizes[sizes.length - 1]}`))];
  const total = sizes[sizes.length - 1];
  const checks = {
    open: await ask(big, "bytes=0-"), none: await ask(big, null), tail: await ask(big, `bytes=${total - 1000}-`),
    closed: await ask(big, `bytes=${total - 12000000}-${total - 1}`), beyond: await ask(big, `bytes=${total}-`),
    html: await ask("PROBE_html_sample", "bytes=0-"), unknown: await ask("abcdefghijklmno", "bytes=0-1"),
  };
  const count = (k: string) => out.reduce<Record<string, number>>((a, o) => ({ ...a, [String(o[k])]: (a[String(o[k])] ?? 0) + 1 }), {});
  return Response.json({ videos: ids.length, status: count("s"), types: count("type"), bytes: count("n"), sizesMB: sizes.map((x) => Math.round(x / 1e6)), checks });
}
