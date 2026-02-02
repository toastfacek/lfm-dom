import { TabBar } from './TabBar'
import { DesktopTopBar } from './DesktopTopBar'
import { MessagesDrawer } from '../messages/DesktopMessagesView'
import { AuthSheet } from '../auth/AuthSheet'

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col h-full bg-warm-50">
      {/* Desktop top bar */}
      <div className="hidden lg:block">
        <DesktopTopBar />
      </div>

      <div className="flex-1 overflow-hidden relative">
        {children}
      </div>

      {/* Desktop messages drawer (overlays content) */}
      <div className="hidden lg:block">
        <MessagesDrawer />
      </div>

      {/* Mobile bottom tab bar */}
      <div className="lg:hidden">
        <TabBar />
      </div>

      {/* Auth modal/sheet (available everywhere) */}
      <AuthSheet />
    </div>
  )
}
