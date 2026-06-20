interface Props {
  size?: number;
  showWordmark?: boolean;
}

/** Inline SVG mark — matches public/favicon.svg */
export default function Logo({ size = 32, showWordmark = true }: Props) {
  return (
    <div className="logo" aria-label="Mandate">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
      >
        <rect width="32" height="32" rx="8" fill="#121214" stroke="#2a2a32" strokeWidth="1" />
        <path
          d="M8 22V10h3.2l4.8 7.2V10H19v12h-3.1l-4.9-7.4V22H8z"
          fill="#4ade80"
        />
        <circle cx="24" cy="8" r="2.5" fill="#4ade80" opacity="0.85" />
      </svg>
      {showWordmark && <span className="logo-wordmark">Mandate</span>}
    </div>
  );
}
