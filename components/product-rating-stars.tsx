import { Star } from "lucide-react";

export function ProductRatingStars({
  rating,
  count,
}: {
  rating: number;
  count: number;
}) {
  const safeRating = Number.isFinite(rating)
    ? Math.max(0, Math.min(5, rating))
    : 0;
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0;
  const label = safeCount
    ? `Rated ${safeRating.toFixed(1)} out of 5 from ${safeCount} ratings`
    : "No ratings yet";

  return (
    <span
      role="img"
      aria-label={label}
      className="inline-flex items-center gap-1 text-[10px] leading-none"
    >
      <span aria-hidden="true" className="inline-flex items-center gap-px">
        {Array.from({ length: 5 }, (_, index) => {
          const fill = Math.max(0, Math.min(1, safeRating - index));
          return (
            <span key={index} className="relative size-3 shrink-0">
              <Star className="absolute inset-0 size-3 text-zinc-300" />
              {fill ? (
                <span
                  className="absolute inset-y-0 left-0 overflow-hidden"
                  style={{ width: `${fill * 100}%` }}
                >
                  <Star className="absolute left-0 top-0 size-3 max-w-none fill-amber-400 text-amber-400" />
                </span>
              ) : null}
            </span>
          );
        })}
      </span>
      {safeCount ? (
        <span aria-hidden="true" className="text-zinc-500">
          ({safeCount})
        </span>
      ) : null}
    </span>
  );
}
