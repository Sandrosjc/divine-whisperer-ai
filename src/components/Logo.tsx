export function Logo({ size = 36 }: { size?: number }) {
  const gradId = "chq-gold-grad";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className="shrink-0 drop-shadow-[0_2px_8px_rgba(212,175,55,0.35)]">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF1B8" />
          <stop offset="35%" stopColor="#F5D061" />
          <stop offset="70%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#996515" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="21.5" fill="none" stroke={`url(#${gradId})`} strokeWidth="3.6" />
      <path d="M34 16A11.5 11.5 0 1 0 34 32" fill="none" stroke={`url(#${gradId})`} strokeWidth="4.8" strokeLinecap="round" />
      <path d="M24 7.5l2 4.5L31 14l-5 2L24 20.5l-2-4.5L17 14l5-2z" fill={`url(#${gradId})`} />
    </svg>
  );
}
