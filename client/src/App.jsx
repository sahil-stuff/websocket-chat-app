import { Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { LayoutProvider } from './contexts/LayoutContext'
import { CallProvider } from './contexts/CallContext'
import { ToastProvider } from './contexts/ToastContext'
import socketService from './services/socketService'
import { initializeVoiceChannelSocket } from './services/voiceChannelSocket'

// Leaflet CSS
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'
import './styles/map.css'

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
import JoinGroup from './pages/groups/JoinGroup'
import Channels from './pages/Channels'
import Meeting from './pages/meetings/Meeting'
import MeetingsLanding from './pages/meetings/MeetingsLanding'
import MeetingsDiscovery from './pages/meetings/MeetingsDiscovery'
import MeetingJoin from './pages/meetings/MeetingJoin'
import BreakoutRoomSession from './pages/meetings/BreakoutRoomSession'
import VoiceChannels from './pages/voice/VoiceChannels'
import VoiceRoom from './pages/voice/VoiceRoom'
import PreJoin from './pages/voice/PreJoin'
import VoiceChannelsBrowse from './pages/voice-channels/VoiceChannelsBrowse'
import VoiceChannelRoom from './pages/voice-channels/VoiceChannelRoom'
import DiscoveryFeed from './pages/discovery/DiscoveryFeed'
import Matches from './pages/discovery/Matches'
import DatingLanding from './pages/dating/DatingLanding'
import DatingProfileCreation from './pages/dating/DatingProfileCreation'
import DatingProfileSettings from './pages/dating/DatingProfileSettings'
import DatingProfile from './pages/dating/DatingProfile'
import DatingLikes from './pages/dating/DatingLikes'
import DatingProfileView from './pages/dating/DatingProfileView'
import BusinessDiscover from './pages/business/BusinessDiscover'
import BusinessDetail from './pages/business/BusinessDetail'
import BusinessDashboard from './pages/business/BusinessDashboard'
import EventsDiscover from './pages/events/EventsDiscover'
import EventDetail from './pages/events/EventDetail'
import CreateEvent from './pages/events/CreateEvent'
import RoutePlanner from './pages/maps/RoutePlanner'
import LocationBookmarks from './pages/maps/LocationBookmarks'
import GeofenceManager from './pages/maps/GeofenceManager'
import PrivacySettings from './pages/privacy/PrivacySettings'
import LocationHistory from './pages/privacy/LocationHistory'
import LocationAnalytics from './pages/analytics/LocationAnalytics'
import Map from './pages/Map'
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
      
      // Initialize voice channel WebSocket
      initializeVoiceChannelSocket(token);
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
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1e293b',
            color: '#fff',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '12px',
            backdropFilter: 'blur(10px)',
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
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
      
      <Route path="/invite/:code" element={
        <ProtectedRoute>
          <JoinGroup />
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
      
      {/* Meetings Routes (Professional Meetings & Webinars) */}
      <Route path="/meetings" element={
        <ProtectedRoute>
          <MeetingsLanding />
        </ProtectedRoute>
      } />
      
      <Route path="/meetings/discover" element={
        <ProtectedRoute>
          <MeetingsDiscovery />
        </ProtectedRoute>
      } />
      
      <Route path="/meetings/:channelId/join" element={
        <ProtectedRoute>
          <MeetingJoin />
        </ProtectedRoute>
      } />
      
      <Route path="/meetings/:meetingId/breakout/:roomId" element={
        <ProtectedRoute>
          <BreakoutRoomSession />
        </ProtectedRoute>
      } />
      
      <Route path="/meetings/:channelId" element={
        <ProtectedRoute>
          <Meeting />
        </ProtectedRoute>
      } />

      {/* Voice Channels Routes (New Redesigned System) */}
      <Route path="/voice-channels" element={
        <ProtectedRoute>
          <MainLayout>
            <VoiceChannelsBrowse />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/voice-channels/:id" element={
        <ProtectedRoute>
          <VoiceChannelRoom />
        </ProtectedRoute>
      } />
      
      <Route path="/voice-channels/bookmarks" element={
        <ProtectedRoute>
          <MainLayout>
            <VoiceChannelsBrowse />
          </MainLayout>
        </ProtectedRoute>
      } />

      {/* Voice Channels Routes (Legacy IMO-style Voice Rooms) */}
      <Route path="/voice" element={
        <ProtectedRoute>
          <MainLayout>
            <VoiceChannels />
          </MainLayout>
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

      {/* Dating Routes (Dating Profile & Discovery) */}
      <Route path="/dating" element={
        <ProtectedRoute>
          <DatingLanding />
        </ProtectedRoute>
      } />
      
      <Route path="/dating/discover" element={
        <ProtectedRoute>
          <DiscoveryFeed />
        </ProtectedRoute>
      } />
      
      <Route path="/dating/create" element={
        <ProtectedRoute>
          <DatingProfileCreation />
        </ProtectedRoute>
      } />
      
      <Route path="/dating/settings" element={
        <ProtectedRoute>
          <DatingProfileSettings />
        </ProtectedRoute>
      } />
      
      <Route path="/dating/profile" element={
        <ProtectedRoute>
          <DatingProfile />
        </ProtectedRoute>
      } />
      
      <Route path="/dating/profile/:profileId" element={
        <ProtectedRoute>
          <DatingProfileView />
        </ProtectedRoute>
      } />
      
      <Route path="/dating/likes" element={
        <ProtectedRoute>
          <DatingLikes />
        </ProtectedRoute>
      } />
      
      <Route path="/dating/matches" element={
        <ProtectedRoute>
          <Matches />
        </ProtectedRoute>
      } />

      {/* Discovery Routes (Social Discovery & Matching) - Legacy */}
      <Route path="/discovery" element={
        <ProtectedRoute>
          <DiscoveryFeed />
        </ProtectedRoute>
      } />
      
      <Route path="/discovery/matches" element={
        <ProtectedRoute>
          <Matches />
        </ProtectedRoute>
      } />

      {/* Business Routes (Business Listings & Services) */}
      <Route path="/business" element={
        <ProtectedRoute>
          <BusinessDiscover />
        </ProtectedRoute>
      } />
      
      <Route path="/business/:businessId" element={
        <ProtectedRoute>
          <BusinessDetail />
        </ProtectedRoute>
      } />
      
      <Route path="/business/dashboard" element={
        <ProtectedRoute>
          <BusinessDashboard />
        </ProtectedRoute>
      } />

      {/* Events Routes (Local Events & Activities) */}
      <Route path="/events" element={
        <ProtectedRoute>
          <EventsDiscover />
        </ProtectedRoute>
      } />
      
      <Route path="/events/:eventId" element={
        <ProtectedRoute>
          <EventDetail />
        </ProtectedRoute>
      } />
      
      <Route path="/events/create" element={
        <ProtectedRoute>
          <CreateEvent />
        </ProtectedRoute>
      } />

      {/* Maps Routes (Location Services) */}
      <Route path="/map" element={
        <ProtectedRoute>
          <Map />
        </ProtectedRoute>
      } />
      
      <Route path="/maps/route-planner" element={
        <ProtectedRoute>
          <RoutePlanner />
        </ProtectedRoute>
      } />
      
      <Route path="/maps/bookmarks" element={
        <ProtectedRoute>
          <LocationBookmarks />
        </ProtectedRoute>
      } />
      
      <Route path="/maps/geofences" element={
        <ProtectedRoute>
          <GeofenceManager />
        </ProtectedRoute>
      } />

      {/* Privacy Routes (Location Privacy) */}
      <Route path="/privacy/settings" element={
        <ProtectedRoute>
          <PrivacySettings />
        </ProtectedRoute>
      } />
      
      <Route path="/privacy/history" element={
        <ProtectedRoute>
          <LocationHistory />
        </ProtectedRoute>
      } />

      {/* Analytics Routes (Location Analytics) */}
      <Route path="/analytics/location" element={
        <ProtectedRoute>
          <LocationAnalytics />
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
