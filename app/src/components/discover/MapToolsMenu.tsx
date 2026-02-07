import { FilterDropdown } from './FilterDropdown'

interface MapToolsMenuProps {
  isRefreshing: boolean
  hasSelection: boolean
  onLocateMe: () => void
  onFitPins: () => void
  onRefresh: () => void
  onClearSelection: () => void
}

export function MapToolsMenu({
  isRefreshing,
  hasSelection,
  onLocateMe,
  onFitPins,
  onRefresh,
  onClearSelection,
}: MapToolsMenuProps) {
  return (
    <div className="absolute top-4 right-4 z-20">
      <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-warm-200 shadow-warm-lg p-2 min-w-[170px]">
        <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-warm-400">
          Map tools
        </p>

        <div className="flex items-center justify-between px-2 py-1.5 rounded-xl bg-warm-50 border border-warm-200 mb-1">
          <span className="text-sm font-medium text-warm-700">Filters</span>
          <FilterDropdown />
        </div>

        <button
          type="button"
          onClick={onLocateMe}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-sm text-warm-700 hover:bg-warm-100 transition-colors"
        >
          <span>Locate me</span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="3" />
            <circle cx="12" cy="12" r="9" />
            <line x1="12" y1="2" x2="12" y2="5" />
            <line x1="12" y1="19" x2="12" y2="22" />
            <line x1="2" y1="12" x2="5" y2="12" />
            <line x1="19" y1="12" x2="22" y2="12" />
          </svg>
        </button>

        <button
          type="button"
          onClick={onFitPins}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-sm text-warm-700 hover:bg-warm-100 transition-colors"
        >
          <span>Fit pins</span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="15 3 21 3 21 9" />
            <polyline points="9 21 3 21 3 15" />
            <line x1="21" y1="3" x2="14" y2="10" />
            <line x1="3" y1="21" x2="10" y2="14" />
          </svg>
        </button>

        <button
          type="button"
          onClick={onRefresh}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-sm text-warm-700 hover:bg-warm-100 transition-colors"
        >
          <span>{isRefreshing ? 'Refreshing…' : 'Refresh posts'}</span>
          {isRefreshing ? (
            <svg
              className="animate-spin"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray="31.42 31.42"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.13-3.36L23 10" />
              <path d="M20.49 15a9 9 0 0 1-14.13 3.36L1 14" />
            </svg>
          )}
        </button>

        <button
          type="button"
          onClick={onClearSelection}
          disabled={!hasSelection}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-warm-700 hover:bg-warm-100"
        >
          <span>Clear card</span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    </div>
  )
}
