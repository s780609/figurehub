import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { figures, orders, users } from "@/lib/schema";
import { eq } from "drizzle-orm";
import { generateMerchantTradeNo, generateAioParams } from "@/lib/ecpay";
import { isEmail, isUuid } from "@/lib/validation";

// AIO 全方位金流 — 建立訂單並產生跳轉綠界付款頁的表單參數
// 來源：guides/01-payment-aio.md

const ALLOWED_SELLER_SLUG = process.env.ECPAY_SELLER_SLUG;

export async function POST(req: NextRequest) {
  if (process.env.NEXT_PUBLIC_ENABLE_CREDIT_CARD !== "true") {
    return NextResponse.json(
      { error: "信用卡付款功能目前未開放" },
      { status: 403 }
    );
  }

  let body: { figureId?: unknown; buyerEmail?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "請求格式錯誤" }, { status: 400 });
  }
  const figureId = body?.figureId;
  const buyerEmail = typeof body?.buyerEmail === "string" ? body.buyerEmail.trim() : "";

  if (!figureId || !buyerEmail) {
    return NextResponse.json({ error: "缺少必填欄位" }, { status: 400 });
  }
  if (!isUuid(figureId)) {
    return NextResponse.json({ error: "商品不存在" }, { status: 404 });
  }
  if (!isEmail(buyerEmail)) {
    return NextResponse.json({ error: "Email 格式不正確" }, { status: 400 });
  }

  // 查詢商品
  const [figure] = await db
    .select()
    .from(figures)
    .where(eq(figures.id, figureId))
    .limit(1);

  if (!figure) {
    return NextResponse.json({ error: "商品不存在" }, { status: 404 });
  }
  if (figure.soldStatus !== "未售出") {
    return NextResponse.json({ error: "商品已售出" }, { status: 400 });
  }

  // 信用卡功能僅開放給特定賣家
  if (figure.userId) {
    const [seller] = await db
      .select({ slug: users.slug })
      .from(users)
      .where(eq(users.id, figure.userId))
      .limit(1);
    if (!seller || seller.slug !== ALLOWED_SELLER_SLUG) {
      return NextResponse.json(
        { error: "此賣家未開放信用卡付款" },
        { status: 403 }
      );
    }
  } else {
    return NextResponse.json(
      { error: "此商品未開放信用卡付款" },
      { status: 403 }
    );
  }

  const merchantTradeNo = generateMerchantTradeNo();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://figurehub.xyz";

  try {
    // 建立 pending 訂單（不更新 soldStatus，等付款確認後再更新）
    await db.insert(orders).values({
      figureId,
      merchantTradeNo,
      amount: figure.price,
      buyerEmail,
      status: "pending",
    });

    // 產生 AIO 表單參數（CMV-SHA256）
    const { params, actionUrl } = generateAioParams({
      merchantTradeNo,
      totalAmount: figure.price,
      itemName: figure.name,
      returnUrl: `${siteUrl}/api/ecpay/callback`,
      orderResultUrl: `${siteUrl}/api/ecpay/result`,
    });

    return NextResponse.json({ params, actionUrl, merchantTradeNo });
  } catch (err: unknown) {
    // 內部錯誤細節只記 log，不回傳給前端
    console.error("[ECPay Checkout] error:", err);
    return NextResponse.json({ error: "建立訂單失敗，請稍後再試" }, { status: 500 });
  }
}
