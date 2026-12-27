"use server";

import { db } from "@/lib/db";
import { figures, figureMedia, preorderFigures } from "@/lib/schema";
import { eq, and, isNull, ne, count } from "drizzle-orm";
import { getSoldFigures, type SoldSort } from "@/data/figures";
import { defaultDealDate } from "@/lib/dealDate";
import { getCurrentUserId, isCurrentUserAdmin, signOut } from "@/lib/auth";
import { isUuid, parseFigureForm, parsePreorderForm, ValidationError } from "@/lib/validation";
import { ensurePreorderNoteColumn } from "@/lib/migrations";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

// ---------- Auth ----------

export async function logoutAction() {
  await signOut({ redirectTo: "/admin/login" });
}

// ---------- 權限檢查 ----------
// 只允許擁有者操作自己的資料；未綁定使用者（userId 為 null）的資料
// 一律不可直接修改，須先由管理員認領，避免任何 Google 帳號都能改動。

async function requireOwnFigure(id: string, userId: string) {
  if (!isUuid(id)) redirect("/admin");
  const [existing] = await db
    .select()
    .from(figures)
    .where(and(eq(figures.id, id), eq(figures.userId, userId)))
    .limit(1);
  if (!existing) redirect("/admin");
  return existing;
}

async function requireOwnPreorder(id: string, userId: string) {
  if (!isUuid(id)) redirect("/admin/preorders");
  await ensurePreorderNoteColumn();
  const [existing] = await db
    .select()
    .from(preorderFigures)
    .where(and(eq(preorderFigures.id, id), eq(preorderFigures.userId, userId)))
    .limit(1);
  if (!existing) redirect("/admin/preorders");
  return existing;
}

// ---------- 數量上限 ----------
// 開放任何 Google 帳號登入，限制每人資料筆數，避免單一帳號大量寫入灌爆資料庫或洗版首頁。

const MAX_FIGURES_PER_USER = 500;
/** 每個帳號所有模型的照片加影片總數（單筆模型的上限在 validation.ts） */
const MAX_MEDIA_PER_USER = 10_000;
const MAX_PREORDERS_PER_USER = 3000;

async function requireFigureQuota(userId: string) {
  const [{ n }] = await db.select({ n: count() }).from(figures).where(eq(figures.userId, userId));
  if (n >= MAX_FIGURES_PER_USER) throw new ValidationError(`每個帳號最多 ${MAX_FIGURES_PER_USER} 筆模型`);
}

/** 新增或編輯後的照片/影片總數不可超過上限；已超過的人仍可儲存沒有增加數量的修改 */
async function requireMediaQuota(userId: string, mediaCount: number, figureId?: string) {
  const owned = db
    .select({ n: count() })
    .from(figureMedia)
    .innerJoin(figures, eq(figureMedia.figureId, figures.id));
  const [{ n: others }] = await owned.where(
    and(eq(figures.userId, userId), figureId ? ne(figures.id, figureId) : undefined)
  );
  if (others + mediaCount <= MAX_MEDIA_PER_USER) return;

  if (figureId) {
    const [{ n: current }] = await db
      .select({ n: count() })
      .from(figureMedia)
      .where(eq(figureMedia.figureId, figureId));
    if (mediaCount <= current) return;
  }
  throw new ValidationError(`每個帳號最多 ${MAX_MEDIA_PER_USER} 個照片/影片，目前其他模型已有 ${others} 個`);
}

async function requirePreorderQuota(userId: string) {
  const [{ n }] = await db.select({ n: count() }).from(preorderFigures).where(eq(preorderFigures.userId, userId));
  if (n >= MAX_PREORDERS_PER_USER) throw new ValidationError(`每個帳號最多 ${MAX_PREORDERS_PER_USER} 筆預購`);
}

// ---------- Figures CRUD ----------

/** 儲存失敗時回傳給表單顯示的訊息；成功時會直接跳轉，不會回傳 */
export type FigureActionResult = { error: string };

/** 輸入或數量不符規定時回傳訊息給表單，其他錯誤照常拋出 */
async function checkFigureInput<T>(check: () => Promise<T>): Promise<T | FigureActionResult> {
  try {
    return await check();
  } catch (err) {
    if (err instanceof ValidationError) return { error: err.message };
    throw err;
  }
}

export async function createFigure(formData: FormData): Promise<FigureActionResult> {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/admin/login");

  const input = await checkFigureInput(async () => {
    const parsed = parseFigureForm(formData);
    await requireFigureQuota(userId);
    await requireMediaQuota(userId, parsed.media.length);
    return parsed;
  });
  if ("error" in input) return input;
  const { values, media: mediaList } = input;

  const [inserted] = await db
    .insert(figures)
    .values({ userId, ...values })
    .returning();

  if (mediaList.length > 0) {
    await db.insert(figureMedia).values(
      mediaList.map((m, i) => ({
        figureId: inserted.id,
        type: m.type,
        url: m.url,
        sortOrder: i,
      }))
    );
  }

  revalidatePath("/");
  redirect("/admin");
}

