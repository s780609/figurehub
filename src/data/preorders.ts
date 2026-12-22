import { db } from "@/lib/db";
import { isUuid } from "@/lib/validation";
import { preorderFigures } from "@/lib/schema";
import { eq, asc } from "drizzle-orm";
import { getPreorderStatus, type PreorderStatus } from "@/lib/preorderStatus";
import { ensurePreorderNoteColumn } from "@/lib/migrations";

export interface PreorderFigure {
  id: string;
  userId?: string;
  name: string;
  releaseDate: string;
  price: number;
  arrived: boolean;
  /** 由到貨與發售日期推算：未到貨超過發售日期一年以上為「異常」 */
  status: PreorderStatus;
  store: string;
  platform: string;
  /** 備註，未填為 undefined */
  note?: string;
}

function mapRow(row: typeof preorderFigures.$inferSelect): PreorderFigure {
  return {
    id: row.id,
    userId: row.userId ?? undefined,
    name: row.name,
    releaseDate: row.releaseDate,
    price: row.price,
    arrived: row.arrived,
    status: getPreorderStatus(row.arrived, row.releaseDate),
    store: row.store,
    platform: row.platform,
    note: row.note ?? undefined,
  };
}

/** 取得某使用者的所有預購模型 */
export async function getAllPreorders(userId: string): Promise<PreorderFigure[]> {
  await ensurePreorderNoteColumn();
  const rows = await db
    .select()
    .from(preorderFigures)
    .where(eq(preorderFigures.userId, userId))
    .orderBy(asc(preorderFigures.createdAt));

  return rows.map(mapRow);
}

/** 取得單一預購模型 */
export async function getPreorderById(id: string): Promise<PreorderFigure | null> {
  // 非 uuid 直接回傳 null，避免資料庫拋錯變成 500
  if (!isUuid(id)) return null;
  await ensurePreorderNoteColumn();

  const [row] = await db
    .select()
    .from(preorderFigures)
    .where(eq(preorderFigures.id, id))
    .limit(1);

  if (!row) return null;
  return mapRow(row);
}
