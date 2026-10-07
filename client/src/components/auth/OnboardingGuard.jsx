import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import onboardingService from '../../services/onboardingService';
import { updateUser } from '../../store/slices/authSlice';

export default function OnboardingGuard({ children }) {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const [status, setStatus] = useState('LOADING');
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  useEffect(() => {
    // If not authenticated, we don't care about onboarding.
    if (!isAuthenticated) {
      setStatus('ALLOWED');
      return;
    }

    let isMounted = true;

    const checkStatus = async () => {
      try {
        setStatus('LOADING');
        const data = await onboardingService.getStatus();
        
        if (!isMounted) return;
        
        if (data && data.success && data.data) {
          // If explicitly onboarding = false
          if (data.data.isOnboarded === false) {
            setStatus('NEEDS_ONBOARDING');
          } else {
            setStatus('ALLOWED');
          }
        } else {
          // Fallback FAIL-OPEN on malformed response
          setStatus('ALLOWED');
        }
      } catch (error) {
        console.error('Failed to fetch onboarding status, failing open:', error);
        // FAIL-OPEN policy
        if (isMounted) setStatus('ALLOWED');
      }
    };

    checkStatus();

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    if (status === 'LOADING') return;
    
    const isOnOnboardingRoute = location.pathname === '/onboarding';

    if (status === 'NEEDS_ONBOARDING' && !isOnOnboardingRoute) {
      // isOnboarded=false + any protected route → Redirect to /onboarding
      navigate('/onboarding', { replace: true });
    } else if (status === 'ALLOWED' && isOnOnboardingRoute) {
      // isOnboarded=true + /onboarding → Redirect to /
      navigate('/', { replace: true });
    }
  }, [status, location.pathname, navigate]);

  if (status === 'LOADING') {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background-light dark:bg-background-dark">
        <div className="flex flex-col items-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          <p className="mt-4 text-slate-500 dark:text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  // isOnboarded=false + /onboarding → Render children (which will be /onboarding or the app)
  // Since this wraps all routes, Route matching takes over.
  return children;
}
