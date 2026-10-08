import { Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useEffect, lazy, Suspense } from 'react'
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

// Layouts (keep static — needed on first paint)
import MainLayout from './components/layouts/MainLayout'
import AuthLayout from './components/layouts/AuthLayout'
import OnboardingGuard from './components/auth/OnboardingGuard'

// Pages — lazy loaded
const Login = lazy(() => import('./pages/auth/Login'))
const Register = lazy(() => import('./pages/auth/Register'))
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'))
const Onboarding = lazy(() => import('./pages/auth/Onboarding'))
const Home = lazy(() => import('./pages/Home'))
const Chat = lazy(() => import('./pages/Chat'))
const Stories = lazy(() => import('./pages/Stories'))
const Vlogging = lazy(() => import('./pages/Vlogging'))
const Profile = lazy(() => import('./pages/Profile'))
const ProfileEdit = lazy(() => import('./pages/ProfileEdit'))
const ProfileHandleResolver = lazy(() => import('./pages/profile/ProfileHandleResolver'))
const SocialProfile = lazy(() => import('./pages/SocialProfile'))
const Settings = lazy(() => import('./pages/Settings'))
const Communities = lazy(() => import('./pages/Communities'))
const CommunityDetail = lazy(() => import('./pages/CommunityDetail'))
const CommunityChannel = lazy(() => import('./pages/CommunityChannel'))
const VideoCall = lazy(() => import('./pages/VideoCall'))
const VoiceCall = lazy(() => import('./pages/VoiceCall'))
const Friends = lazy(() => import('./pages/Friends'))
const Location = lazy(() => import('./pages/Location'))
const Groups = lazy(() => import('./pages/groups/Groups'))
const GroupChat = lazy(() => import('./pages/groups/GroupChat'))
const JoinGroup = lazy(() => import('./pages/groups/JoinGroup'))
const Channels = lazy(() => import('./pages/Channels'))
const Meeting = lazy(() => import('./pages/meetings/Meeting'))
const MeetingsLanding = lazy(() => import('./pages/meetings/MeetingsLanding'))
const MeetingsDiscovery = lazy(() => import('./pages/meetings/MeetingsDiscovery'))
const MeetingJoin = lazy(() => import('./pages/meetings/MeetingJoin'))
const BreakoutRoomSession = lazy(() => import('./pages/meetings/BreakoutRoomSession'))
const VoiceChannels = lazy(() => import('./pages/voice/VoiceChannels'))
const VoiceRoom = lazy(() => import('./pages/voice/VoiceRoom'))
const PreJoin = lazy(() => import('./pages/voice/PreJoin'))
const VoiceChannelsBrowse = lazy(() => import('./pages/voice-channels/VoiceChannelsBrowse'))
const VoiceChannelRoom = lazy(() => import('./pages/voice-channels/VoiceChannelRoom'))
const DiscoveryFeed = lazy(() => import('./pages/discovery/DiscoveryFeed'))
const Matches = lazy(() => import('./pages/discovery/Matches'))
const DatingLanding = lazy(() => import('./pages/dating/DatingLanding'))
const DatingProfileCreation = lazy(() => import('./pages/dating/DatingProfileCreation'))
const DatingProfileSettings = lazy(() => import('./pages/dating/DatingProfileSettings'))
const DatingProfile = lazy(() => import('./pages/dating/DatingProfile'))
const DatingLikes = lazy(() => import('./pages/dating/DatingLikes'))
const DatingProfileView = lazy(() => import('./pages/dating/DatingProfileView'))
const BusinessDiscover = lazy(() => import('./pages/business/BusinessDiscover'))
const BusinessDetail = lazy(() => import('./pages/business/BusinessDetail'))
const BusinessDashboard = lazy(() => import('./pages/business/BusinessDashboard'))
const EventsDiscover = lazy(() => import('./pages/events/EventsDiscover'))
const EventDetail = lazy(() => import('./pages/events/EventDetail'))
const CreateEvent = lazy(() => import('./pages/events/CreateEvent'))
const RoutePlanner = lazy(() => import('./pages/maps/RoutePlanner'))
const LocationBookmarks = lazy(() => import('./pages/maps/LocationBookmarks'))
const GeofenceManager = lazy(() => import('./pages/maps/GeofenceManager'))
const PrivacySettings = lazy(() => import('./pages/privacy/PrivacySettings'))
const LocationHistory = lazy(() => import('./pages/privacy/LocationHistory'))
const LocationAnalytics = lazy(() => import('./pages/analytics/LocationAnalytics'))
const LudoPage = lazy(() => import('./pages/ludo/LudoPage'))
const Map = lazy(() => import('./pages/Map'))
const NotFound = lazy(() => import('./pages/NotFound'))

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

  // Global event listeners for real-time notifications
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleLikeReceived = (event) => {
      const { profile, isSuperLike } = event.detail;
      const type = isSuperLike ? 'Super Liked' : 'Liked';
      import('react-hot-toast').then(({ default: toast }) => {
        toast.success(`${profile.displayName} ${type} you!`, { icon: isSuperLike ? '🌟' : '❤️' });
      });
    };

    const handleMatch = (event) => {
      const { profile } = event.detail;
      import('react-hot-toast').then(({ default: toast }) => {
        toast.success(`You matched with ${profile.displayName}!`, { icon: '🔥' });
      });
    };

    window.addEventListener('dating:like_received', handleLikeReceived);
    window.addEventListener('dating:super_like_received', handleLikeReceived);
    window.addEventListener('dating:match', handleMatch);

    return () => {
      window.removeEventListener('dating:like_received', handleLikeReceived);
      window.removeEventListener('dating:super_like_received', handleLikeReceived);
      window.removeEventListener('dating:match', handleMatch);
    };
  }, [isAuthenticated]);

  // Initialize socket connection globally when user is authenticated
  useEffect(() => {
    console.log('[App] Socket initialization useEffect');
    console.log('[App] isAuthenticated:', isAuthenticated);
    console.log('[App] token:', token ? 'exists' : 'missing');

    if (isAuthenticated && token) {
      console.log('[App] Connecting socket globally');
      socketService.connect(token);
      
      // Initialize voice channel WebSocket (uses the same socket from socketService)
      // Wait a bit for the main socket to connect first
      setTimeout(() => {
        initializeVoiceChannelSocket();
      }, 500);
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
          <Suspense fallback={<div style={{ width: '100%', height: '100vh', background: '#09080f' }} />}>
            <OnboardingGuard>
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
      <Route path="/onboarding" element={
        <ProtectedRoute>
          <Onboarding />
        </ProtectedRoute>
      } />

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

      <Route path="/@:handle" element={
        <ProtectedRoute>
          <MainLayout>
            <Profile />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/profile" element={
        <ProtectedRoute>
          <MainLayout>
            <Profile />
          </MainLayout>
        </ProtectedRoute>
      } />

      <Route path="/profile/:userId" element={
        <ProtectedRoute>
          <MainLayout>
            <ProfileHandleResolver />
          </MainLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/social-profile/:userId?" element={
        <ProtectedRoute>
          <MainLayout>
            <ProfileHandleResolver />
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
      
      <Route path="/ludo" element={
        <ProtectedRoute>
          <MainLayout>
            <LudoPage />
          </MainLayout>
        </ProtectedRoute>
      } />

      <Route path="/ludo/:gameId" element={
        <ProtectedRoute>
          <MainLayout>
            <LudoPage />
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
      
      <Route path="/business/dashboard" element={
        <ProtectedRoute>
          <BusinessDashboard />
        </ProtectedRoute>
      } />
      
      <Route path="/business/:businessId" element={
        <ProtectedRoute>
          <BusinessDetail />
        </ProtectedRoute>
      } />

      {/* Events Routes (Local Events & Activities) */}
      <Route path="/events" element={
        <ProtectedRoute>
          <EventsDiscover />
        </ProtectedRoute>
      } />
      
      <Route path="/events/create" element={
        <ProtectedRoute>
          <CreateEvent />
        </ProtectedRoute>
      } />
      
      <Route path="/events/:eventId" element={
        <ProtectedRoute>
          <EventDetail />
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
            </OnboardingGuard>
          </Suspense>
      </CallProvider>
    </LayoutProvider>
    </ToastProvider>
  )
}

export default App
