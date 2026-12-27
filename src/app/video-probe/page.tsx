import FigureVideo from "@/components/FigureVideo";
export default function P() {
  return <div style={{ width: 420, padding: 8 }}>
    <FigureVideo url="https://drive.google.com/file/d/PROBE_h264_sample/preview" title="測試一" />
    <FigureVideo url="https://drive.google.com/file/d/PROBE_h264_sam30/preview" title="測試二" />
    <FigureVideo url="https://drive.google.com/file/d/PROBE_html_sample/preview" title="測試三" />
  </div>;
}
