import { getForSaleFigures, getSoldFigures } from "@/data/figures";
import FigureCard from "@/components/FigureCard";
import HomeFigureList from "@/components/HomeFigureList";

export const revalidate = 60;

export default async function HomePage() {
  const [forSale, { items, hasMore }] = await Promise.all([getForSaleFigures(), getSoldFigures()]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <section className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          二手模型資訊
        </h1>
        <p className="mt-2 text-[var(--foreground)]/60">
          二手公仔與模型的成交價格一覽
        </p>
      </section>

      {/* 在售中：手機為左右滑動的一排，避免把成交紀錄推得太下面；640px 以上為格狀 */}
      {forSale.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 text-xl font-bold">在售中</h2>
          <div className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 py-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:p-0 lg:grid-cols-4 xl:gap-6">
            {forSale.map(({ figure, sellerSlug }) => (
              <div key={figure.id} className="w-[44%] shrink-0 snap-start sm:w-auto [&>a]:h-full">
                <FigureCard figure={figure} basePath={`/u/${sellerSlug}`} />
              </div>
            ))}
          </div>
        </section>
      )}

      <h2 className="mb-4 text-xl font-bold">成交紀錄</h2>
      <HomeFigureList initialItems={items} initialHasMore={hasMore} />
    </div>
  );
}
