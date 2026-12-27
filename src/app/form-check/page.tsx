import FigureForm from "@/components/FigureForm";
import PreorderMonthlyChart from "@/components/PreorderMonthlyChart";
import { parseFigureForm, ValidationError } from "@/lib/validation";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
// 測試分支專用：假資料，不讀寫資料庫
async function check(formData: FormData): Promise<{ error: string }> {
  "use server";
  await new Promise((r) => setTimeout(r, 1500));
  try {
    const { values, media } = parseFigureForm(formData);
    if (values.name === "滿額") return { error: "每個帳號最多 500 筆模型" };
    redirect(`/form-check?saved=${encodeURIComponent(`${values.name}|${values.condition}|${values.description}|${media.map((m) => m.url).join(",")}`)}`);
  } catch (e) {
    if (e instanceof ValidationError) return { error: e.message };
    throw e;
  }
}
const items = Array.from({ length: 8 }, (_, i) => ({ id: String(i), name: `預購${i}`, releaseDate: `2027-0${(i % 6) + 1}`, price: 1000 * (i + 1), arrived: false, status: "未到貨" as never, store: "店", platform: "平台" }));
export default async function P({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  return <div className="mx-auto max-w-2xl p-4">
    <p>SAVED: {(await searchParams).saved ?? "無"}</p>
    <PreorderMonthlyChart preorders={items} />
    <FigureForm action={check} />
  </div>;
}