export async function updateFigure(id: string, formData: FormData): Promise<FigureActionResult> {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/admin/login");

  // 確認此模型屬於目前使用者
  await requireOwnFigure(id, userId);

  const input = await checkFigureInput(async () => {
    const parsed = parseFigureForm(formData);
    await requireMediaQuota(userId, parsed.media.length, id);
    return parsed;
  });
  if ("error" in input) return input;
  const { values, media: mediaList } = input;

  await db
    .update(figures)
    .set(values)
    .where(eq(figures.id, id));

  // 刪掉舊媒體，重新插入
  await db.delete(figureMedia).where(eq(figureMedia.figureId, id));
  if (mediaList.length > 0) {
    await db.insert(figureMedia).values(
      mediaList.map((m, i) => ({
        figureId: id,
        type: m.type,
        url: m.url,
        sortOrder: i,
      }))
    );
  }

  revalidatePath("/");
  revalidatePath(`/figure/${id}`);
  redirect("/admin");
}

export async function deleteFigure(id: string) {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/admin/login");

  // 確認此模型屬於目前使用者
  await requireOwnFigure(id, userId);

  await db.delete(figures).where(eq(figures.id, id));

  revalidatePath("/");
  redirect("/admin");
}

/** 後台快速切換：銷售方式（出售 ↔ 競標） */
export async function cycleFigureSaleMethod(id: string) {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/admin/login");

  const existing = await requireOwnFigure(id, userId);

  const next = existing.saleMethod === "出售" ? "競標" : "出售";
  await db.update(figures).set({ saleMethod: next }).where(eq(figures.id, id));

  revalidatePath("/");
  revalidatePath("/admin");
}

/** 後台快速切換：售出狀態（未售出 → 準備中 → 已售出 → 未售出） */
export async function cycleFigureSoldStatus(id: string) {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/admin/login");

  const existing = await requireOwnFigure(id, userId);

  const cycle = ["未售出", "準備中", "已售出"] as const;
  const next = cycle[(cycle.indexOf(existing.soldStatus) + 1) % cycle.length];
  const dealDate =
    next === "已售出"
      ? existing.dealDate ?? defaultDealDate(existing.saleMethod, existing.bidEndTime)
      : null;
  await db.update(figures).set({ soldStatus: next, dealDate }).where(eq(figures.id, id));

  revalidatePath("/");
  revalidatePath("/admin");
}

// ---------- Preorder Figures CRUD ----------

export async function createPreorder(formData: FormData) {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/admin/login");

  const { name, releaseDate, price, arrived, store, platform, note } = parsePreorderForm(formData);

  await ensurePreorderNoteColumn();
  await requirePreorderQuota(userId);
  await db.insert(preorderFigures).values({
    userId,
    name,
    releaseDate,
    price,
    arrived,
    store,
    platform,
    note,
  });

  revalidatePath("/admin/preorders");
  redirect("/admin/preorders");
}

export async function updatePreorder(id: string, formData: FormData) {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/admin/login");

  await requireOwnPreorder(id, userId);

  const { name, releaseDate, price, arrived, store, platform, note } = parsePreorderForm(formData);

  await db
    .update(preorderFigures)
    .set({ name, releaseDate, price, arrived, store, platform, note })
    .where(eq(preorderFigures.id, id));

  revalidatePath("/admin/preorders");
  redirect("/admin/preorders");
}

export async function deletePreorder(id: string) {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/admin/login");

  await requireOwnPreorder(id, userId);

  await db.delete(preorderFigures).where(eq(preorderFigures.id, id));

  revalidatePath("/admin/preorders");
  redirect("/admin/preorders");
}

export async function togglePreorderArrived(id: string) {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/admin/login");

  const existing = await requireOwnPreorder(id, userId);

  await db
    .update(preorderFigures)
    .set({ arrived: !existing.arrived })
    .where(eq(preorderFigures.id, id));

  revalidatePath("/admin/preorders");
}

// ---------- 首頁成交紀錄 ----------

/** 首頁無限捲動 / 排序用：分頁載入已售出模型（公開資料，不需登入） */
const MAX_SOLD_OFFSET = 10_000;

export async function loadSoldFigures(offset: number, sort: SoldSort) {
  // 任何人都能直接呼叫此 Server Action：限制 offset，避免超大值讓資料庫做大量掃描
  const safeOffset = Number.isInteger(offset) && offset >= 0 ? Math.min(offset, MAX_SOLD_OFFSET) : 0;
  const safeSort: SoldSort = sort === "priceAsc" || sort === "priceDesc" ? sort : "latest";
  return getSoldFigures(safeOffset, safeSort);
}

// ---------- 認領現有模型 ----------

export async function claimUnownedFigures() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/admin/login");
  // 開放任何 Google 帳號登入，因此認領僅限 ADMIN_EMAILS 名單內的管理員
  if (!(await isCurrentUserAdmin())) redirect("/admin");

  await db
    .update(figures)
    .set({ userId })
    .where(isNull(figures.userId));

  revalidatePath("/");
  redirect("/admin");
}
