import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

/**
 * 一次性資料庫清理：於使用者登入後執行（next-auth events.signIn）。
 *
 * 目前內容：移除已停用的綠界付款訂單資料表 orders 與列舉 order_status。
 * - 全部使用 IF EXISTS，重複執行不會出錯（冪等）。
 * - 同一個伺服器執行個體成功一次後就不再執行。
 * - 失敗只記錄 log，不影響登入。
 * 確認正式資料庫已清理完成後，可移除此檔案與 auth.ts 的呼叫。
 */
let completed = false;

let preorderNotePromise: Promise<void> | null = null;

/**
 * 確保 preorder_figures 有 note（備註）欄位。
 * 新程式部署後可能早於資料庫變更，所以在第一次讀寫預購資料前自動補上欄位：
 * - ADD COLUMN IF NOT EXISTS，重複執行不會出錯（冪等）
 * - 同一個伺服器執行個體只執行一次；失敗會清掉快取，下次再試
 */
export function ensurePreorderNoteColumn(): Promise<void> {
  preorderNotePromise ??= db
    .execute(sql`ALTER TABLE preorder_figures ADD COLUMN IF NOT EXISTS note text`)
    .then(() => undefined)
    .catch((err) => {
      preorderNotePromise = null;
      throw err;
    });
  return preorderNotePromise;
}

export async function runPendingMigrations(): Promise<void> {
  if (completed) return;
  try {
    // neon-http 一次只能執行一條語句，需分開執行；先刪資料表才能刪它使用的列舉
    await db.execute(sql`DROP TABLE IF EXISTS orders`);
    await db.execute(sql`DROP TYPE IF EXISTS order_status`);
    completed = true;
    console.log("[migrations] 已清理 orders 資料表與 order_status 列舉");
  } catch (err) {
    console.error("[migrations] 執行失敗：", err);
  }
}
