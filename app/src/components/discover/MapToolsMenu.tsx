import { FilterDropdown } from './FilterDropdown'

interface MapToolsMenuProps {
  onLocateMe: () => void
}

export function MapToolsMenu({
  onLocateMe,
}: MapToolsMenuProps) {
  return (
    <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
      <FilterDropdown />
      <button
        type="button"
        onClick={onLocateMe}
        title="Locate me"
        aria-label="Locate me"
        className="w-10 h-10 rounded-xl bg-white border border-warm-200 shadow-warm flex items-center justify-center text-teal hover:bg-warm-50 transition-colors"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M4.5 10.5L19.5 4.5L13.5 19.5L11 13L4.5 10.5Z"
            fill="currentColor"
          />
        </svg>
      </button>
    </div>
  )
}
