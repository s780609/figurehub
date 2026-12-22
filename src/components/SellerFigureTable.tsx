import Link from "next/link";
import type { Figure } from "@/data/figures";
import CardDescription from "./CardDescription";
import { BOX_COLORS } from "./FigureCard";

/** 名稱欄固定在左側：手機水平捲動時仍看得到名稱（與首頁表格一致） */
const NAME_COL =
  "sticky left-0 z-10 w-[160px] min-w-[160px] max-w-[160px] sm:w-auto sm:min-w-[240px] sm:max-w-none bg-[var(--card-bg)] px-4 py-3 shadow-[inset_-1px_0_0_var(--card-border)]";

const BADGE = "inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium text-white";

/** 賣家頁的表格模式：欄位對應卡片上的資訊 */
export default function SellerFigureTable({
  figures,
  basePath = "",
  className = "",
}: {
  figures: Figure[];
  basePath?: string;
  className?: string;
}) {
  return (
    <div className={`overflow-x-auto rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] ${className}`}>
      <table className="w-full text-left text-base">
        <thead className="border-b border-[var(--card-border)] text-sm text-[var(--foreground)]/60">
          <tr>
            <th className={`${NAME_COL} font-medium`}>模型名稱</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">狀況</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">盒況</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">交易方式</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">銷售方式</th>
            <th className="whitespace-nowrap px-4 py-3 text-right font-medium">價格</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">狀態</th>
          </tr>
        </thead>
        <tbody>
          {figures.map((fig) => (
            <tr key={fig.id} className="border-b border-[var(--card-border)] last:border-b-0">
              <td className={NAME_COL}>
                <Link
                  href={`${basePath}/figure/${fig.id}`}
                  className="wrap-anywhere font-medium hover:text-[var(--accent)] hover:underline"
                >
                  {fig.name}
                </Link>
                {/* 說明：最多兩行；限制寬度，避免長說明把自動寬度的名稱欄撐寬 */}
                {fig.description && <CardDescription text={fig.description} className="mt-1 max-w-[360px]" />}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <span className={`${BADGE} ${fig.condition === "全新未拆" ? "bg-[var(--tag-new)]" : "bg-[var(--tag-opened)]"}`}>
                  {fig.condition}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <span className={`${BADGE} ${BOX_COLORS[fig.boxCondition]}`}>盒況{fig.boxCondition}</span>
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <span className={`${BADGE} bg-blue-600`}>{fig.shippingMethod}</span>
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <span className={`${BADGE} ${fig.saleMethod === "競標" ? "bg-orange-500" : "bg-indigo-600"}`}>
                  {fig.saleMethod}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-[var(--accent)]">
                NT${fig.price.toLocaleString()}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                {fig.soldStatus === "未售出" ? (
                  <span className="text-sm text-[var(--foreground)]/60">未售出</span>
                ) : (
                  <span className={`${BADGE} font-bold ${fig.soldStatus === "已售出" ? "bg-red-600" : "bg-yellow-500"}`}>
                    {fig.soldStatus}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
