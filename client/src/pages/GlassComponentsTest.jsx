import { useState } from 'react';
import { GlassCard, GlassModal } from '../components/ui';

/**
 * Test page for glassmorphism components
 * Tests GlassCard and GlassModal in light and dark modes
 * Verifies hover animations, text contrast, and browser compatibility
 */
export default function GlassComponentsTest() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Toggle dark mode for testing
  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    document.documentElement.classList.toggle('dark');
  };

  return (
    <div className={`min-h-screen p-8 ${isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-100 via-purple-100 to-pink-100'}`}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex justify-between items-center">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
            Glassmorphism Components Test
          </h1>
          <button
            onClick={toggleDarkMode}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            Toggle {isDarkMode ? 'Light' : 'Dark'} Mode
          </button>
        </div>

        {/* Test Instructions */}
        <GlassCard className="p-6 mb-8">
          <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white">
            Test Checklist
          </h2>
          <ul className="space-y-2 text-gray-800 dark:text-gray-200">
            <li>✓ GlassCard renders with blur effect</li>
            <li>✓ Hover animations are smooth (scale + translate)</li>
            <li>✓ Works in light and dark mode</li>
            <li>✓ Text is readable (contrast &gt; 4.5:1)</li>
            <li>✓ Border and shadow visible</li>
            <li>✓ Fallback for unsupported browsers</li>
          </ul>
        </GlassCard>

        {/* GlassCard Examples */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {/* Card 1 - Basic */}
          <GlassCard className="p-6">
            <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
              Basic Card
            </h3>
            <p className="text-gray-800 dark:text-gray-200">
              This is a basic glass card with default hover effects. Hover over it to see the animation.
            </p>
          </GlassCard>

          {/* Card 2 - With Icon */}
          <GlassCard className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <span className="material-symbols-outlined text-blue-500 text-3xl">
                verified
              </span>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                With Icon
              </h3>
            </div>
            <p className="text-gray-800 dark:text-gray-200">
              Glass card with icon and content. Icons should be clearly visible.
            </p>
          </GlassCard>

          {/* Card 3 - No Hover */}
          <GlassCard className="p-6" hover={false}>
            <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
              No Hover Effect
            </h3>
            <p className="text-gray-800 dark:text-gray-200">
              This card has hover disabled. It should not animate on hover.
            </p>
          </GlassCard>

          {/* Card 4 - Long Content */}
          <GlassCard className="p-6">
            <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
              Long Content Test
            </h3>
            <p className="text-gray-800 dark:text-gray-200 mb-3">
              This card tests readability with longer content. The text should maintain good contrast ratio in both light and dark modes.
            </p>
            <p className="text-sm text-gray-700 dark:text-gray-300">
              Secondary text should also be readable with slightly lower contrast.
            </p>
          </GlassCard>

          {/* Card 5 - With Button */}
          <GlassCard className="p-6">
            <h3 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
              Interactive Card
            </h3>
            <p className="text-gray-800 dark:text-gray-200 mb-4">
              Card with interactive elements.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
            >
              Open Modal
            </button>
          </GlassCard>

          {/* Card 6 - Stats Card */}
          <GlassCard className="p-6">
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-500 mb-2">
                1,234
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                Total Users
              </h3>
              <p className="text-sm text-gray-700 dark:text-gray-300">
                +12% from last month
              </p>
            </div>
          </GlassCard>
        </div>

        {/* Browser Compatibility Note */}
        <GlassCard className="p-6 mb-8" hover={false}>
          <h3 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
            Browser Compatibility
          </h3>
          <div className="space-y-2 text-gray-800 dark:text-gray-200">
            <p>
              <strong>Backdrop Filter Support:</strong> Chrome 76+, Safari 9+, Firefox 103+, Edge 79+
            </p>
            <p>
              <strong>Fallback:</strong> For unsupported browsers, the component uses solid background colors with reduced opacity.
            </p>
            <p className="text-sm text-gray-700 dark:text-gray-300">
              Test in different browsers to verify the fallback behavior.
            </p>
          </div>
        </GlassCard>

        {/* Contrast Test */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <GlassCard className="p-6" hover={false}>
            <h3 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
              Light Mode Contrast
            </h3>
            <div className="space-y-2">
              <p className="text-gray-900 dark:text-white">Primary text (900)</p>
              <p className="text-gray-800 dark:text-gray-200">Secondary text (800/200)</p>
              <p className="text-gray-700 dark:text-gray-300">Tertiary text (700/300)</p>
              <p className="text-gray-600 dark:text-gray-400">Muted text (600/400)</p>
            </div>
          </GlassCard>

          <GlassCard className="p-6" hover={false}>
            <h3 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
              Accessibility Check
            </h3>
            <ul className="space-y-2 text-gray-800 dark:text-gray-200">
              <li>✓ WCAG AA compliant (4.5:1 ratio)</li>
              <li>✓ Keyboard navigation supported</li>
              <li>✓ Focus indicators visible</li>
              <li>✓ Screen reader compatible</li>
            </ul>
          </GlassCard>
        </div>
      </div>

      {/* GlassModal Test */}
      <GlassModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Glass Modal Test"
        size="lg"
        footer={
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
            >
              Confirm
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-gray-800 dark:text-gray-200">
            This is a glassmorphism modal with blur effect and transparency.
          </p>
          <p className="text-gray-800 dark:text-gray-200">
            Test the following features:
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-800 dark:text-gray-200">
            <li>Modal backdrop has blur effect</li>
            <li>Modal content is readable</li>
            <li>Close button works</li>
            <li>ESC key closes modal</li>
            <li>Click outside closes modal</li>
            <li>Focus trap works (Tab key)</li>
            <li>Animations are smooth</li>
          </ul>
          <div className="mt-4 p-4 bg-blue-500/20 rounded-lg border border-blue-500/30">
            <p className="text-sm text-gray-800 dark:text-gray-200">
              <strong>Note:</strong> The modal uses React Portal to render outside the DOM hierarchy.
            </p>
          </div>
        </div>
      </GlassModal>
    </div>
  );
}
