import { ArrowPathIcon } from '@heroicons/react/24/outline';

/**
 * MapHUD - Heads-up display matching mockup design exactly
 * Shows colored-dot stats bar with dividers, loading overlay, error, notifications
 * Design tokens from mockup:
 * - Background: rgba(30,30,50,0.85)
 * - Border: rgba(255,255,255,0.07)
 * - Border radius: 16px
 * - Backdrop filter: blur(20px)
 * - Font size: 12px
 * - Dot size: 6px circles
 * - Divider: 1px rgba(255,255,255,0.1)
 */
function MapHUD({
  loading = false,
  error = null,
  onRetry = null,
  totalMarkers = 0,
  markersByType = {},
  notificationCount = 0,
  notificationMessage = '',
  onDismissNotification = null,
  showNotifications = false
}) {
  // Build stats array with colors matching mockup
  const stats = [
    { count: markersByType.friends || 0, label: 'friends near', color: '#22c55e' },
    { count: markersByType.events || 0, label: 'events', color: '#f97316' },
    { count: markersByType.businesses || 0, label: 'open', color: '#3b82f6' },
  ].filter(s => s.count > 0);

  return (
    <>
      {/* Loading overlay */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center z-[2000] pointer-events-none">
          <div style={{
            background: 'rgba(30,30,50,0.85)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            borderRadius: '16px',
            padding: '24px 32px',
            textAlign: 'center',
          }}>
            <div style={{
              width: '32px', height: '32px', border: '3px solid #6366f1',
              borderTopColor: 'transparent', borderRadius: '50%',
              margin: '0 auto 8px',
              animation: 'spin 0.8s linear infinite',
            }} />
            <p style={{ color: '#fff', fontSize: '13px' }}>Loading map...</p>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{
          position: 'absolute', top: '70px', left: '50%', transform: 'translateX(-50%)',
          zIndex: 2000, maxWidth: '400px',
        }}>
          <div style={{
            background: 'rgba(239,68,68,0.92)', 
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            color: '#fff', padding: '10px 16px', borderRadius: '14px',
            display: 'flex', alignItems: 'center', gap: '10px',
            boxShadow: '0 4px 20px rgba(239,68,68,0.3)',
          }}>
            <span style={{ flex: 1, fontSize: '13px' }}>{error}</span>
            {onRetry && (
              <button onClick={onRetry} style={{
                background: '#fff', color: '#ef4444', border: 'none',
                borderRadius: '8px', padding: '4px 10px', cursor: 'pointer',
                fontWeight: 600, fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px',
              }}>
                <ArrowPathIcon style={{ width: 14, height: 14 }} /> Retry
              </button>
            )}
          </div>
        </div>
      )}

      {/* HUD Stats Bar — matches mockup exactly */}
      {!loading && stats.length > 0 && (
        <div style={{
          background: 'rgba(30,30,50,0.85)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderRadius: '12px',
          padding: '6px 10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          border: '1px solid rgba(255,255,255,0.15)',
          fontSize: '11px',
          color: '#fff',
          gap: '0',
          transition: 'all 0.2s ease',
          maxWidth: '400px',
          margin: '0 auto'
        }}>
          {stats.map((stat, i) => (
            <div key={stat.label} style={{ display: 'contents' }}>
              {i > 0 && (
                <div style={{
                  width: '1px', 
                  height: '16px',
                  background: 'rgba(255,255,255,0.1)',
                }} />
              )}
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '4px',
                padding: '0 6px',
              }}>
                <div style={{
                  width: '5px', 
                  height: '5px', 
                  borderRadius: '50%',
                  background: stat.color,
                  flexShrink: 0,
                }} />
                <span style={{ whiteSpace: 'nowrap', fontSize: '11px' }}>{stat.count} {stat.label}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Notification badge */}
      {notificationCount > 0 && notificationMessage && (
        <div style={{
          position: 'absolute', bottom: '20px', left: '50%', transform: 'translateX(-50%)',
          zIndex: 2000,
        }}>
          <div style={{
            background: 'rgba(99,102,241,0.92)', 
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            color: '#fff', padding: '10px 16px', borderRadius: '14px',
            display: 'flex', alignItems: 'center', gap: '10px',
            boxShadow: '0 4px 20px rgba(99,102,241,0.3)',
            fontSize: '13px',
          }}>
            <span><strong>{notificationCount} new</strong> — {notificationMessage}</span>
            {onDismissNotification && (
              <button onClick={onDismissNotification} style={{
                background: 'rgba(255,255,255,0.15)', border: 'none',
                borderRadius: '50%', width: '24px', height: '24px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', color: '#fff', fontSize: '12px',
              }}>✕</button>
            )}
          </div>
        </div>
      )}

      {/* Notification Panel */}
      {showNotifications && (
        <div style={{
          position: 'fixed',
          top: '80px',
          right: '16px',
          width: '320px',
          maxHeight: '500px',
          zIndex: 2000,
          background: 'rgba(30,30,50,0.95)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderRadius: '16px',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          overflow: 'hidden',
        }}>
          <div style={{
            padding: '16px',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <h3 style={{ color: '#fff', fontSize: '16px', fontWeight: 600, margin: 0 }}>
              Notifications
            </h3>
            {notificationCount > 0 && (
              <span style={{
                background: 'rgba(99,102,241,0.8)',
                color: '#fff',
                padding: '2px 8px',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: 600,
              }}>
                {notificationCount}
              </span>
            )}
          </div>
          <div style={{
            maxHeight: '400px',
            overflowY: 'auto',
            padding: '8px',
          }}>
            {notificationCount === 0 ? (
              <div style={{
                padding: '32px 16px',
                textAlign: 'center',
                color: 'rgba(255,255,255,0.5)',
                fontSize: '14px',
              }}>
                No new notifications
              </div>
            ) : (
              <div style={{ color: '#fff', fontSize: '14px', padding: '16px' }}>
                {notificationMessage}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default MapHUD;
