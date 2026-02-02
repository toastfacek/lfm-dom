export function EmptyDiscover() {
  return (
    <svg
      width="96"
      height="96"
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Pulse rings */}
      <circle cx="48" cy="40" r="32" stroke="#fc9dce" strokeWidth="1" opacity="0.3" />
      <circle cx="48" cy="40" r="24" stroke="#fc9dce" strokeWidth="1.5" opacity="0.5" />
      <circle cx="48" cy="40" r="16" stroke="#fc9dce" strokeWidth="2" opacity="0.7" />
      {/* Map pin */}
      <path
        d="M48 18c-7.7 0-14 6.3-14 14 0 10.5 14 22 14 22s14-11.5 14-22c0-7.7-6.3-14-14-14z"
        stroke="#2f4f4f"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#f8f9fa"
      />
      <circle cx="48" cy="32" r="5" fill="#fc9dce" />
    </svg>
  )
}
