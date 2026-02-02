export function EmptyMessages() {
  return (
    <svg
      width="96"
      height="96"
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Back speech bubble */}
      <path
        d="M68 22H36c-4 0-7 3-7 7v24c0 4 3 7 7 7h4l6 8 6-8h16c4 0 7-3 7-7V29c0-4-3-7-7-7z"
        stroke="#2f4f4f"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#faf8f5"
      />
      {/* Front speech bubble */}
      <path
        d="M60 36H28c-4 0-7 3-7 7v24c0 4 3 7 7 7h4l6 8 6-8h16c4 0 7-3 7-7V43c0-4-3-7-7-7z"
        stroke="#2f4f4f"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#fff5f9"
      />
      {/* Heart */}
      <path
        d="M44 56c0 0-8-5.5-8-10a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 4.5-8 10-8 10z"
        fill="#fc9dce"
        stroke="#f07bb5"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
