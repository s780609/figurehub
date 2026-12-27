import FigureVideo from "@/components/FigureVideo";
import RangeCheck from "./RangeCheck";
// 暫時的診斷頁，只在 preview 分支，不會合進 main
export default function P() {
  return (<div className="p-4"><FigureVideo url="https://drive.google.com/file/d/TESTFILE0000/preview" title="測試影片" /><RangeCheck /></div>);
}
