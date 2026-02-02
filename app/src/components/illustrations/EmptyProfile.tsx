export function EmptyProfile() {
  return (
    <svg
      width="96"
      height="96"
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Pink glow circle */}
      <circle cx="48" cy="40" r="30" fill="#fc9dce" opacity="0.15" />
      <circle cx="48" cy="40" r="22" fill="#fc9dce" opacity="0.1" />
      {/* Silhouette */}
      <path
        d="M64 70v-3c0-5-4-9-9-9H41c-5 0-9 4-9 9v3"
        stroke="#2f4f4f"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="48"
        cy="38"
        r="10"
        stroke="#2f4f4f"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#faf8f5"
      />
    </svg>
  )
}
