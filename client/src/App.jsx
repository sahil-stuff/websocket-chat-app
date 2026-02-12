import { Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useEffect } from 'react'
import { LayoutProvider } from './contexts/LayoutContext'
import { CallProvider } from './contexts/CallContext'
import { ToastProvider } from './contexts/ToastContext'
import socketService from './services/socketService'

// Layouts
import MainLayout from './components/layouts/MainLayout'
import AuthLayout from './components/layouts/AuthLayout'

// Pages
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import ResetPassword from './pages/auth/ResetPassword'
import Home from './pages/Home'
import Chat from './pages/Chat'
import Stories from './pages/Stories'
import Vlogging from './pages/Vlogging'
import Profile from './pages/Profile'
import ProfileEdit from './pages/ProfileEdit'
import SocialProfile from './pages/SocialProfile'
import Settings from './pages/Settings'
import Communities from './pages/Communities'
import CommunityDetail from './pages/CommunityDetail'
import CommunityChannel from './pages/CommunityChannel'
import VideoCall from './pages/VideoCall'
import VoiceCall from './pages/VoiceCall'
import Friends from './pages/Friends'
import Location from './pages/Location'
import Groups from './pages/groups/Groups'
import GroupChat from './pages/groups/GroupChat'
import VoiceRoom from './pages/voice/VoiceRoom'
import PreJoin from './pages/voice/PreJoin'
import Channels from './pages/Channels'
import NotFound from './pages/NotFound'

// Protected Route Component
function ProtectedRoute({ children }) {
  const { isAuthenticated } = useSelector((state) => state.auth)
  
  if (!isAuthenticated) {
    return <Navigate to="/" replace />
  }
  
  return children
}

// Public Route Component (redirect to home if authenticated)
function PublicRoute({ children }) {
  const { isAuthenticated } = useSelector((state) => state.auth)
  
  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }
  
  return children
}

function App() {
  const { token, isAuthenticated } = useSelector((state) => state.auth);

  // Initialize socket connection globally when user is authenticated
  useEffect(() => {
    console.log('[App] Socket initialization useEffect');
    console.log('[App] isAuthenticated:', isAuthenticated);
    console.log('[App] token:', token ? 'exists' : 'missing');

    if (isAuthenticated && token) {
      console.log('[App] Connecting socket globally');
      socketService.connect(token);
    }

    // Cleanup on unmount or logout
    return () => {
      if (!isAuthenticated) {
        console.log('[App] User logged out, disconnecting socket');
        socketService.disconnect();
      }
    };
  }, [isAuthenticated, token]);

  return (
    <ToastProvider>
      <LayoutProvider>
        <CallProvider>
          <Routes>
        {/* Public Routes */}
        <Route path="/login" element={
          <PublicRoute>
            <AuthLayout>
              <Login />
            </AuthLayout>
          </PublicRoute>
        } />
      
      <Route path="/register" element={
        <PublicRoute>
          <AuthLayout>
            <Register />
          </AuthLayout>
        </PublicRoute>
      } />
      
      <Route path="/reset-password" element={
        <PublicRoute>
          <AuthLayout>
            <ResetPassword />
          </AuthLayout>
        </PublicRoute>
      } />

      {/* Public/Protected Routes */}
      <Route path="/" element={
        <Home />
      } />
      
      <Route path="/chat/:chatId?" element={
        <ProtectedRoute>
          <Chat />
        </ProtectedRoute>
      } />
      
      <Route path="/stories" element={
        <ProtectedRoute>
          <MainLayout>
            <Stories />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/vlogging" element={
        <ProtectedRoute>
          <MainLayout>
            <Vlogging />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/profile/edit" element={
        <ProtectedRoute>
          <MainLayout>
            <ProfileEdit />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/profile/:userId?" element={
        <ProtectedRoute>
          <MainLayout>
            <Profile />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/social-profile/:userId?" element={
        <ProtectedRoute>
          <MainLayout>
            <SocialProfile />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/settings" element={
        <ProtectedRoute>
          <MainLayout>
            <Settings />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/communities" element={
        <ProtectedRoute>
          <MainLayout>
            <Communities />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/communities/:communityId" element={
        <ProtectedRoute>
          <MainLayout>
            <CommunityDetail />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/communities/:communityId/channels/:channelId" element={
        <ProtectedRoute>
          <MainLayout>
            <CommunityChannel />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/channels" element={
        <ProtectedRoute>
          <Channels />
        </ProtectedRoute>
      } />
      
      <Route path="/friends" element={
        <ProtectedRoute>
          <MainLayout>
            <Friends />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/groups" element={
        <ProtectedRoute>
          <MainLayout>
            <Groups />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/groups/:groupId" element={
        <ProtectedRoute>
          <MainLayout>
            <GroupChat />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/location" element={
        <ProtectedRoute>
          <MainLayout>
            <Location />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/call/:callId?" element={
        <ProtectedRoute>
          <VoiceCall />
        </ProtectedRoute>
      } />
      
      <Route path="/video-call/:callId?" element={
        <ProtectedRoute>
          <VideoCall />
        </ProtectedRoute>
      } />
      
      <Route path="/voice/:channelId/join" element={
        <ProtectedRoute>
          <PreJoin />
        </ProtectedRoute>
      } />
      
      <Route path="/voice/:channelId" element={
        <ProtectedRoute>
          <VoiceRoom />
        </ProtectedRoute>
      } />

      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
      </CallProvider>
    </LayoutProvider>
    </ToastProvider>
  )
}

export default App
