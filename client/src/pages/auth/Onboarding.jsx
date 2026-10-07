import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import onboardingService from '../../services/onboardingService';

export default function Onboarding() {
  const [isCompleting, setIsCompleting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleComplete = async () => {
    try {
      setIsCompleting(true);
      setError('');
      
      const response = await onboardingService.completeOnboarding();
      if (response && response.success) {
        // Force navigate to home (OnboardingGuard handles the state refresh or redirect)
        // Since OnboardingGuard re-evaluates on location change or status re-fetch, we can just navigate or refresh
        window.location.href = '/';
      } else {
        setError('Failed to complete onboarding. Please try again.');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred. Please try again later.');
    } finally {
      setIsCompleting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background-light dark:bg-background-dark p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl dark:bg-slate-800 text-center border border-slate-200 dark:border-slate-700">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <span className="text-3xl">👋</span>
        </div>
        
        <h1 className="mb-2 text-3xl font-bold text-slate-900 dark:text-white">
          Welcome to ChatApp!
        </h1>
        
        <p className="mb-8 text-slate-600 dark:text-slate-300 leading-relaxed">
          We're excited to have you here. You can customize your profile anytime from the settings. Let's dive in!
        </p>

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
            {error}
          </div>
        )}

        <button
          onClick={handleComplete}
          disabled={isCompleting}
          className="w-full rounded-xl bg-primary px-4 py-3 text-lg font-semibold text-white shadow-lg shadow-primary/30 transition-all hover:-translate-y-0.5 hover:shadow-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 disabled:hover:translate-y-0"
        >
          {isCompleting ? 'Preparing your space...' : 'Start Chatting'}
        </button>
      </div>
    </div>
  );
}
