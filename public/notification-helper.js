// notification-helper.js - Global notification system for messages and calls
(function() {
    'use strict';
    
    // Notification configuration
    const config = {
        sound: true,
        desktop: true,
        toast: true
    };
    
    // Sound cache
    let notificationAudio = null;
    let callAudio = null;
    
    // Initialize notification audio
    function initAudio() {
        if (!notificationAudio) {
            notificationAudio = new Audio('https://actions.google.com/sounds/v1/alarms/beep_short.ogg');
            notificationAudio.preload = 'auto';
        }
        if (!callAudio) {
            callAudio = new Audio('/ringtone.mp3');
            callAudio.loop = true;
        }
    }
    
    // Play notification sound
    function playSound(type = 'message') {
        if (!config.sound) return;
        
        try {
            initAudio();
            if (type === 'message' && notificationAudio) {
                notificationAudio.currentTime = 0;
                notificationAudio.play().catch(e => console.log('Audio play failed:', e));
            } else if (type === 'call' && callAudio) {
                callAudio.currentTime = 0;
                callAudio.play().catch(e => console.log('Audio play failed:', e));
            }
        } catch (e) {
            console.error('Error playing sound:', e);
        }
    }
    
    // Stop call sound
    function stopCallSound() {
        if (callAudio) {
            callAudio.pause();
            callAudio.currentTime = 0;
        }
    }
    
    // Show desktop notification
    function showDesktopNotification(title, body, icon = '/favicon.ico') {
        if (!config.desktop) return;
        
        if ('Notification' in window && Notification.permission === 'granted') {
            try {
                const notification = new Notification(title, {
                    body: body,
                    icon: icon,
                    badge: icon,
                    tag: 'chat-notification',
                    requireInteraction: false,
                    silent: true // We handle sound separately
                });
                
                // Auto-close after 5 seconds
                setTimeout(() => notification.close(), 5000);
                
                // Focus window when clicked
                notification.onclick = () => {
                    window.focus();
                    notification.close();
                };
                
                return notification;
            } catch (e) {
                console.error('Error showing desktop notification:', e);
            }
        }
    }
    
    // Show toast notification
    function showToast(message, type = 'info', duration = 3000) {
        if (!config.toast) return;
        
        const toast = document.createElement('div');
        toast.className = `notification-toast notification-${type}`;
        toast.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: ${type === 'success' ? '#22c55e' : type === 'error' ? '#ef4444' : type === 'warning' ? '#f59e0b' : '#3b82f6'};
            color: white;
            padding: 16px 24px;
            border-radius: 12px;
            box-shadow: 0 4px 24px rgba(0, 0, 0, 0.2);
            z-index: 999998;
            font-size: 15px;
            font-weight: 500;
            max-width: 400px;
            animation: slideInRight 0.3s ease-out;
            display: flex;
            align-items: center;
            gap: 12px;
        `;
        
        const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : 'ℹ️';
        toast.innerHTML = `<span style="font-size: 20px;">${icon}</span><span>${message}</span>`;
        
        // Add styles if not already present
        if (!document.getElementById('notification-toast-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-toast-styles';
            style.textContent = `
                @keyframes slideInRight {
                    from {
                        transform: translateX(400px);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                @keyframes slideOutRight {
                    from {
                        transform: translateX(0);
                        opacity: 1;
                    }
                    to {
                        transform: translateX(400px);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }
    
    // Request notification permission
    function requestPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    console.log('✅ Notification permission granted');
                    showToast('Notifications enabled!', 'success');
                } else {
                    console.log('⚠️ Notification permission denied');
                }
            });
        }
    }
    
    // Main notification function
    function notify(options) {
        const {
            title = 'Notification',
            message = '',
            type = 'info', // 'message', 'call', 'info', 'success', 'error', 'warning'
            sender = '',
            sound = true,
            desktop = true,
            toast = true
        } = options;
        
        // Play sound
        if (sound) {
            if (type === 'call') {
                playSound('call');
            } else if (type === 'message') {
                playSound('message');
            }
        }
        
        // Show desktop notification
        if (desktop) {
            const body = sender ? `${sender}: ${message}` : message;
            showDesktopNotification(title, body);
        }
        
        // Show toast
        if (toast) {
            const displayMessage = sender ? `${sender}: ${message}` : message;
            showToast(displayMessage, type === 'call' || type === 'message' ? 'info' : type);
        }
    }
    
    // Export to window
    window.NotificationHelper = {
        notify,
        playSound,
        stopCallSound,
        showToast,
        showDesktopNotification,
        requestPermission,
        config
    };

    // NOTE: Automatic permission requests have been removed.
    // Browsers and Google Search Console can mark sites that prompt for
    // permissions immediately on page load as suspicious or deceptive.
    // Request permission only in response to an explicit user action:
    // e.g. a settings toggle or an "Enable notifications" button that
    // calls `NotificationHelper.requestPermission()`.
    
    // Enable audio on first user interaction (required by browsers)
    let audioEnabled = false;
    function enableAudio() {
        if (!audioEnabled) {
            initAudio();
            // Try to play and immediately pause to unlock audio
            if (notificationAudio) {
                notificationAudio.play().then(() => {
                    notificationAudio.pause();
                    notificationAudio.currentTime = 0;
                }).catch(() => {});
            }
            audioEnabled = true;
            console.log('🔊 Audio enabled for notifications');
        }
    }
    
    // Listen for any user interaction to enable audio
    ['click', 'touchstart', 'keydown'].forEach(event => {
        document.addEventListener(event, enableAudio, { once: true });
    });
    
    console.log('✅ Notification Helper initialized');
})();
