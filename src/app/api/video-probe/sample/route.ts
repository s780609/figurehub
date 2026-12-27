import { GET as video } from "@/app/api/drive/video/[fileId]/route";
export const dynamic = "force-dynamic";
export async function GET() {
  const out: unknown[] = [];
  for (const u of ["https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/1080/Big_Buck_Bunny_1080_10s_30MB.mp4", "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4", "https://download.samplelib.com/mp4/sample-30s.mp4", "https://media.w3.org/2010/05/sintel/trailer_hd.mp4", "https://storage.googleapis.com/web-dev-assets/video-and-source-tags/chrome.mp4"]) {
    const t = Date.now();
    try { const r = await fetch(u, { headers: { Range: "bytes=0-999999", "Accept-Encoding": "identity" }, signal: AbortSignal.timeout(8000), cache: "no-store" }); const b = Buffer.from(await r.arrayBuffer()); const s = b.toString("latin1"); out.push([u, r.status, b.length, r.headers.get("content-type"), r.headers.get("content-range"), Date.now() - t, ["avc1", "moov", "hvc1"].filter((x) => s.includes(x))]); } catch (e) { out.push([u, String(e), Date.now() - t]); }
  }
  const t = Date.now();
  try { const r = await video(new Request("https://x/", { headers: { range: "bytes=0-" } }), { params: Promise.resolve({ fileId: "PROBE_h264_sample" }) }); const n = (await r.arrayBuffer()).byteLength; out.push(["route", r.status, n, r.headers.get("content-range"), Date.now() - t]); } catch (e) { out.push(String(e)); }
  return Response.json(out);
}
