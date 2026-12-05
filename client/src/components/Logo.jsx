export default function Logo({ size = 48 }) {
  return (
    <div className="logo-wrap" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="logo-svg">
        <circle cx="50" cy="50" r="38" fill="currentColor" opacity="0.12" />
        <ellipse
          cx="50"
          cy="50"
          rx="40"
          ry="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          transform="rotate(-25 50 50)"
          className="orbit"
        />
        <circle cx="50" cy="50" r="11" fill="currentColor" />
      </svg>
    </div>
  );
}