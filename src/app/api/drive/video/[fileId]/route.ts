import { sql, and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { figureMedia } from "@/lib/schema";
import { reserveVideoBytes } from "@/lib/videoBudget";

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

/**
 * 允許轉送的檔案類型。任何人都能登入並登記影片網址，檔案內容不可信任：
 * 若照抄 Drive 回傳的類型，HTML 或 SVG 檔就會變成在本站網域執行的網頁（XSS）。
 */
const VIDEO_TYPES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/x-msvideo",
  "video/webm",
  "video/x-matroska",
]);

/** 沒指定結尾的請求（Chrome、Firefox、爬蟲）每次最多回傳的大小，瀏覽器會自動接著要下一段 */
const MAX_OPEN_RANGE_BYTES = 8 * 1024 * 1024;

/**
 * 決定向 Drive 要哪一段。
 * - 有寫結尾的範圍原樣轉送：iPhone 會檢查回應長度是否與要求相同，縮短可能無法播放。
 * - 沒寫結尾或沒帶 Range 的，只給一段。
 */
function toUpstreamRange(range: string | null): string {
  const match = range?.match(/^bytes=(\d{0,15})-(\d{0,15})$/);
  if (match && match[2]) return `bytes=${match[1]}-${match[2]}`;
  const start = match?.[1] ? Number(match[1]) : 0;
  return `bytes=${start}-${start + MAX_OPEN_RANGE_BYTES - 1}`;
}

/** 要帶回瀏覽器的標頭；iPhone Safari 需要 Range 回應（206 + Content-Range）才會播放影片 */
const FORWARDED_HEADERS = ["content-length", "content-range", "etag", "last-modified"];

/**
 * 轉送 Google Drive 的影片原檔給 <video> 播放。
 * Drive 的下載網址禁止其他網站嵌入，API 網址又會暴露 API Key，所以由後端轉送。
 * 這個路徑的 CSP 等安全標頭在 next.config.ts 設定。
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await params;

  if (!/^[A-Za-z0-9_-]{10,100}$/.test(fileId)) {
    return new Response(null, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) return new Response(null, { status: 500 });

  // 測試分支專用：固定的公開範例檔，不會合進 main
  const PROBES: Record<string, string> = {
    PROBE_h264_sample: "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/1080/Big_Buck_Bunny_1080_10s_30MB.mp4",
    PROBE_h264_sam30: "https://download.samplelib.com/mp4/sample-30s.mp4",
    PROBE_h264_sintel: "https://media.w3.org/2010/05/sintel/trailer_hd.mp4",
    PROBE_html_sample: "https://example.com/",
  };
  const probeUrl = PROBES[fileId];
  if (!probeUrl && !(await isFigureVideo(fileId))) {
    return new Response(null, { status: 404 });
  }

  if (probeUrl) console.log("[probe] range", request.headers.get("range"), "->", toUpstreamRange(request.headers.get("range")));
  const upstream = await fetch(
    probeUrl ?? `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media&key=${apiKey}`,
    {
      headers: {
        Range: toUpstreamRange(request.headers.get("range")),
        // 不要壓縮，Content-Length 才會等於實際送出的大小
        "Accept-Encoding": "identity",
      },
      cache: "no-store",
      // 使用者離開或跳轉進度時一併中止，不繼續下載
      signal: request.signal,
    }
  );

  if (upstream.status === 416) {
    await upstream.body?.cancel();
    return new Response(null, { status: 416 });
  }
  if (!upstream.ok) {
    console.error("[Drive video] error:", upstream.status, await upstream.text());
    return new Response(null, { status: 502 });
  }

  const type = upstream.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  if (!VIDEO_TYPES.has(type)) {
    await upstream.body?.cancel();
    console.warn("[Drive video] 拒絕非影片檔案：", type);
    return new Response(null, { status: 415 });
  }

  const size = Number(upstream.headers.get("content-length"));
  if (!upstream.body || !Number.isSafeInteger(size) || size <= 0) {
    await upstream.body?.cancel();
    return new Response(null, { status: 502 });
  }

  const refund = reserveVideoBytes(size);
  if (!refund) {
    await upstream.body.cancel();
    console.warn("[Drive video] 今日轉送流量已達上限");
    return new Response(null, { status: 429, headers: { "Retry-After": "3600" } });
  }

  const headers = new Headers({
    "Content-Type": type,
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    // 只讓瀏覽器自己快取，重播時不必重新下載
    "Cache-Control": "private, max-age=86400",
  });
  for (const name of FORWARDED_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }

  return new Response(meter(upstream.body, size, refund, request.signal), { status: upstream.status, headers });
}

/** HEAD 不提供：Next.js 預設會用 GET 代替，白白向 Drive 下載又不會播放 */
export function HEAD() {
  return new Response(null, { status: 405, headers: { Allow: "GET" } });
}

/** 邊轉送邊計算送出的大小，結束或中斷時把沒送出的額度還回去 */
function meter(
  body: ReadableStream<Uint8Array>,
  size: number,
  refund: (unsentBytes: number) => void,
  signal: AbortSignal
): ReadableStream<Uint8Array> {
  const reader = body.getReader();
  let sent = 0;
  let settled = false;
  const settle = () => {
    if (settled) return;
    settled = true;
    refund(Math.max(0, size - sent));
  };
  // 使用者離開時串流不一定會再被讀取，直接在中斷當下結算
  signal.addEventListener("abort", settle, { once: true });

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          settle();
          controller.close();
          return;
        }
        sent += value.byteLength;
        controller.enqueue(value);
      } catch (err) {
        settle();
        controller.error(err);
      }
    },
    async cancel(reason) {
      settle();
      await reader.cancel(reason);
    },
  });
}
