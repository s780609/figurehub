/** 模型標籤的背景色：卡片、表格、詳情頁、產生文章頁共用，改顏色只需改這裡 */

export function conditionColor(condition: string): string {
  return condition === "全新未拆" ? "bg-[var(--tag-new)]" : "bg-[var(--tag-opened)]";
}

export const BOX_COLORS: Record<string, string> = {
  佳: "bg-emerald-600",
  普通: "bg-yellow-600",
  差: "bg-red-500",
  無盒: "bg-neutral-500",
};

export function saleMethodColor(saleMethod: string): string {
  return saleMethod === "競標" ? "bg-orange-500" : "bg-indigo-600";
}

/** 已售出、準備中（未售出不顯示標籤） */
export function soldStatusColor(soldStatus: string): string {
  return soldStatus === "已售出" ? "bg-red-600" : "bg-yellow-500";
}
