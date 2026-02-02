import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { DiscoverPage } from './pages/DiscoverPage'
import { PostPage } from './pages/PostPage'
import { PostPinPage } from './pages/PostPinPage'
import { PostEstablishmentPage } from './pages/PostEstablishmentPage'
import { MessagesPage } from './pages/MessagesPage'
import { ChatPage } from './pages/ChatPage'
import { ProfilePage } from './pages/ProfilePage'
import { useAuthStore } from './stores/auth'
import { ErrorBoundary } from './components/ErrorBoundary'

export default function App() {
  // Initialize auth on mount
  useEffect(() => {
    useAuthStore.getState().initialize()
  }, [])

  return (
    <AppShell>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Navigate to="/discover" replace />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/post" element={<PostPage />} />
          <Route path="/post/pin" element={<PostPinPage />} />
          <Route path="/post/establishment" element={<PostEstablishmentPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/messages/:id" element={<ChatPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </ErrorBoundary>
    </AppShell>
  )
}
