interface HeaderProps {
  title: string
  onBack?: () => void
  rightAction?: React.ReactNode
}

export function Header({ title, onBack, rightAction }: HeaderProps) {
  return (
    <header className="flex items-center h-14 px-5 bg-white border-b border-warm-100 shrink-0 lg:hidden">
      {/* Left: back button or spacer */}
      <div className="w-10 flex items-center justify-start">
        {onBack && (
          <button
            onClick={onBack}
            className="p-2 -ml-2 text-warm-600 active:text-warm-900 transition-colors"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        )}
      </div>

      {/* Center: title */}
      <h1 className="flex-1 text-center font-semibold text-warm-900 text-[17px] truncate">
        {title}
      </h1>

      {/* Right: action or spacer */}
      <div className="w-10 flex items-center justify-end">
        {rightAction}
      </div>
    </header>
  )
}
