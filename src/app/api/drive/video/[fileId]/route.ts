import { sql, and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { figureMedia } from "@/lib/schema";

/** 這個執行個體確認過的影片：播放一支影片會連續送出多個 Range 請求，不必每次都查資料庫 */
const knownVideoIds = new Set<string>();

/** 只轉送模型資料裡有登記的影片，避免被拿來轉送任意雲端檔案 */
async function isFigureVideo(fileId: string): Promise<boolean> {
  if (knownVideoIds.has(fileId)) return true;
  const [row] = await db
    .select({ id: figureMedia.id })
    .from(figureMedia)
    .where(and(eq(figureMedia.type, "video"), sql`position(${fileId} in ${figureMedia.url}) > 0`))
    .limit(1);
  if (row) knownVideoIds.add(fileId);
  return Boolean(row);
}

/** 要原樣帶回瀏覽器的標頭；iPhone Safari 需要 Range 回應（206 + Content-Range）才會播放影片 */
const FORWARDED_HEADERS = ["content-type", "content-length", "content-range", "etag", "last-modified"];

/**
 * 轉送 Google Drive 的影片原檔給 <video> 播放。
 * Drive 的下載網址禁止其他網站嵌入，API 網址又會暴露 API Key，所以由後端轉送。
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await params;

  if (!/^[A-Za-z0-9_-]{10,100}$/.test(fileId)) {
    return new Response(null, { status: 400 });
  }

  if (fileId === "TESTFILE0000") {
    const { TEST_MOV } = await import("@/app/video-probe/testMov");
    const buf = Buffer.from(TEST_MOV, "base64");
    const m = /bytes=(\d+)-(\d*)/.exec(request.headers.get("range") ?? "");
    const a = m ? Number(m[1]) : 0, b = m && m[2] ? Math.min(Number(m[2]), buf.length - 1) : buf.length - 1;
    return new Response(new Uint8Array(buf.subarray(a, b + 1)), { status: m ? 206 : 200, headers: { "content-type": "video/quicktime", "accept-ranges": "bytes", "content-length": String(b - a + 1), ...(m && { "content-range": `bytes ${a}-${b}/${buf.length}` }) } });
  }

  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) return new Response(null, { status: 500 });

  if (!(await isFigureVideo(fileId))) {
    return new Response(null, { status: 404 });
  }

  const range = request.headers.get("range");
  const upstream = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media&key=${apiKey}`,
    {
      headers: range ? { Range: range } : {},
      cache: "no-store",
      // 使用者離開或跳轉進度時一併中止，不繼續下載
      signal: request.signal,
    }
  );

  if (upstream.status === 416) {
    return new Response(null, { status: 416 });
  }
  if (!upstream.ok) {
    console.error("[Drive video] error:", upstream.status, await upstream.text());
    return new Response(null, { status: 502 });
  }

  const headers = new Headers({
    "Accept-Ranges": "bytes",
    // 只讓瀏覽器自己快取，重播時不必重新下載
    "Cache-Control": "private, max-age=86400",
  });
  for (const name of FORWARDED_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }

  return new Response(upstream.body, { status: upstream.status, headers });
}
