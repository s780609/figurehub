import Link from "next/link";
import type { Figure } from "@/data/figures";
import CardDescription from "./CardDescription";
import { DESKTOP_COL, PUBLIC_NAME_COL } from "@/lib/tableStyles";
import { conditionColor, BOX_COLORS, saleMethodColor, soldStatusColor } from "@/lib/badgeColors";

const BADGE = "inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium text-white";

/** 賣家頁的表格模式：欄位對應卡片上的資訊 */
export default function SellerFigureTable({ figures, basePath = "" }: { figures: Figure[]; basePath?: string }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)]">
      <table className="w-full text-left text-sm sm:text-base">
        <thead className="border-b border-[var(--card-border)] text-sm text-[var(--foreground)]/60">
          <tr>
            <th className={`${PUBLIC_NAME_COL} font-medium`}>模型名稱</th>
            <th className={`${DESKTOP_COL} whitespace-nowrap px-4 py-3 font-medium`}>狀況</th>
            <th className={`${DESKTOP_COL} whitespace-nowrap px-4 py-3 font-medium`}>盒況</th>
            <th className={`${DESKTOP_COL} whitespace-nowrap px-4 py-3 font-medium`}>交易方式</th>
            <th className={`${DESKTOP_COL} whitespace-nowrap px-4 py-3 font-medium`}>銷售方式</th>
            <th className="whitespace-nowrap px-2 py-3 text-right sm:px-4 font-medium">價格</th>
            <th className="whitespace-nowrap px-2 py-3 font-medium sm:px-4">狀態</th>
          </tr>
        </thead>
        <tbody>
          {figures.map((fig) => (
            <tr key={fig.id} className="border-b border-[var(--card-border)] last:border-b-0">
              <td className={PUBLIC_NAME_COL}>
                <Link
                  href={`${basePath}/figure/${fig.id}`}
                  className="wrap-anywhere font-medium hover:text-[var(--accent)] hover:underline"
                >
                  {fig.name}
                </Link>
                {/* 說明：最多兩行；限制寬度，避免長說明把自動寬度的名稱欄撐寬 */}
                {fig.description && <CardDescription text={fig.description} className="mt-1 max-w-[360px]" />}
              </td>
              <td className={`${DESKTOP_COL} whitespace-nowrap px-4 py-3`}>
                <span className={`${BADGE} ${conditionColor(fig.condition)}`}>
                  {fig.condition}
                </span>
              </td>
              <td className={`${DESKTOP_COL} whitespace-nowrap px-4 py-3`}>
                <span className={`${BADGE} ${BOX_COLORS[fig.boxCondition]}`}>盒況{fig.boxCondition}</span>
              </td>
              <td className={`${DESKTOP_COL} whitespace-nowrap px-4 py-3`}>
                <span className={`${BADGE} bg-blue-600`}>{fig.shippingMethod}</span>
              </td>
              <td className={`${DESKTOP_COL} whitespace-nowrap px-4 py-3`}>
                <span className={`${BADGE} ${saleMethodColor(fig.saleMethod)}`}>
                  {fig.saleMethod}
                </span>
              </td>
              <td className="whitespace-nowrap px-2 py-3 text-right sm:px-4 font-bold text-[var(--accent)]">
                NT${fig.price.toLocaleString()}
              </td>
              <td className="whitespace-nowrap px-2 py-3 sm:px-4">
                {fig.soldStatus === "未售出" ? (
                  <span className="text-sm text-[var(--foreground)]/60">未售出</span>
                ) : (
                  <span className={`${BADGE} font-bold ${soldStatusColor(fig.soldStatus)}`}>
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
