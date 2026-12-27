import { db } from "@/lib/db";
import { figureMedia } from "@/lib/schema";
import { eq } from "drizzle-orm";
import { extractFileId } from "@/lib/gdrive";
import ClientProbe from "./ClientProbe";
import VideoTest from "./VideoTest";
export const dynamic = "force-dynamic";
// 暫時的診斷頁，只在 preview 分支，不會合進 main；全程不使用金鑰
export default async function P({ searchParams }: { searchParams: Promise<{ ui?: string }> }) {
  if ((await searchParams).ui) return <VideoTest cases={[
    { name: "彩條短片", url: "/video-probe/clip", cors: true },
    { name: "彩條短片，指定類型", url: "/video-probe/clip", cors: true, type: "video/mp4" },
    { name: "不存在的檔案", url: "/video-probe/none", cors: true },
    { name: "依前面結果", url: "/video-probe/clip", cors: true, onlyIfPassed: ["不存在的檔案"] },
  ]} />;
  const rows = await db.select({ url: figureMedia.url }).from(figureMedia).where(eq(figureMedia.type, "video"));
  return <ClientProbe ids={[...new Set(rows.map((r) => extractFileId(r.url)).filter((x): x is string => !!x))]} />;
}
