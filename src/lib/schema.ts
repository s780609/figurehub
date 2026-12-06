import {
  pgTable,
  uuid,
  varchar,
  integer,
  text,
  timestamp,
  date,
  pgEnum,
  boolean,
} from "drizzle-orm/pg-core";

// ---------- Users ----------

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  googleId: varchar("google_id", { length: 255 }).notNull().unique(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  avatarUrl: text("avatar_url"),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ---------- Figures ----------

export const conditionEnum = pgEnum("figure_condition", [
  "全新未拆",
  "拆擺",
]);

export const boxConditionEnum = pgEnum("box_condition", [
  "佳",
  "普通",
  "差",
  "無盒",
]);

export const shippingMethodEnum = pgEnum("shipping_method", [
  "賣貨便",
  "郵寄",
  "黑貓",
]);

export const saleMethodEnum = pgEnum("sale_method", ["出售", "競標"]);

export const soldStatusEnum = pgEnum("sold_status", ["未售出", "準備中", "已售出"]);

export const mediaTypeEnum = pgEnum("media_type", ["image", "video"]);

export const figures = pgTable("figures", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  price: integer("price").notNull(),
  condition: conditionEnum("condition").notNull(),
  boxCondition: boxConditionEnum("box_condition").notNull(),
  shippingMethod: shippingMethodEnum("shipping_method").notNull(),
  saleMethod: saleMethodEnum("sale_method").default("出售").notNull(),
  bidEndTime: varchar("bid_end_time", { length: 100 }),
  dealPrice: integer("deal_price"),
  dealDate: date("deal_date"),
  soldStatus: soldStatusEnum("sold_status").default("未售出").notNull(),
  description: text("description"),
  driveFolderUrl: text("drive_folder_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ---------- Preorder Figures ----------

export const preorderFigures = pgTable("preorder_figures", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  releaseDate: varchar("release_date", { length: 10 }).notNull(),
  price: integer("price").notNull(),
  arrived: boolean("arrived").default(false).notNull(),
  store: varchar("store", { length: 255 }).notNull(),
  platform: varchar("platform", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const figureMedia = pgTable("figure_media", {
  id: uuid("id").defaultRandom().primaryKey(),
  figureId: uuid("figure_id")
    .references(() => figures.id, { onDelete: "cascade" })
    .notNull(),
  type: mediaTypeEnum("type").notNull(),
  url: text("url").notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
});

// ---------- Orders (ECPay 站內付 2.0) ----------

export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "paid",
  "failed",
]);

// 訂單（舊綠界金流使用，付款功能已移除）
// 保留定義以免 drizzle-kit push 刪除資料表與歷史訂單；scripts/export-csv.ts 仍會匯出
export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  figureId: uuid("figure_id")
    .references(() => figures.id, { onDelete: "cascade" })
    .notNull(),
  merchantTradeNo: varchar("merchant_trade_no", { length: 20 })
    .notNull()
    .unique(),
  ecpayTradeNo: varchar("ecpay_trade_no", { length: 64 }),
  amount: integer("amount").notNull(),
  buyerEmail: varchar("buyer_email", { length: 100 }).notNull(),
  status: orderStatusEnum("status").default("pending").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  paidAt: timestamp("paid_at"),
});
