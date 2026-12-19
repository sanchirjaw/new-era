import { OFFER, formatMnt, discountPct } from "@/lib/site"
import { cn } from "@/lib/utils"

/** ~~210,000₮~~ 49,000₮ · 12/31 хүртэл · 6 сарын хандалт */
export function PriceLine({
  price = OFFER.price,
  originalPrice = OFFER.originalPrice,
  months = OFFER.accessMonths,
  className,
  showMeta = true,
}: {
  price?: number
  originalPrice?: number
  months?: number
  className?: string
  showMeta?: boolean
}) {
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular", className)}>
      {originalPrice > price && (
        <s className="font-display text-[1.05em] font-semibold text-muted-ink decoration-[1.5px]">
          {formatMnt(originalPrice)}
        </s>
      )}
      <span className="font-display text-[1.35em] font-extrabold tracking-[-0.02em] text-mint">
        {formatMnt(price)}
      </span>
      {showMeta && (
        <span className="text-[0.92em] font-medium text-grey">
          {OFFER.deadlineLabel} · {months} сарын хандалт
        </span>
      )}
    </p>
  )
}

export function DiscountBadge({ price = OFFER.price, originalPrice = OFFER.originalPrice }) {
  if (!(originalPrice > price)) return null
  return (
    <span className="inline-flex items-center rounded-full bg-mint/12 px-2.5 py-1 text-xs font-bold text-mint tabular">
      −{discountPct(price, originalPrice)}%
    </span>
  )
}
