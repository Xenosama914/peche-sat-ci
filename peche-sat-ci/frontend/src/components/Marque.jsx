// Le logo : le soleil du matin au-dessus d'une vague.
export default function Marque({ taille = 32, inverse = false }) {
  return (
    <svg viewBox="0 0 36 36" width={taille} height={taille} aria-hidden="true" className="shrink-0">
      <rect
        x="0.5"
        y="0.5"
        width="35"
        height="35"
        rx="9"
        fill={inverse ? "oklch(1 0 0 / 0.12)" : "var(--card)"}
        stroke={inverse ? "oklch(1 0 0 / 0.3)" : "var(--border)"}
      />
      <circle cx="18" cy="14.5" r="4" fill="var(--soleil)" />
      <path
        d="M5 25c3.2-2.6 5.8-2.6 9 0s5.8 2.6 9 0 5.8-2.6 8-.4"
        fill="none"
        stroke={inverse ? "oklch(0.86 0.09 200)" : "var(--primary)"}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
