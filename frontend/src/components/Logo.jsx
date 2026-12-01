export default function Logo({ size = 32, withText = true }) {
  return (
    <span className="brand">
      <svg className="logo-mark" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
        <rect width="48" height="48" rx="12" fill="var(--surface-2)"/>
        <path
          d="M30 12v16a6 6 0 1 1-6-6"
          fill="none" stroke="var(--brand)" strokeWidth="5" strokeLinecap="round"
        />
        <circle cx="15" cy="15" r="3" fill="var(--brand)"/>
      </svg>
      {withText && <span>Josh <b>Clips</b></span>}
    </span>
  );
}