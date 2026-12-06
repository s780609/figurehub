import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/auth";

const IMAGE_MIMES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/heic",
  "image/heif",
];

const VIDEO_MIMES = [
  "video/mp4",
  "video/quicktime",
  "video/x-msvideo",
  "video/webm",
  "video/x-matroska",
];

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ folderId: string }> }
) {
  // 僅限登入使用者（後台表單使用），避免 API Key 配額被濫用
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "請先登入" }, { status: 401 });
  }

  const { folderId } = await params;

  // Google Drive ID 只會是英數、底線、連字號；嚴格檢查避免注入 Drive 查詢語法（q 參數）
  if (!/^[A-Za-z0-9_-]{10,100}$/.test(folderId)) {
    return NextResponse.json({ error: "資料夾 ID 格式不正確" }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "伺服器未設定 Google API Key" },
      { status: 500 }
    );
  }

  const query = `'${folderId}' in parents and trashed = false`;
  const fields = "files(id,name,mimeType)";
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=${encodeURIComponent(fields)}&pageSize=100&orderBy=name&key=${apiKey}`;

  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    // 詳細錯誤只記在伺服器 log，不回傳給前端（可能含 API Key 設定資訊）
    console.error("[Drive API] error:", res.status, await res.text());
    return NextResponse.json(
      { error: `無法讀取 Google Drive 資料夾（${res.status}），請確認資料夾已設為公開` },
      { status: 502 }
    );
  }

  const data = await res.json();

  const files = (data.files ?? [])
    .filter(
      (f: { mimeType: string }) =>
        IMAGE_MIMES.includes(f.mimeType) || VIDEO_MIMES.includes(f.mimeType)
    )
    .map((f: { id: string; name: string; mimeType: string }) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      type: IMAGE_MIMES.includes(f.mimeType) ? "image" : "video",
      url: IMAGE_MIMES.includes(f.mimeType)
        ? `https://drive.google.com/thumbnail?id=${f.id}&sz=w2000`
        : `https://drive.google.com/file/d/${f.id}/preview`,
    }));

  return NextResponse.json(
    { files },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
