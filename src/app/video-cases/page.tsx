import FigureVideo from "@/components/FigureVideo";
// 測試分支專用
export default function P() {
  return <div className="mx-auto grid max-w-md gap-4 p-4">
    <FigureVideo url="https://drive.google.com/file/d/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/preview" title="截圖不存在" />
    <FigureVideo url="https://evil.example/file/d/BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB/x" title="別的網站但有 ID" />
    <FigureVideo url="javascript:alert(1)" title="讀不出 ID" />
  </div>;
}
