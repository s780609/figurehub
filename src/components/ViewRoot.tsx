import type { ReactNode } from "react";
import { viewModeScript, type ViewMode } from "@/lib/useViewMode";

/**
 * 表格／卡片列表的外層：裡面的模式區塊標 data-view-pane、切換按鈕標 data-view-btn，
 * 由 globals.css 依 data-view（或沒選過時依寬度）決定顯示與按鈕亮起。
 *
 * 伺服器產生的畫面（view 為 null）會帶一段內嵌 script，在列表畫出前讀 cookie 設定 data-view，避免閃爍；
 * 瀏覽器接手後 view 有值，script 不再輸出，data-view 由 React 設定。
 */
export default function ViewRoot({
  storageKey,
  view,
  children,
}: {
  storageKey: string;
  view: ViewMode | null;
  children: ReactNode;
}) {
  return (
    // script 會在接手前加上 data-view，與伺服器畫面不同屬正常
    <div data-view-root="" data-view={view ?? undefined} suppressHydrationWarning>
      {view === null && <script dangerouslySetInnerHTML={{ __html: viewModeScript(storageKey) }} />}
      {children}
    </div>
  );
}
