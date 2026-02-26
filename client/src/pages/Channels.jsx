import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Channels Page - Redirects to Meetings
 * This page now redirects to the new Meetings & Webinars platform
 */
export default function Channels() {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect to meetings discovery page
    navigate('/meetings/discover', { replace: true });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0d59f2]/20 via-purple-900/40 to-indigo-950/60 flex items-center justify-center">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-white/20 border-t-[#4913ec] mb-4"></div>
        <p className="text-white/70">Redirecting to Meetings...</p>
      </div>
    </div>
  );
}
