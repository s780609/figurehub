import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { db } from "@/lib/db";
import { users } from "@/lib/schema";
import { eq } from "drizzle-orm";
import { runPendingMigrations } from "@/lib/migrations";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async signIn({ profile }) {
      if (!profile?.sub || !profile?.email) return false;
      // 只接受 Google 已驗證的 email：管理員權限（ADMIN_EMAILS）以 email 判斷
      if (profile.email_verified !== true) return false;

      // 查找或建立使用者
      const existing = await db
        .select()
        .from(users)
        .where(eq(users.googleId, profile.sub))
        .limit(1);

      if (existing.length === 0) {
        // 賣場網址 /u/<slug> 是公開的，不可用 email 前綴（Gmail 使用者等於公開 email），改用隨機字串
        const slug = await generateUniqueSlug();

        await db.insert(users).values({
          googleId: profile.sub,
          email: profile.email,
          name: (profile.name as string) ?? profile.email,
          avatarUrl: (profile.picture as string) ?? null,
          slug,
        });
      } else {
        // 更新名稱和頭像
        await db
          .update(users)
          .set({
            name: (profile.name as string) ?? existing[0].name,
            avatarUrl: (profile.picture as string) ?? existing[0].avatarUrl,
          })
          .where(eq(users.googleId, profile.sub));
      }

      return true;
    },

    async jwt({ token, profile }) {
      if (profile?.sub) {
        // 登入時把 DB user id 存入 token
        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.googleId, profile.sub))
          .limit(1);
        if (user) {
          token.userId = user.id;
          token.slug = user.slug;
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (token.userId) {
        session.user.id = token.userId as string;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (session.user as any).slug = token.slug;
      }
      return session;
    },
  },
  events: {
    // 登入後執行一次性資料庫清理（冪等，失敗不影響登入）
    async signIn() {
      await runPendingMigrations();
    },
  },
  pages: {
    signIn: "/admin/login",
  },
  session: {
    strategy: "jwt",
  },
});

/** 產生未被使用的隨機 slug（10 碼英數；碰撞機率極低，仍檢查並重試） */
async function generateUniqueSlug(): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const slug = crypto.randomUUID().replace(/-/g, "").slice(0, 10);
    const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.slug, slug)).limit(1);
    if (!taken) return slug;
  }
  throw new Error("無法產生賣場網址，請重試");
}

/** 取得目前登入使用者的 DB user ID，未登入回傳 null */
export async function getCurrentUserId(): Promise<string | null> {
  const session = await auth();
  return (session?.user?.id as string) ?? null;
}

/**
 * 目前登入者是否為管理員（email 列於環境變數 ADMIN_EMAILS，逗號分隔）。
 * 未設定 ADMIN_EMAILS 時一律視為非管理員。
 */
export async function isCurrentUserAdmin(): Promise<boolean> {
  const session = await auth();
  const email = session?.user?.email?.toLowerCase();
  if (!email) return false;
  const admins = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email);
}

/** 取得目前登入使用者的 slug，未登入回傳 null */
export async function getCurrentUserSlug(): Promise<string | null> {
  const session = await auth();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((session?.user as any)?.slug as string) ?? null;
}
