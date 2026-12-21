import { ShieldCheck } from "lucide-react";
import { trustTier } from "@/lib/trust";

/**
 * A green → amber → red continuum with a marker at the score, so the same
 * meter reads as trustworthy at the top and risky at the bottom.
 */
export function TrustMeter({
  score,
  className = "",
}: {
  score: number;
  className?: string;
}) {
  const tier = trustTier(score);

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[10px] font-medium tracking-[0.04em] text-[var(--color-text-muted)] uppercase">
          Trust score
        </span>
        <span
          className="text-lg leading-none font-bold"
          style={{ color: tier.color }}
        >
          {score}%
        </span>
      </div>
      <div
        className="relative mt-1.5 h-2 rounded-full"
        style={{
          background:
            "linear-gradient(90deg, var(--color-danger) 0%, var(--color-warning) 50%, var(--color-success) 100%)",
        }}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score}
        aria-label={`Trust score ${score} percent, ${tier.label}`}
      >
        <span
          className="absolute top-1/2 h-3.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_3px_rgba(22,34,51,0.3)]"
          style={{
            left: `${Math.min(98, Math.max(2, score))}%`,
            background: tier.color,
          }}
        />
      </div>
      <p className="mt-1 text-[10px] font-medium" style={{ color: tier.color }}>
        {tier.label} · {tier.description}
      </p>
    </div>
  );
}

/** Compact percentage shown to owners on a borrower's request. */
export function TrustChip({ score }: { score: number }) {
  const tier = trustTier(score);
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] bg-white px-1.5 py-0.5 text-[9px] font-semibold"
      style={{ color: tier.color }}
      title={`Borrower trust: ${tier.label}`}
    >
      <ShieldCheck size={10} aria-hidden="true" />
      {score}% trust
    </span>
  );
}
