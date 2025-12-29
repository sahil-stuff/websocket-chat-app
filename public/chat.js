// --- Global State (declared first) ---
let replyTo = null;
let activeChatId = localStorage.getItem('activeChatId');
let chatHandle = localStorage.getItem('chatHandle');
let chatRecipientHandle = localStorage.getItem('chatRecipientHandle');
let chatRecipient = chatRecipientHandle || '';
let chatRecipientAvatar = '';
// Pending decline timers keyed by roomId to debounce decline notifications
const pendingDeclineTimers = new Map();
// Shared pending media streams cache (used by both caller and recipient flows)
const pendingCallStreams = (() => {
    try {
        window._pendingCallStreams = window._pendingCallStreams || {};
        return window._pendingCallStreams;
    } catch (e) {
        console.warn('Unable to access global pending call streams store', e);
        return {};
    }
})();
const pendingCallStreamCleanup = (() => {
    try {
        window._pendingCallStreamCleanup = window._pendingCallStreamCleanup || {};
        return window._pendingCallStreamCleanup;
    } catch (e) {
        console.warn('Unable to access global pending call stream cleanup store', e);
        return {};
    }
})();
function cachePendingStream(roomId, stream) {
    if (!roomId || !stream) return;
    try {
        pendingCallStreams[roomId] = stream;
        if (pendingCallStreamCleanup[roomId]) {
            clearTimeout(pendingCallStreamCleanup[roomId]);
        }
        pendingCallStreamCleanup[roomId] = setTimeout(() => {
            try {
                if (pendingCallStreams[roomId]) {
                    pendingCallStreams[roomId].getTracks().forEach(track => track.stop());
                }
            } catch (e) {
                console.warn('Error stopping stale pending stream', e);
            }
            delete pendingCallStreams[roomId];
            delete pendingCallStreamCleanup[roomId];
        }, 30000);
    } catch (e) {
        console.warn('Failed to cache pending stream', e);
    }
}

// Debug logging for initial state
console.log('[CHAT.JS INIT] Global state initialized:', {
    activeChatId,
    chatHandle,
    chatRecipientHandle,
    chatRecipient
});

// Helper function for authenticated fetch
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (token) {
        options.headers = options.headers || {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, options);
}

// Escape text to prevent HTML injection in message content
function escapeHtml(unsafe) {
    if (unsafe === null || unsafe === undefined) return '';
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/`/g, '&#96;');
}

// Escape value for use inside HTML attribute double-quotes
function escapeAttr(unsafe) {
    if (unsafe === null || unsafe === undefined) return '';
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// --- Chat App Main Logic ---

// Dynamic URL configuration - automatically set by start-app.js
// If config.js exists, it will be loaded via HTML script tag
// Otherwise, falls back to local development URL
const socketServer = (typeof TUNNEL_URL !== 'undefined' && TUNNEL_URL) 
    ? TUNNEL_URL 
    : `${window.location.protocol}//${window.location.hostname}:4000`;

// Wait for socket.io to load
let socket = window.socket || window.chatSocket; // Try to reuse existing socket first

if (!socket) {
    if (typeof io !== 'undefined') {
        console.log('🔌 Connecting to socket server:', socketServer);
        const token = localStorage.getItem('token');
        socket = io(socketServer, { 
            transports: ["websocket", "polling"],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
            auth: {
                token: token
            }
        });
        window.chatSocket = socket;
        window.socket = socket; // CRITICAL: Make globally accessible immediately
        
        console.log('✅ Socket created and stored globally:', socket.id);
        
        // CRITICAL: Register user as online when socket connects
        socket.on('connect', () => {
            console.log('✅ Chat: Socket connected!', socket.id);
            if (chatHandle) {
                console.log('📡 CRITICAL: Registering user as ONLINE:', chatHandle);
                socket.emit('online', chatHandle);
                console.log('✅ Emitted "online" event - You should now be ONLINE and can receive calls');
                
                // Verify registration after 500ms
                setTimeout(() => {
                    authFetch('/api/debug/online-users')
                        .then(r => r.json())
                        .then(data => {
                            if (data.onlineUsers && data.onlineUsers[chatHandle]) {
                                console.log('✅✅✅ CONFIRMED: You are registered as ONLINE! Socket ID:', data.onlineUsers[chatHandle]);
                            } else {
                                console.error('❌❌❌ ERROR: You are NOT registered as online! Available users:', Object.keys(data.onlineUsers || {}));
                            }
                        });
                }, 500);
                
                // Join chat room if on chat page
                const activeChatId = localStorage.getItem('activeChatId');
                if (activeChatId) {
                    console.log('📡 Auto-joining chat room on connect:', activeChatId);
                    socket.emit('joinChat', activeChatId);
                }
            } else {
                console.error('❌ Cannot register as online - chatHandle is null!');
            }
        });
        
        socket.on('connect_error', (error) => {
            console.error('❌ Socket connection error:', error);
        });
        
        socket.on('reconnect', () => {
            console.log('🔄 Chat: Socket reconnected');
            if (chatHandle) {
                console.log('📡 Re-registering user:', chatHandle);
                socket.emit('online', chatHandle);
                
                // Re-join chat room on reconnect
                const activeChatId = localStorage.getItem('activeChatId');
                if (activeChatId) {
                    console.log('📡 Re-joining chat room on reconnect:', activeChatId);
                    socket.emit('joinChat', activeChatId);
                }
            }
        });
    } else {
        console.error('❌ Socket.io failed to load');
        window.socket = null;
    }
} else {
    console.log('♻️ Reusing existing socket connection', socket.id);
    // CRITICAL: Ensure window.socket is set even when reusing
    window.socket = socket;
    window.chatSocket = socket;
    
    // IMPORTANT: Re-register as online when reusing socket
    if (chatHandle && socket.connected) {
        console.log('📡 Re-registering as ONLINE with existing socket:', chatHandle);
        socket.emit('online', chatHandle);
    }
    
    // Still need to join chat room if not already joined
    const activeChatId = localStorage.getItem('activeChatId');
    if (activeChatId && socket.connected) {
        console.log('📡 Joining chat room with existing socket:', activeChatId);
        socket.emit('joinChat', activeChatId);
    }
}

// DOM elements - will be initialized after DOM loads
let message, btn, output, feedback, form, replyPreview;

// Initialize file attachment handler
let fileHandler;

    // Function to load recipient profile and update header
    async function checkBlockingStatus() {
        try {
            console.log('[DEBUG] Checking blocking status:', { chatHandle, chatRecipientHandle });
            
            if (!chatHandle || !chatRecipientHandle) {
                console.error('[DEBUG] Missing handles:', { chatHandle, chatRecipientHandle });
                return false;
            }
            
            // Check blocking status with new API
            const res = await authFetch(`/api/blocking-status?currentUser=${chatHandle}&otherUser=${chatRecipientHandle}`);
            const data = await res.json();
            
            console.log('[DEBUG] Blocking status response:', data);
            
            if (!data.success) {
                console.error('Failed to check blocking status');
                return false;
            }
            
            if (data.blockedByMe) {
                // Current user has blocked the recipient
                console.log('[DEBUG] I blocked this user, showing unblock banner');
                showUnblockBanner();
                hideBlockedMessageBanner();
                hideMessageInput();
                return true;
            } else if (data.blockedByOther) {
                // Recipient has blocked current user
                console.log('[DEBUG] I am blocked by this user, showing blocked message');
                hideUnblockBanner();
                showBlockedMessageBanner(data.otherUserHandle, data.blockedByOtherAt);
                hideMessageInput();
                return true;
            } else {
                // No blocking
                console.log('[DEBUG] No blocking detected');
                hideUnblockBanner();
                hideBlockedMessageBanner();
                showMessageInput();
                enableMessaging();
            }
        } catch (err) {
            console.error('Failed to check blocking status:', err);
        }
        return false;
    }
    
    function showUnblockBanner() {
        const banner = document.getElementById('unblockBanner');
        console.log('[DEBUG] showUnblockBanner called, banner element:', banner);
        if (!banner) {
            console.log('[DEBUG] Banner element not found');
            return;
        }
        banner.style.display = 'flex';
    }
    
    function hideUnblockBanner() {
        const banner = document.getElementById('unblockBanner');
        if (banner) {
            banner.style.display = 'none';
        }
    }
    
    function showBlockedMessageBanner(blockedByUsername, blockedAt) {
        const banner = document.getElementById('blockedMessageBanner');
        const usernameEl = document.getElementById('blockedByUsername');
        const timeEl = document.getElementById('blockedTime');
        const onlineStatusEl = document.getElementById('onlineStatus');
        const feedback = document.getElementById('feedback');
        
        // Hide activity status when blocked
        if (onlineStatusEl) {
            onlineStatusEl.style.display = 'none';
        }
        if (feedback) {
            // Don't hide the element, just clear its content
            feedback.innerHTML = '';
        }
        
        if (banner && usernameEl && timeEl) {
            usernameEl.textContent = `@${blockedByUsername} has restricted you from sending messages`;
            
            if (blockedAt) {
                const blockedDate = new Date(blockedAt);
                const now = new Date();
                const diffMs = now - blockedDate;
                const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
                const diffMinutes = Math.floor(diffMs / (1000 * 60));
                
                let timeAgo = '';
                if (diffDays > 0) {
                    timeAgo = `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
                } else if (diffHours > 0) {
                    timeAgo = `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
                } else if (diffMinutes > 0) {
                    timeAgo = `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
                } else {
                    timeAgo = 'Just now';
                }
                
                const formattedDate = blockedDate.toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                });
                
                timeEl.textContent = `Blocked since: ${timeAgo} (${formattedDate})`;
            } else {
                timeEl.textContent = 'Blocked since: Unknown';
            }
            
            banner.style.display = 'block';
        }
    }
    
    function hideBlockedMessageBanner() {
        const banner = document.getElementById('blockedMessageBanner');
        const onlineStatusEl = document.getElementById('onlineStatus');
        const feedback = document.getElementById('feedback');
        
        if (banner) {
            banner.style.display = 'none';
        }
        
        // Show activity status when unblocked
        if (onlineStatusEl) {
            onlineStatusEl.style.display = 'flex';
        }
        if (feedback) {
            // Element is always visible, just ensure it's empty
            feedback.innerHTML = '';
        }
    }
    
    function hideMessageInput() {
        const messageInput = document.getElementById('message');
        const sendBtn = document.getElementById('send');
        const recordingIndicator = document.getElementById('recordingIndicator');
        const attachBtn = document.getElementById('attachBtn');
        const voiceBtn = document.getElementById('voiceBtn');
        const voiceCallBtn = document.getElementById('voiceCallBtn');
        const videoCallBtn = document.getElementById('videoCallBtn');
        console.log('[DEBUG] hideMessageInput called');
        
        // Hide message input, send button, and all action buttons
        if (messageInput) {
            messageInput.style.display = 'none';
            console.log('[DEBUG] Message input hidden');
        }
        if (sendBtn) {
            sendBtn.style.display = 'none';
            console.log('[DEBUG] Send button hidden');
        }
        if (recordingIndicator) {
            recordingIndicator.style.display = 'none';
        }
        // Hide action buttons when blocked
        if (attachBtn) {
            attachBtn.style.display = 'none';
            console.log('[DEBUG] Attach button hidden');
        }
        if (voiceBtn) {
            voiceBtn.style.display = 'none';
            console.log('[DEBUG] Voice button hidden');
        }
        if (voiceCallBtn) {
            voiceCallBtn.style.display = 'none';
            console.log('[DEBUG] Voice call button hidden');
        }
        if (videoCallBtn) {
            videoCallBtn.style.display = 'none';
            console.log('[DEBUG] Video call button hidden');
        }
    }
    
    function showMessageInput() {
        const messageInput = document.getElementById('message');
        const sendBtn = document.getElementById('send');
        const attachBtn = document.getElementById('attachBtn');
        const voiceBtn = document.getElementById('voiceBtn');
        const voiceCallBtn = document.getElementById('voiceCallBtn');
        const videoCallBtn = document.getElementById('videoCallBtn');
        console.log('[DEBUG] showMessageInput called');
        
        // Show message input, send button, and action buttons
        if (messageInput) {
            messageInput.style.display = 'block';
            console.log('[DEBUG] Message input shown');
        }
        if (sendBtn) {
            sendBtn.style.display = 'flex';
            console.log('[DEBUG] Send button shown');
        }
        // Show action buttons when unblocked
        if (attachBtn) {
            attachBtn.style.display = 'flex';
            console.log('[DEBUG] Attach button shown');
        }
        if (voiceBtn) {
            voiceBtn.style.display = 'flex';
            console.log('[DEBUG] Voice button shown');
        }
        if (voiceCallBtn) {
            voiceCallBtn.style.display = 'flex';
            console.log('[DEBUG] Voice call button shown');
        }
        if (videoCallBtn) {
            videoCallBtn.style.display = 'flex';
            console.log('[DEBUG] Video call button shown');
        }
    }
    
    function disableMessaging(reason) {
        const messageInput = document.getElementById('message');
        const sendBtn = document.getElementById('send');
        const form = document.getElementById('chatForm');
        
        if (messageInput) {
            messageInput.disabled = true;
            messageInput.placeholder = reason;
        }
        if (sendBtn) {
            sendBtn.disabled = true;
        }
        if (form) {
            form.style.opacity = '0.6';
        }
    }
    
    function enableMessaging() {
        const messageInput = document.getElementById('message');
        const sendBtn = document.getElementById('send');
        const form = document.getElementById('chatForm');
        
        if (messageInput) {
            messageInput.disabled = false;
            messageInput.placeholder = 'Type a message...';
        }
        if (sendBtn) {
            sendBtn.disabled = false;
        }
        if (form) {
            form.style.opacity = '1';
        }
    }
    
    // Unblock user from banner
    window.unblockUserFromBanner = async function() {
        if (!chatRecipientHandle || !chatHandle) {
            showToast('Error: Unable to unblock user', true);
            return;
        }
        
        try {
            const res = await authFetch('/api/unrestrict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    handle: chatRecipientHandle, 
                    currentUser: chatHandle 
                })
            });
            const data = await res.json();
            
            if (data.success) {
                showToast('User unblocked successfully!');
                hideUnblockBanner();
                showMessageInput();
                enableMessaging();
                // Recheck blocking status to ensure UI is correct
                await checkBlockingStatus();
            } else {
                showToast(data.error || 'Failed to unblock user', true);
            }
        } catch (err) {
            console.error('Error unblocking user:', err);
            showToast('Error unblocking user', true);
        }
    };

    async function loadRecipientProfile() {
        if (!chatRecipientHandle) return;
        
        try {
            const res = await authFetch(`/api/profile/${chatRecipientHandle}`);
            const data = await res.json();
            
            if (data.success && data.user) {
                const user = data.user;
                chatRecipient = user.handle;
                chatRecipientAvatar = user.photo || '';
                
                // Build photo URL
                let photoUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.handle)}`;
                if (user.photo) {
                    const photoPath = user.photo;
                    if (photoPath.startsWith('avatars/') || photoPath.startsWith('uploads/')) {
                        photoUrl = `/${photoPath}`;
                    } else {
                        photoUrl = `/uploads/${photoPath}`;
                    }
                }
                
                // Update header elements
                const avatarEl = document.getElementById('chatRecipientAvatar');
                const nameEl = document.getElementById('chatRecipientName');
                const statusEl = document.getElementById('chatRecipientStatus');
                const indicatorEl = document.getElementById('chatRecipientOnlineIndicator');
                
                if (avatarEl) {
                    avatarEl.style.backgroundImage = `url('${photoUrl}')`;
                }
                
                if (nameEl) {
                    nameEl.textContent = user.name || user.handle;
                }
                
                // Check online status using existing helper
                try {
                    let isOnline = false;
                    
                    // Use window.isUserOnline if available (from online-status.js)
                    if (window.isUserOnline) {
                        isOnline = window.isUserOnline(user.handle);
                    } else {
                        // Fallback: check online-users API
                        const onlineRes = await authFetch('/api/online-users');
                        const onlineData = await onlineRes.json();
                        isOnline = onlineData.users && onlineData.users.includes(user.handle);
                    }
                    
                    if (statusEl) {
                        statusEl.textContent = isOnline ? 'Online' : 'Offline';
                        statusEl.className = isOnline ? 'text-green-400 text-sm font-normal leading-normal' : 'text-[#90a4cb] text-sm font-normal leading-normal';
                    }
                    
                    if (indicatorEl) {
                        if (isOnline) {
                            indicatorEl.className = 'absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-green-500 border-2 border-background-dark';
                        } else {
                            indicatorEl.className = 'absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-gray-500 border-2 border-background-dark hidden';
                        }
                    }
                } catch (err) {
                    console.error('Failed to check online status:', err);
                    if (statusEl) {
                        statusEl.textContent = 'Offline';
                        statusEl.className = 'text-[#90a4cb] text-sm font-normal leading-normal';
                    }
                }
                
                // Check if blocked
                await checkBlockingStatus();
            }
        } catch (err) {
            console.error('Failed to load recipient profile:', err);
        }
    }

// Prevent multiple initializations
if (!window.chatInitialized) {
    window.chatInitialized = true;
    
    document.addEventListener('DOMContentLoaded', function() {
        // Initialize DOM elements
        message = document.getElementById('message');
        btn = document.getElementById('send');
        output = document.getElementById('output');
        feedback = document.getElementById('feedback');
        form = document.getElementById('chatForm');
        
        // Verify feedback element is accessible
        if (feedback) {
            console.log('✅ Feedback element found and ready:', feedback);
        } else {
            console.error('❌ CRITICAL: Feedback element not found on page load!');
        }
        
        // Initialize file attachment handler
        if (typeof FileAttachmentHandler !== 'undefined') {
            fileHandler = new FileAttachmentHandler({
                attachBtnId: 'attachBtn',
                fileInputId: 'fileInput',
                previewAreaId: 'filePreviewArea',
                previewContainerId: 'filePreviewContainer',
                clearBtnId: 'clearFiles'
            });
        }
        
        // Create reply preview element
        replyPreview = document.createElement('div');
        replyPreview.id = 'replyPreview';
        replyPreview.style.display = 'none';
        replyPreview.style.background = '#eaf6fb';
        replyPreview.style.padding = '6px 12px';
        replyPreview.style.margin = '0 8px 6px 8px';
        replyPreview.style.borderLeft = '3px solid #2193b0';
        replyPreview.style.borderRadius = '6px';
        replyPreview.style.fontSize = '0.97rem';
        replyPreview.style.color = '#1976d2';
        if (form && form.parentNode) form.parentNode.insertBefore(replyPreview, form);
        
        // Require login
        if (!chatHandle) {
            console.error('No chatHandle found, redirecting to login');
            window.location.href = 'login.html';
            return;
        }
        
        // Load current user info in sidebar
        async function loadSidebarUserInfo() {
            try {
                const response = await authFetch(`/api/profile/${chatHandle}`);
                const data = await response.json();
                
                if (data.success && data.user) {
                    const user = data.user;
                    const sidebarNameEl = document.getElementById('sidebarUserName');
                    const sidebarAvatarEl = document.getElementById('sidebarUserAvatar');
                    
                    if (sidebarNameEl) {
                        sidebarNameEl.textContent = user.name || user.handle;
                    }
                    
                    if (sidebarAvatarEl) {
                        let photoUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.handle)}`;
                        if (user.photo) {
                            const photoPath = user.photo;
                            if (photoPath.startsWith('avatars/') || photoPath.startsWith('uploads/')) {
                                photoUrl = `/${photoPath}`;
                            } else {
                                photoUrl = `/uploads/${photoPath}`;
                            }
                        }
                        sidebarAvatarEl.style.backgroundImage = `url('${photoUrl}')`;
                    }
                }
            } catch (error) {
                console.error('Failed to load sidebar user info:', error);
                const sidebarNameEl = document.getElementById('sidebarUserName');
                if (sidebarNameEl) {
                    sidebarNameEl.textContent = chatHandle;
                }
            }
        }
        
        loadSidebarUserInfo();
        
        // Check if we have required chat parameters
        if (!activeChatId || !chatRecipientHandle) {
            console.error('Missing chat parameters:', { activeChatId, chatRecipientHandle });
            console.log('Redirecting to chat-list...');
            window.location.href = 'chat-list.html';
            return;
        }
        
        // NOTE: Removed automatic notification permission request.
        // Prompting users for notification permission on page load can
        // appear deceptive to crawlers and browsers. Use an explicit
        // user action (settings toggle / button) to call
        // `NotificationHelper.requestPermission()` instead.
        
        // Set chatRecipient from chatRecipientHandle
        if (chatRecipientHandle) {
            chatRecipient = chatRecipientHandle;
            loadRecipientProfile();
        }

        // Populate mini conversation list if cache exists
        try {
            const cached = JSON.parse(localStorage.getItem('chatListCache') || '[]');
            const miniList = document.getElementById('miniChatList');
            if (miniList && cached.length > 0) {
                miniList.innerHTML = '';
                for (const c of cached.slice(0, 30)) {
                    const others = c.participants.filter(h => h !== chatHandle);
                    const name = others[0] || 'Unknown';
                    const el = document.createElement('button');
                    el.className = 'flex items-center gap-3 px-3 py-2 rounded-full hover:bg-white/10 transition-colors w-full text-left';
                    el.innerHTML = `
                        <div class="size-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                            <span class="text-white text-sm font-semibold">${name.charAt(0).toUpperCase()}</span>
                        </div>
                        <span class="text-white text-sm font-medium truncate">${name}</span>
                    `;
                    el.onclick = () => { localStorage.setItem('activeChatId', c._id); window.location.href='chat.html'; };
                    miniList.appendChild(el);
                }
            }
        } catch (err) { console.warn('miniChatList populate failed', err); }
        
        // Join the chat room for real-time updates
        const socket = window.socket;
        if (activeChatId && socket && socket.connected) {
            console.log('📡 Joining chat room:', activeChatId, '| Socket ID:', socket.id);
            socket.emit('joinChat', activeChatId);
        } else {
            console.error('❌ Cannot join chat room - socket not available or not connected', {
                activeChatId,
                hasSocket: !!socket,
                isConnected: socket ? socket.connected : false
            });
        }
        
        window.loadMessages();
        
        // Initialize all event listeners here
        initializeEventListeners();
        
        // Check blocking status after a short delay to ensure everything is loaded
        setTimeout(() => {
            if (chatHandle && chatRecipientHandle) {
                console.log('[DEBUG] Running blocking check from timeout');
                checkBlockingStatus();
            }
        }, 500);
        
        // Initialize call button handlers here (not in separate DOMContentLoaded)
        const videoCallBtn = document.getElementById('videoCallBtn');
        if (videoCallBtn) {
            console.log('✅ Video call button found, attaching handler');
            videoCallBtn.addEventListener('click', () => {
                console.log('📹 Video call button clicked!');
                const socket = window.socket; // Use global socket
                
                if (!chatRecipientHandle) {
                    showToast('⚠️ Unable to start video call - no recipient selected');
                    return;
                }
                
                if (!socket || !socket.connected) {
                    showToast('⚠️ Not connected to server. Please refresh the page.');
                    return;
                }
                
                // Generate unique room ID for this 1-on-1 call
                const roomId = [chatHandle, chatRecipientHandle].sort().join('-');
                
                console.log('[VIDEO CALL] Initiating call:', {
                    caller: chatHandle,
                    recipient: chatRecipientHandle,
                    roomId: roomId,
                    callType: 'video',
                    chatId: activeChatId
                });
                
                // Emit call initiation to server
                socket.emit('initiateCall', {
                    caller: chatHandle,
                    recipient: chatRecipientHandle,
                    roomId: roomId,
                    callType: 'video',
                    chatId: activeChatId
                });
                
                // Show outgoing call UI
                if (typeof window.showOutgoingCallUI === 'function') {
                    window.showOutgoingCallUI(chatRecipientHandle, 'video', roomId);
                } else {
                    showToast(`📹 Calling ${chatRecipientHandle}... Waiting for answer...`);
                }
            });
        } else {
            console.warn('❌ Video call button not found in DOM');
        }
        
        // Voice Call Button Handler
        const voiceCallBtn = document.getElementById('voiceCallBtn');
        if (voiceCallBtn) {
            console.log('✅ Voice call button found, attaching handler');
            voiceCallBtn.addEventListener('click', () => {
                console.log('📞 Voice call button clicked!');
                const socket = window.socket; // Use global socket
                
                if (!chatRecipientHandle) {
                    showToast('⚠️ Unable to start voice call - no recipient selected');
                    return;
                }
                
                if (!socket || !socket.connected) {
                    showToast('⚠️ Not connected to server. Please refresh the page.');
                    return;
                }
                
                // Generate unique room ID for this 1-on-1 call
                const roomId = [chatHandle, chatRecipientHandle].sort().join('-');
                
                console.log('[VOICE CALL] Initiating call:', {
                    caller: chatHandle,
                    recipient: chatRecipientHandle,
                    roomId: roomId,
                    callType: 'voice',
                    chatId: activeChatId
                });
                
                // Emit call initiation to server
                socket.emit('initiateCall', {
                    caller: chatHandle,
                    recipient: chatRecipientHandle,
                    roomId: roomId,
                    callType: 'voice',
                    chatId: activeChatId
                });
                
                // Show outgoing call UI
                if (typeof window.showOutgoingCallUI === 'function') {
                    window.showOutgoingCallUI(chatRecipientHandle, 'voice', roomId);
                } else {
                    showToast(`📞 Calling ${chatRecipientHandle}... Waiting for answer...`);
                }
            });
        } else {
            console.warn('❌ Voice call button not found in DOM');
        }
    }); // Close DOMContentLoaded
} // Close if (!window.chatInitialized)

// --- Message Loading ---
// --- Enhanced Message Rendering ---
window.loadMessages = async function() {
        const activeChatId = localStorage.getItem('activeChatId');
        const chatHandle = localStorage.getItem('chatHandle');
        if (!activeChatId || !chatHandle) {
            output.innerHTML = `<div class='text-red-600 py-8 text-center text-lg'>No chat selected or user not logged in.</div>`;
            return;
        }
        try {
            const res = await authFetch(`/api/messages/${activeChatId}?currentUser=${chatHandle}`);
            const data = await res.json();
            if (!data.success || !Array.isArray(data.messages)) {
                output.innerHTML = `<div style='color:#e53935;padding:24px;text-align:center;'>Failed to load messages. Check your connection.</div>`;
                return;
            }
            // Remove any loading indicator
            output.innerHTML = '';
            
            // Mark this chat as seen (for unread indicator)
            if (activeChatId) {
                localStorage.setItem(`lastSeen_${activeChatId}`, new Date().toISOString());
            }
            let hidden = JSON.parse(localStorage.getItem('hiddenMessages') || '{}');
            let userName = localStorage.getItem('userName');
            let userHandle = localStorage.getItem('chatHandle');
            if (!userName && userHandle) {
                try {
                    const res = await authFetch('/api/profile/' + userHandle);
                    const data = await res.json();
                    if (data.success && data.user && data.user.name) {
                        userName = data.user.name;
                        localStorage.setItem('userName', userName);
                    }
                } catch {}
            }
            let renderedCount = 0;
            let renderedHtml = '';
            for (const msg of data.messages) {
                if (hidden[activeChatId] && hidden[activeChatId].includes(msg._id)) continue;
                
                // Handle missed call system messages
                if (msg.isMissedCall) {
                    const msgDate = new Date(msg.timestamp);
                    const timestamp = !isNaN(msgDate.getTime()) ? msgDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
                    
                    renderedHtml += `
                        <div style="display: flex; justify-content: center; margin: 12px 0;">
                            <div style="
                                background: rgba(239, 68, 68, 0.1);
                                border: 1px solid rgba(239, 68, 68, 0.3);
                                border-radius: 8px;
                                padding: 10px 16px;
                                max-width: 400px;
                                text-align: center;
                                font-size: 0.9rem;
                                color: #666;
                            ">
                                <div style="font-weight: 500; color: #ef4444; margin-bottom: 4px;">
                                    ${msg.message}
                                </div>
                                <div style="font-size: 0.75rem; color: #999;">${timestamp}</div>
                            </div>
                        </div>
                    `;
                    renderedCount++;
                    continue;
                }
                
                const isSender = msg.sender === chatHandle;
                const msgDate = new Date(msg.timestamp || msg.createdAt);
                const isValidDate = !isNaN(msgDate.getTime());
                const timestamp = isValidDate ? msgDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
                
                // Delivery status ticks (only for sent messages)
                let deliveryTick = '';
                if (isSender) {
                    if (msg.deliveryStatus === 'delivered') {
                        deliveryTick = '<span style="color: #4fc3f7; font-size: 0.85rem; margin-left: 4px;">✓✓</span>';
                    } else {
                        deliveryTick = '<span style="color: rgba(255,255,255,0.6); font-size: 0.85rem; margin-left: 4px;">✓</span>';
                    }
                }
                
                // Reactions display
                let reactionsHtml = '';
                if (msg.reactions && msg.reactions.length > 0) {
                    const reactionCounts = {};
                    msg.reactions.forEach(r => {
                        reactionCounts[r.emoji] = (reactionCounts[r.emoji] || 0) + 1;
                    });
                    reactionsHtml = '<div style="display: flex; gap: 4px; margin-top: 4px; flex-wrap: wrap;">';
                    for (const [emoji, count] of Object.entries(reactionCounts)) {
                        reactionsHtml += `<span style="background: rgba(0,0,0,0.1); padding: 2px 6px; border-radius: 12px; font-size: 0.85rem;">${emoji} ${count > 1 ? count : ''}</span>`;
                    }
                    reactionsHtml += '</div>';
                }
                
                // Create message with Tailwind bubble design (exact from artboard)
                const bubbleClasses = isSender 
                    ? "bg-primary text-white rounded-t-lg rounded-l-lg px-4 py-3 max-w-[420px]"
                    : "bg-[#222f49] text-white rounded-t-lg rounded-r-lg px-4 py-3 max-w-[360px]";
                
                const avatarUrl = isSender ? (chatRecipientAvatar || '/avatars/default.png') : '/avatars/default.png';
                
                renderedHtml += `
                    <div class="flex items-end gap-3 mb-4 ${isSender ? 'justify-end' : ''}" id="msg-${msg._id}">
                        ${!isSender ? `<div class="bg-cover rounded-full w-10 h-10 flex-shrink-0" style="background-image: url('${avatarUrl}')"></div>` : ''}
                        <div class="flex flex-1 flex-col gap-1 ${isSender ? 'items-end' : 'items-start'}">
                            ${msg.replyTo && msg.replyTo.sender && msg.replyTo.text ? `
                                <div class="text-xs opacity-70 mb-1 px-2">
                                    <span class="font-medium">Reply to @${msg.replyTo.sender}:</span> ${msg.replyTo.text}
                                </div>
                            ` : ''}
                            ${msg.isForwarded ? `
                                <div class="text-xs opacity-70 mb-1 px-2 flex items-center gap-1">
                                    <span>📩</span>
                                    <span>Forwarded${msg.originalSender ? ` from @${msg.originalSender}` : ''}</span>
                                </div>
                            ` : ''}
                            ${msg.audio ? `
                                <div class="${bubbleClasses} cursor-pointer" onclick="toggleAudioPlayback('audio-${msg._id}')">
                                    <div class="flex items-center gap-3">
                                        <div class="flex-shrink-0">
                                            <span id="play-icon-${msg._id}" class="material-symbols-outlined">play_arrow</span>
                                            <span id="pause-icon-${msg._id}" class="material-symbols-outlined" style="display:none;">pause</span>
                                        </div>
                                        <div class="flex-1 h-8 bg-white/20 rounded-full overflow-hidden">
                                            <div id="progress-${msg._id}" class="h-full bg-white/40" style="width:0%;transition:width 0.1s;"></div>
                                        </div>
                                        <span class="text-xs">${formatDuration(msg.audioDuration || 0)}</span>
                                    </div>
                                    <audio id="audio-${msg._id}" src="/${msg.audio}" preload="metadata" style="display:none;"></audio>
                                </div>
                            ` : ''}
                            ${msg.attachments && msg.attachments.length > 0 ? msg.attachments.map(file => {
                                const isImage = file.type.startsWith('image/');
                                const isVideo = file.type.startsWith('video/');
                                if (isImage) {
                                    return `
                                        <div class="bg-cover rounded-lg max-w-[360px] aspect-video cursor-pointer" 
                                             style="background-image: url('/${file.path}')"
                                             onclick="window.open('/${file.path}', '_blank')">
                                        </div>
                                    `;
                                } else if (isVideo) {
                                    return `
                                        <div class="max-w-[360px] rounded-lg overflow-hidden">
                                            <video src="/${file.path}" controls class="w-full"></video>
                                        </div>
                                    `;
                                } else {
                                    return `
                                        <div class="flex items-center gap-3 ${bubbleClasses}">
                                            <div class="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/30 flex-shrink-0">
                                                <span class="material-symbols-outlined">description</span>
                                            </div>
                                            <div class="flex-1 min-w-0">
                                                    <p class="text-sm font-medium truncate">${escapeHtml(file.name)}</p>
                                                    <p class="text-xs opacity-70">${(file.size / 1024).toFixed(1)} KB</p>
                                            </div>
                                            <a href="/${escapeAttr(file.path)}" download="${escapeAttr(file.name)}" class="flex-shrink-0">
                                                <span class="material-symbols-outlined">download</span>
                                            </a>
                                        </div>
                                    `;
                                }
                            }).join('') : ''}
                            ${msg.text && msg.text !== '📎 Attachment' ? `
                                <div class="relative group">
                                    <p class="text-base font-normal ${bubbleClasses}" onmouseenter="showQuickReactions('${msg._id}')" onmouseleave="hideQuickReactions('${msg._id}')">
                                        ${escapeHtml(msg.isForwarded && msg.text && msg.text.includes('📩 Forwarded from @') 
                                            ? msg.text.replace(/^📩 Forwarded from @[\w_]+\s*\n*\s*/i, '').trim()
                                            : (msg.text || ''))}
                                    </p>
                                    <button class="absolute -top-8 ${isSender ? '-left-8' : '-right-8'} p-1 rounded-full hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity" onclick="event.stopPropagation(); window.showMessageMenu('${msg._id}', ${isSender})">
                                        <span class="material-symbols-outlined text-lg">more_vert</span>
                                    </button>
                                </div>
                            ` : ''}
                            ${reactionsHtml ? `<div class="px-2">${reactionsHtml}</div>` : ''}
                            <span class="text-xs opacity-70 px-2">${timestamp}${deliveryTick}</span>
                            <div class="quick-reactions flex gap-2 items-center" id="quick-reactions-${msg._id}" style="display:none;position:absolute;${isSender ? 'right:0;' : 'left:0;'}top:-45px;background:rgba(30,41,59,0.95);backdrop-filter:blur(10px);padding:8px 12px;border-radius:24px;box-shadow:0 8px 24px rgba(0,0,0,0.3);z-index:50;border:1px solid rgba(255,255,255,0.1);">
                                <span onclick="event.stopPropagation(); sendReaction('${msg._id}','❤️')" class="cursor-pointer text-2xl hover:scale-125 transition-transform">❤️</span>
                                <span onclick="event.stopPropagation(); sendReaction('${msg._id}','😂')" class="cursor-pointer text-2xl hover:scale-125 transition-transform">😂</span>
                                <span onclick="event.stopPropagation(); sendReaction('${msg._id}','👍')" class="cursor-pointer text-2xl hover:scale-125 transition-transform">👍</span>
                                <span onclick="event.stopPropagation(); sendReaction('${msg._id}','🙏')" class="cursor-pointer text-2xl hover:scale-125 transition-transform">🙏</span>
                                <span onclick="event.stopPropagation(); sendReaction('${msg._id}','🔥')" class="cursor-pointer text-2xl hover:scale-125 transition-transform">🔥</span>
                                <span onclick="event.stopPropagation(); window.reactToMessage('${msg._id}')" class="cursor-pointer text-lg text-gray-400 hover:text-white transition-colors">➕</span>
                            </div>
                        </div>
                        ${isSender ? `<div class="bg-cover rounded-full w-10 h-10 flex-shrink-0" style="background-image: url('${avatarUrl}')"></div>` : ''}
                    </div>
                `;
                
                renderedCount++;
            }
            output.innerHTML = renderedHtml;
            
            // Mark-delivered functionality removed to prevent excessive API calls
            
            // Scroll to bottom of chat
            setTimeout(() => {
                const chatWindow = document.getElementById('window');
                if (chatWindow) {
                    chatWindow.scrollTop = chatWindow.scrollHeight;
                }
            }, 100);
        } catch (err) {
            output.innerHTML = `<div style='color:#e53935;padding:24px;text-align:center;'>Failed to load messages. Check your connection.</div>`;
            console.error('loadMessages error:', err);
        }
    };

// Initialize all event listeners
function initializeEventListeners() {
    const socket = window.socket; // Use global socket
    
    if (!socket) {
        console.error('❌ Socket not available in initializeEventListeners');
        return;
    }
    
    // --- Message Sending ---
    if (btn && form && !form.dataset.listenerAttached) {
        form.dataset.listenerAttached = 'true';
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            const text = message.value.trim();
            const hasFiles = fileHandler && fileHandler.hasFiles();
            
            if (!text && !hasFiles) return;
            
            const replyContext = window.replyTo || null;
            
            try {
                // Upload files first if any
                let attachments = [];
                if (hasFiles) {
                    console.log('[CHAT] Uploading files...', fileHandler.getSelectedFiles());
                    const uploadedFiles = await fileHandler.uploadFiles(activeChatId, chatHandle, false);
                    console.log('[CHAT] Files uploaded:', uploadedFiles);
                    if (!uploadedFiles || uploadedFiles.length === 0) {
                        showToast('Failed to upload files');
                        return;
                    }
                    attachments = uploadedFiles;
                }
                
                // Send message with or without attachments
                const response = await authFetch(`/api/messages/${activeChatId}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        sender: chatHandle, 
                        text: text || '📎 Attachment', 
                        replyTo: replyContext,
                        attachments: attachments
                    })
                });
                const data = await response.json();
                
                if (!response.ok || !data.success) {
                    if (response.status === 403) {
                        showToast('Cannot send message - user may have blocked you or you have blocked them.');
                    } else {
                        showToast(data.message || 'Failed to send message.');
                    }
                    return;
                }
                
                // Optional: Show very brief success notification for sent message (no sound)
                // Commented out to avoid any confusion - sent message appears in chat immediately
                // if (window.NotificationHelper) {
                //     window.NotificationHelper.showToast('✓', 'success', 500);
                // }
                
                await window.loadMessages();
                message.value = '';
                
                // Clear file attachments after successful send
                if (fileHandler && hasFiles) {
                    fileHandler.clearAllFiles();
                }
                
                window.replyTo = null;
                replyPreview.style.display = 'none';
                socket.emit('typing', { chatId: activeChatId, handle: chatHandle, typing: false });
            } catch (err) {
                console.error('Send message error:', err);
                showToast('Failed to send message. Check your connection.');
            }
        });
    }

    // --- Reply Logic ---
    window.replyToMessage = function(msgId, sender, text) {
        window.replyTo = { msgId, sender, text };
    replyPreview.style.display = 'block';
    replyPreview.innerHTML = `<div class='flex items-center justify-between bg-blue-100 px-4 py-2 border-l-4 border-blue-400 rounded mb-2 text-blue-700 text-sm w-full'><span><b>Replying to ${sender}:</b> <span class='text-gray-600'>${text}</span></span> <span class='cursor-pointer text-red-600 font-bold ml-4' onclick='cancelReply()'>&times;</span></div>`;
        if (form) form.querySelector('input,textarea').focus();
    };
    window.cancelReply = function() {
        window.replyTo = null;
        replyPreview.style.display = 'none';
    };

    // --- Quick Reactions on Hover ---
    window.showQuickReactions = function(msgId) {
        const quickReactions = document.getElementById('quick-reactions-' + msgId);
        if (quickReactions) {
            quickReactions.style.display = 'flex';
        }
    };
    
    window.hideQuickReactions = function(msgId) {
        setTimeout(() => {
            const quickReactions = document.getElementById('quick-reactions-' + msgId);
            if (quickReactions && !quickReactions.matches(':hover')) {
                quickReactions.style.display = 'none';
            }
        }, 200);
    };

    // --- Reaction Logic ---
    window.reactToMessage = function(messageId) {
        let picker = document.getElementById('emoji-picker');
        if (picker) picker.remove();
        picker = document.createElement('div');
        picker.id = 'emoji-picker';
        picker.style.position = 'fixed';
        picker.style.left = '50%';
        picker.style.top = '50%';
        picker.style.transform = 'translate(-50%,-50%)';
        picker.style.background = 'white';
        picker.style.borderRadius = '18px';
        picker.style.boxShadow = '0 8px 32px rgba(0,0,0,0.2)';
        picker.style.padding = '24px 32px';
        picker.style.zIndex = '99999';
        
        const emojis = ['😀', '😂', '😍', '❤️', '👍', '👏', '🙏', '😢', '😮', '😡', '🔥', '🎉', '✨', '💯', '👀', '🤔'];
        
        picker.innerHTML =
            '<h4 style="margin:0 0 16px 0;background:linear-gradient(135deg, #667eea 0%, #764ba2 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:1.2rem;text-align:center;">React to Message</h4>' +
            '<div style="font-size:2rem;display:grid;grid-template-columns:repeat(4,1fr);gap:12px;justify-items:center;">' +
                emojis.map(emoji => 
                    `<span style="cursor:pointer;padding:8px;border-radius:8px;transition:all 0.2s;" 
                        onmouseover="this.style.background='linear-gradient(135deg, #667eea 0%, #764ba2 100%)';this.style.transform='scale(1.2)'" 
                        onmouseout="this.style.background='transparent';this.style.transform='scale(1)'" 
                        onclick="sendReaction('${messageId}','${emoji}');document.getElementById('emoji-picker').remove()">${emoji}</span>`
                ).join('') +
            '</div>' +
            '<div style="margin-top:20px;text-align:center;">' +
                '<button onclick="document.getElementById(\'emoji-picker\').remove()" style="padding:8px 24px;border:none;background:linear-gradient(135deg, #667eea 0%, #764ba2 100%);color:#fff;border-radius:8px;cursor:pointer;font-weight:600;font-size:0.95rem;">Close</button>' +
            '</div>';
        document.body.appendChild(picker);
        
        // Close on outside click
        setTimeout(() => {
            document.addEventListener('click', function closePicker(e) {
                if (!picker.contains(e.target)) {
                    picker.remove();
                    document.removeEventListener('click', closePicker);
                }
            });
        }, 100);
    };
    window.sendReaction = async function(messageId, emoji) {
        try {
            // Hide quick reactions
            const quickReactions = document.getElementById('quick-reactions-' + messageId);
            if (quickReactions) quickReactions.style.display = 'none';
            
            const res = await authFetch(`/api/messages/${messageId}/react`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ emoji, by: chatHandle })
            });
            const data = await res.json();
            if (data.success) {
                window.loadMessages();
                socket.emit('messageReacted', { chatId: activeChatId });
            } else {
                showToast('Failed to send reaction.');
            }
        } catch (err) {
            showToast('Failed to send reaction.');
            console.error('sendReaction error:', err);
        }
    };

    // --- Forward Logic (Enhanced) ---
    window.forwardMessageEnhanced = async function(msgId) {
        let msgRes = await authFetch(`/api/messages/single/${msgId}`);
        let msgData = await msgRes.json();
        if (!msgData.success || !msgData.message) {
            showToast('Failed to fetch message to forward.');
            return;
        }
        const originalMsg = msgData.message;
        const messageText = originalMsg.text;
        const originalSender = originalMsg.sender;
        
        let chatsRes = await authFetch(`/api/chats/${chatHandle}`);
        let chatsData = await chatsRes.json();
        let groupsRes = await authFetch(`/api/groups/${chatHandle}`);
        let groupsData = await groupsRes.json();
        let modal = document.getElementById('forward-modal');
        if (modal) modal.remove();
        modal = document.createElement('div');
        modal.id = 'forward-modal';
        modal.style.position = 'fixed';
        modal.style.left = '0';
        modal.style.top = '0';
        modal.style.width = '100vw';
        modal.style.height = '100vh';
        modal.style.background = 'rgba(0,0,0,0.5)';
        modal.style.zIndex = '99999';
        modal.style.display = 'flex';
        modal.style.alignItems = 'center';
        modal.style.justifyContent = 'center';
        modal.innerHTML = `
            <div style="background:#fff;padding:28px 36px;border-radius:18px;box-shadow:0 8px 32px rgba(0,0,0,0.2);max-width:420px;width:90%;position:relative;">
                <h4 style='margin:0 0 18px 0;background:linear-gradient(135deg, #667eea 0%, #764ba2 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:1.3rem;'>Forward Message</h4>
                <div style='margin-bottom:16px;padding:12px;background:#f5f5f5;border-radius:8px;color:#555;font-size:0.95rem;max-height:100px;overflow-y:auto;'>"${messageText}"</div>
                <div style='font-size:0.85rem;color:#999;margin-bottom:12px;'>From: @${originalSender}</div>
                <div style='font-weight:600;margin-bottom:12px;color:#333;font-size:1rem;'>Select recipient:</div>
                <div style='max-height:280px;overflow-y:auto;margin-bottom:20px;'>
                    <ul style='list-style:none;padding:0;margin:0;'>
                        ${(chatsData.success && chatsData.chats.length) ? chatsData.chats.map(c => {
                            const other = (c.participants||[]).find(h => h !== chatHandle);
                            return `<li style='margin-bottom:8px;'><button class='forward-target-btn' data-type='chat' data-id='${c._id}' data-recipient='${other}' style='width:100%;text-align:left;padding:12px 16px;border-radius:10px;border:2px solid transparent;background:linear-gradient(white, white) padding-box, linear-gradient(135deg, #667eea 0%, #764ba2 100%) border-box;color:#333;font-weight:600;cursor:pointer;transition:all 0.3s;display:flex;align-items:center;gap:10px;'><span style="font-size:1.2rem;">💬</span><span>@${other}</span></button></li>`;
                        }).join('') : '<li style="padding:12px;text-align:center;color:#999;">No chats available</li>'}
                        ${(groupsData.success && groupsData.groups.length) ? groupsData.groups.map(g => {
                            return `<li style='margin-bottom:8px;'><button class='forward-target-btn' data-type='group' data-id='${g._id}' style='width:100%;text-align:left;padding:12px 16px;border-radius:10px;border:2px solid transparent;background:linear-gradient(white, white) padding-box, linear-gradient(135deg, #667eea 0%, #764ba2 100%) border-box;color:#333;font-weight:600;cursor:pointer;transition:all 0.3s;display:flex;align-items:center;gap:10px;'><span style="font-size:1.2rem;">👥</span><span>${g.name}</span></button></li>`;
                        }).join('') : ''}
                    </ul>
                </div>
                <div style='display:flex;gap:12px;justify-content:flex-end;'>
                    <button id='cancel-forward-btn' style='padding:10px 24px;background:#f5f5f5;color:#333;border:none;border-radius:8px;font-weight:600;cursor:pointer;font-size:0.95rem;'>Cancel</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        document.getElementById('cancel-forward-btn').onclick = () => modal.remove();
        modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
        
        modal.querySelectorAll('.forward-target-btn').forEach(btn => {
            btn.onmouseover = function() {
                this.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
                this.style.color = 'white';
                this.style.transform = 'scale(1.02)';
            };
            btn.onmouseout = function() {
                this.style.background = 'linear-gradient(white, white) padding-box, linear-gradient(135deg, #667eea 0%, #764ba2 100%) border-box';
                this.style.color = '#333';
                this.style.transform = 'scale(1)';
            };
            btn.onclick = async function() {
                const type = this.getAttribute('data-type');
                const id = this.getAttribute('data-id');
                const recipient = this.getAttribute('data-recipient');
                // Just send the original message text, the UI will show the forwarded badge
                
                let res;
                if (type === 'chat') {
                    res = await authFetch(`/api/messages/${id}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                            sender: chatHandle, 
                            text: messageText,
                            isForwarded: true,
                            originalSender: originalSender
                        })
                    });
                    
                    // Notify original sender
                    if (originalSender !== chatHandle) {
                        socket.emit('forwardNotification', {
                            from: chatHandle,
                            to: originalSender,
                            forwardedTo: recipient || 'a group'
                        });
                    }
                } else if (type === 'group') {
                    res = await authFetch(`/api/groups/${id}/message`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                            sender: chatHandle, 
                            text: messageText,
                            isForwarded: true,
                            originalSender: originalSender
                        })
                    });
                }
                if (res && res.ok) {
                    showToast('Message forwarded successfully!');
                    modal.remove();
                } else {
                    showToast('Failed to forward message.');
                }
            };
        });
    };
    
    // Keep old function for backward compatibility
    window.forwardMessage = window.forwardMessageEnhanced;

    // --- Online Status ---
    function updateRecipientStatus() {
        if (!chatRecipient) return;
        
        const statusEl = document.getElementById('chatRecipientStatus');
        const indicatorEl = document.getElementById('chatRecipientOnlineIndicator');
        
        // Use cached data if available (instant update)
        if (window.isUserOnline) {
            const isOnline = window.isUserOnline(chatRecipient);
            
            if (statusEl) {
                statusEl.textContent = isOnline ? 'Online' : 'Offline';
                statusEl.className = isOnline ? 'text-green-400 text-sm font-normal leading-normal' : 'text-[#90a4cb] text-sm font-normal leading-normal';
            }
            
            if (indicatorEl) {
                if (isOnline) {
                    indicatorEl.className = 'absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-green-500 border-2 border-background-dark';
                } else {
                    indicatorEl.className = 'absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-gray-500 border-2 border-background-dark';
                }
            }
            return;
        }
        
        // Fallback to API if cache not available
        authFetch('/api/online-users')
            .then(r => r.json())
            .then(data => {
                if (data.success) {
                    const isOnline = data.users.includes(chatRecipient);
                    
                    if (statusEl) {
                        statusEl.textContent = isOnline ? 'Online' : 'Offline';
                        statusEl.className = isOnline ? 'text-green-400 text-sm font-normal leading-normal' : 'text-[#90a4cb] text-sm font-normal leading-normal';
                    }
                    
                    if (indicatorEl) {
                        if (isOnline) {
                            indicatorEl.className = 'absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-green-500 border-2 border-background-dark';
                        } else {
                            indicatorEl.className = 'absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-gray-500 border-2 border-background-dark';
                        }
                    }
                }
            })
            .catch(err => {
                console.error('Error fetching online status:', err);
            });
    }
    
    // Update status immediately on page load (priority)
    if (chatRecipient) {
        updateRecipientStatus();
    }
    
    // Reduce interval to 3 seconds for faster updates
    setInterval(updateRecipientStatus, 3000);
    
    // --- Socket Events Setup ---
    // CRITICAL: Setup socket listeners FIRST before any other initialization
    // Moved to global scope to ensure it's available when needed
    window.setupSocketListeners = function() {
        const socket = window.socket;
        if (!socket || !socket.connected) {
            console.warn('⚠️ Socket not ready, delaying listener setup...');
            setTimeout(window.setupSocketListeners, 500);
            return;
        }
        
        console.log('✅ Setting up socket event listeners... Socket ID:', socket.id);
        
        // Remove existing listeners to prevent duplicates
        socket.off('messageDeleted');
        socket.off('messageReacted');
        socket.off('chat');
        socket.off('messagesDelivered');
        socket.off('typing');
        socket.off('stopTyping');
        socket.off('updateOnline');
        socket.off('callMissedNotification');
        
        // Update immediately when socket broadcasts online status changes
        socket.on('updateOnline', () => {
            console.log('📡 Online users updated, refreshing status...');
            // Small delay to ensure cache is updated
            setTimeout(updateRecipientStatus, 100);
        });
    
    socket.on('messageDeleted', (data) => {
        console.log('🗑️ Message deleted event received:', data);
        if (data.chatId === activeChatId) {
            window.loadMessages();
        }
    });
    socket.on('messageReacted', (data) => {
        console.log('😊 Message reacted event received:', data);
        if (data.chatId === activeChatId) {
            window.loadMessages();
        }
    });
    socket.on('chat', (data) => {
        console.log('💬 CHAT EVENT RECEIVED:', JSON.stringify(data));
        const currentActiveChatId = localStorage.getItem('activeChatId');
        const currentChatHandle = localStorage.getItem('chatHandle');
        console.log('🔍 Chat comparison - Event chatId:', data.chatId, '| Active chatId:', currentActiveChatId, '| Match:', data.chatId === currentActiveChatId);
        
        if (data.chatId === currentActiveChatId) {
            console.log('✅ Message is for active chat! Loading messages...');
            // CRITICAL: Call loadMessages immediately to update UI
            if (window.loadMessages) {
                window.loadMessages().then(() => {
                    console.log('✅ Messages reloaded successfully');
                }).catch(err => {
                    console.error('❌ Error reloading messages:', err);
                });
            } else {
                console.error('❌ window.loadMessages not defined!');
            }
            
            // Only play sound and show notification if message is from someone else
            console.log('🔍 Message sender:', data.sender, '| Current user:', currentChatHandle, '| Show notification:', data.sender !== currentChatHandle);
            if (data.sender !== currentChatHandle) {
                // Use notification helper if available
                if (window.NotificationHelper) {
                    window.NotificationHelper.notify({
                        title: 'New Message',
                        message: data.message ? data.message.substring(0, 100) : 'Sent a message',
                        type: 'message',
                        sender: data.sender,
                        sound: true,
                        desktop: true,
                        toast: true
                    });
                } else {
                    // Fallback to basic notification
                    if (typeof playNotificationSound === 'function') playNotificationSound();
                    if (typeof showToast === 'function') showToast(`💬 ${data.sender}: ${data.message ? data.message.substring(0, 50) : 'New message'}...`);
                }
            } else {
                console.log('✅ Your message sent successfully');
            }
        } else {
            console.log('ℹ️ Message for different chat, ignoring');
        }
    });
    socket.on('messagesDelivered', (data) => {
        console.log('✅ Messages delivered event:', data);
        if (data.chatId === activeChatId) {
            window.loadMessages();
        }
    });
    let typingTimeout;
    socket.on('typing', (data) => {
        console.log('👀 Typing event received:', data);
        const handle = typeof data === 'string' ? data : data.handle;
        console.log('📝 Processing typing from:', handle, '| Current recipient:', chatRecipient, '| Current user:', chatHandle);
        
        if (handle === chatRecipient && handle !== chatHandle) {
            const feedbackEl = document.getElementById('feedback');
            console.log('🔍 Feedback element:', feedbackEl ? 'FOUND' : 'NOT FOUND');
            
            if (feedbackEl) {
                feedbackEl.innerHTML = `
                    <span class="text-green-400 font-medium flex items-center gap-2">
                        <span>@${handle} is typing</span>
                        <span class="flex gap-1">
                            <span class="w-1.5 h-1.5 bg-green-400 rounded-full animate-bounce" style="animation-delay: 0ms"></span>
                            <span class="w-1.5 h-1.5 bg-green-400 rounded-full animate-bounce" style="animation-delay: 150ms"></span>
                            <span class="w-1.5 h-1.5 bg-green-400 rounded-full animate-bounce" style="animation-delay: 300ms"></span>
                        </span>
                    </span>
                `;
                console.log('✅ Typing indicator displayed for', handle);
            } else {
                console.error('❌ Feedback element not found!');
            }
            
            // Clear existing timeout
            if (typingTimeout) clearTimeout(typingTimeout);
            
            // Auto-clear after 3 seconds
            typingTimeout = setTimeout(() => {
                if (feedbackEl) {
                    feedbackEl.innerHTML = '';
                    console.log('🧹 Cleared typing indicator (timeout)');
                }
            }, 3000);
        } else {
            console.log('ℹ️ Ignoring typing event - not from current chat recipient or from self');
        }
    });
    
    socket.on('stopTyping', (data) => {
        console.log('✋ Stop typing event received:', data);
        const handle = typeof data === 'string' ? data : data.handle;
        console.log('🛑 Processing stopTyping from:', handle);
        
        if (handle === chatRecipient && handle !== chatHandle) {
            if (typingTimeout) clearTimeout(typingTimeout);
            const feedbackEl = document.getElementById('feedback');
            if (feedbackEl) {
                feedbackEl.innerHTML = '';
                console.log('🧹 Cleared typing indicator (stopTyping event)');
            }
        }
    });

    // Listen for missed call notifications
    socket.on('callMissedNotification', (data) => {
        const { caller, recipient, callType, chatId } = data;
        
        // Show notification using NotificationHelper
        if (recipient === chatHandle) {
            const message = `Missed ${callType} call`;
            if (window.NotificationHelper) {
                window.NotificationHelper.notify({
                    title: 'Missed Call',
                    message: message,
                    type: 'warning',
                    sender: caller,
                    sound: true,
                    desktop: true,
                    toast: true
                });
            } else {
                showToast(`📵 ${message} from ${caller}`);
            }
        } else if (caller === chatHandle) {
            const message = `${recipient} didn't answer your ${callType} call`;
            if (window.NotificationHelper) {
                window.NotificationHelper.showToast(message, 'info');
            } else {
                showToast(`📵 ${message}`);
            }
        }
        
        // Reload messages if this is the active chat
        if (chatId === activeChatId) {
            window.loadMessages();
        }
    });
    }; // End of setupSocketListeners function
    
    // Call setup function IMMEDIATELY (will retry if socket not ready)
    console.log('🚀 About to call setupSocketListeners...');
    window.setupSocketListeners();
    console.log('✅ setupSocketListeners() called');

    // --- Typing Feedback ---
    if (message && !message.dataset.typingListenerAttached) {
        message.dataset.typingListenerAttached = 'true';
        let typingActive = false;
        let typingTimer;
        message.addEventListener('focus', () => { 
            typingActive = true;
            console.log('📝 Message input focused');
        });
        message.addEventListener('blur', () => {
            typingActive = false;
            const feedbackEl = document.getElementById('feedback');
            if (feedbackEl) {
                feedbackEl.innerHTML = '';
                console.log('📝 Message input blurred, cleared typing indicator');
            }
            // Send stopTyping when unfocused
            const socket = window.socket;
            if (socket && socket.connected) {
                const currentActiveChatId = localStorage.getItem('activeChatId');
                const currentChatHandle = localStorage.getItem('chatHandle');
                socket.emit('stopTyping', { chatId: currentActiveChatId, handle: currentChatHandle });
            }
        });
        message.addEventListener('input', () => {
            // Get fresh values from localStorage
            const currentActiveChatId = localStorage.getItem('activeChatId');
            const currentChatHandle = localStorage.getItem('chatHandle');
            const socket = window.socket;
            
            // Throttle typing events - only emit every 500ms
            if (typingTimer) clearTimeout(typingTimer);
            
            if (socket && socket.connected && currentActiveChatId && currentChatHandle) {
                console.log('📝 Emitting typing event:', { chatId: currentActiveChatId, handle: currentChatHandle });
                socket.emit('typing', { chatId: currentActiveChatId, handle: currentChatHandle });
                
                typingTimer = setTimeout(() => {
                    // Stop typing indicator after 1 second of no input
                    console.log('🛑 Emitting stopTyping event (timeout)');
                    socket.emit('stopTyping', { chatId: currentActiveChatId, handle: currentChatHandle });
                }, 1000);
            } else {
                console.warn('⚠️ Socket not connected or missing chat info, cannot emit typing event', {
                    connected: socket?.connected,
                    chatId: currentActiveChatId,
                    handle: currentChatHandle
                });
            }
        });
    }
}

    // --- Notification Sound ---
    function playNotificationSound() {
        let audio = document.getElementById('notif-audio');
        if (!audio) {
            audio = document.createElement('audio');
            audio.id = 'notif-audio';
            audio.src = 'https://actions.google.com/sounds/v1/alarms/beep_short.ogg';
            audio.preload = 'auto';
            document.body.appendChild(audio);
        }
        audio.currentTime = 0;
        audio.play();
    }

    // --- Toast Notification ---
    function showToast(msg) {
        let toast = document.getElementById('custom-toast');
        if (toast) toast.remove();
        toast = document.createElement('div');
        toast.id = 'custom-toast';
        toast.style.position = 'fixed';
        toast.style.left = '50%';
        toast.style.bottom = '32px';
        toast.style.transform = 'translateX(-50%)';
        toast.style.background = 'linear-gradient(90deg,#2193b0 0%,#6dd5ed 100%)';
        toast.style.color = '#fff';
        toast.style.padding = '14px 32px';
        toast.style.borderRadius = '16px';
        toast.style.fontWeight = '700';
        toast.style.fontSize = '1.08rem';
        toast.style.boxShadow = '0 4px 24px rgba(33,147,176,0.18)';
        toast.style.zIndex = '9999';
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.3s';
        toast.innerText = msg;
        document.body.appendChild(toast);
        setTimeout(() => { toast.style.opacity = '1'; }, 50);
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => { if (toast) toast.remove(); }, 400);
        }, 2600);
    }
    // --- End Chat App Main Logic ---

// Show chat options menu (header menu) - Now opens user-chat-details page for private chats
window.showChatOptions = function() {
    // Navigate to user-chat-details page for private chats
    window.location.href = `user-chat-details.html?recipient=${chatRecipientHandle}`;
};

function confirmClearConversation() {
    const modal = createConfirmModal(
        'Clear Conversation',
        'Clear all messages from this chat? This will remove all messages for you only.',
        () => window.clearConversation()
    );
    document.body.appendChild(modal);
}

function confirmDeleteChat() {
    const modal = createConfirmModal(
        'Delete Chat',
        'Delete this entire chat? This action cannot be undone and will remove the chat from your list.',
        () => window.deleteChat(),
        true
    );
    document.body.appendChild(modal);
}

// Show message context menu
window.showMessageMenu = function(msgId, isSender) {
    // Close any existing menu
    const existingMenu = document.getElementById('message-context-menu');
    if (existingMenu) existingMenu.remove();
    
    // Create menu
    const menu = document.createElement('div');
    menu.id = 'message-context-menu';
    menu.style.position = 'fixed';
    menu.style.background = 'white';
    menu.style.borderRadius = '12px';
    menu.style.boxShadow = '0 4px 24px rgba(0,0,0,0.15)';
    menu.style.padding = '8px 0';
    menu.style.zIndex = '10000';
    menu.style.minWidth = '220px';
    menu.style.maxWidth = '260px';
    
    const menuItems = [
        { label: 'Reply', icon: '↩️', action: () => replyToMessageById(msgId) },
        { label: 'React', icon: '😀', action: () => { window.reactToMessage(msgId); menu.remove(); } },
        { label: 'Forward', icon: '➡️', action: () => { window.forwardMessageEnhanced(msgId); menu.remove(); } },
        { label: 'Copy', icon: '📋', action: () => { copyMessageText(msgId); menu.remove(); } },
        { label: 'divider' },
        { label: 'Delete for me', icon: '🗑️', action: () => { confirmDeleteForMe(msgId); menu.remove(); } },
    ];
    
    if (isSender) {
        menuItems.push({ label: 'Delete for everyone', icon: '❌', action: () => { confirmDeleteForAll(msgId); menu.remove(); }, danger: true });
    }
    
    menuItems.push({ label: 'divider' });
    menuItems.push({ label: 'Clear conversation', icon: '🧹', action: () => { confirmClearConversation(); menu.remove(); } });
    menuItems.push({ label: 'Delete chat', icon: '🗑️', action: () => { confirmDeleteChat(); menu.remove(); }, danger: true });
    
    menuItems.forEach(item => {
        if (item.label === 'divider') {
            const divider = document.createElement('div');
            divider.style.height = '1px';
            divider.style.background = '#e0e0e0';
            divider.style.margin = '4px 0';
            menu.appendChild(divider);
            return;
        }
        
        const menuItem = document.createElement('div');
        menuItem.style.padding = '12px 20px';
        menuItem.style.cursor = 'pointer';
        menuItem.style.display = 'flex';
        menuItem.style.alignItems = 'center';
        menuItem.style.gap = '12px';
        menuItem.style.transition = 'background 0.2s';
        menuItem.style.fontSize = '0.95rem';
        if (item.danger) {
            menuItem.style.color = '#e53935';
        }
        menuItem.innerHTML = `<span>${item.icon}</span><span>${item.label}</span>`;
        menuItem.onmouseover = () => menuItem.style.background = item.danger ? '#ffebee' : '#f5f5f5';
        menuItem.onmouseout = () => menuItem.style.background = 'transparent';
        menuItem.onclick = () => {
            item.action();
            menu.remove();
        };
        menu.appendChild(menuItem);
    });
    
    // Append to body for fixed positioning
    document.body.appendChild(menu);
    
    // Position menu intelligently relative to viewport
    const msgElement = document.getElementById('msg-' + msgId);
    if (msgElement) {
        const msgRect = msgElement.getBoundingClientRect();
        
        // Calculate position relative to viewport
        setTimeout(() => {
            const menuHeight = menu.offsetHeight;
            const menuWidth = menu.offsetWidth;
            
            let top = msgRect.top;
            let left = msgRect.right + 10;
            
            // Check if menu goes beyond bottom of viewport
            if (top + menuHeight > window.innerHeight) {
                top = window.innerHeight - menuHeight - 10;
            }
            
            // Check if menu goes beyond right edge of viewport
            if (left + menuWidth > window.innerWidth) {
                left = msgRect.left - menuWidth - 10;
            }
            
            // Ensure menu stays within bounds
            top = Math.max(10, top);
            left = Math.max(10, left);
            
            menu.style.top = top + 'px';
            menu.style.left = left + 'px';
        }, 10);
    }
    
    // Close menu when clicking outside
    setTimeout(() => {
        document.addEventListener('click', function closeMenu(e) {
            if (!menu.contains(e.target)) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            }
        });
    }, 100);
};

// Helper functions for menu actions
async function replyToMessageById(msgId) {
    try {
        const res = await authFetch(`/api/messages/single/${msgId}`);
        const data = await res.json();
        if (data.success && data.message) {
            window.replyToMessage(msgId, data.message.sender, data.message.text);
        }
    } catch (err) {
        console.error('Failed to fetch message for reply:', err);
    }
}

async function copyMessageText(msgId) {
    try {
        const res = await authFetch(`/api/messages/single/${msgId}`);
        const data = await res.json();
        if (data.success && data.message) {
            navigator.clipboard.writeText(data.message.text);
            showToast('Message copied to clipboard');
        }
    } catch (err) {
        console.error('Failed to copy message:', err);
        showToast('Failed to copy message');
    }
}

function confirmDeleteForMe(msgId) {
    const modal = createConfirmModal(
        'Delete Message',
        'Delete this message for you? This cannot be undone.',
        () => window.deleteMessageForMe(msgId)
    );
    document.body.appendChild(modal);
}

function confirmDeleteForAll(msgId) {
    const modal = createConfirmModal(
        'Delete for Everyone',
        'Delete this message for everyone in the chat? This cannot be undone.',
        () => window.deleteMessage(msgId),
        true
    );
    document.body.appendChild(modal);
}

// Create a modern confirmation modal
function createConfirmModal(title, message, onConfirm, isDanger = false) {
    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100vw';
    overlay.style.height = '100vh';
    overlay.style.background = 'rgba(0, 0, 0, 0.5)';
    overlay.style.zIndex = '99999';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    
    const modal = document.createElement('div');
    modal.style.background = 'white';
    modal.style.borderRadius = '16px';
    modal.style.padding = '24px';
    modal.style.maxWidth = '400px';
    modal.style.width = '90%';
    modal.style.boxShadow = '0 8px 32px rgba(0,0,0,0.2)';
    
    modal.innerHTML = `
        <h3 style="margin: 0 0 12px 0; color: ${isDanger ? '#e53935' : '#333'}; font-size: 1.25rem;">${title}</h3>
        <p style="margin: 0 0 24px 0; color: #666; line-height: 1.5;">${message}</p>
        <div style="display: flex; gap: 12px; justify-content: flex-end;">
            <button id="cancel-btn" style="padding: 10px 24px; border: none; background: #f5f5f5; color: #333; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.95rem;">Cancel</button>
            <button id="confirm-btn" style="padding: 10px 24px; border: none; background: ${isDanger ? '#e53935' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'}; color: white; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.95rem;">${isDanger ? 'Delete' : 'Confirm'}</button>
        </div>
    `;
    
    overlay.appendChild(modal);
    
    overlay.querySelector('#cancel-btn').onclick = () => overlay.remove();
    overlay.querySelector('#confirm-btn').onclick = () => {
        onConfirm();
        overlay.remove();
    };
    
    // Close on overlay click
    overlay.onclick = (e) => {
        if (e.target === overlay) overlay.remove();
    };
    
    return overlay;
}

window.toggleMenu = function(msgId) {
    const menu = document.getElementById('menu-' + msgId);
    if (!menu) return;
    menu.style.display = (menu.style.display === 'block') ? 'none' : 'block';
    // Optionally, close other open menus
    document.querySelectorAll('.dropdown-menu-modern').forEach(m => {
        if (m !== menu) m.style.display = 'none';
    });
    // Dynamic positioning
    setTimeout(() => {
        const rect = menu.getBoundingClientRect();
        const winRect = output.getBoundingClientRect();
        if (rect.right > winRect.right) {
            menu.style.left = 'unset';
            menu.style.right = '0';
        }
        if (rect.bottom > winRect.bottom) {
            menu.style.top = 'unset';
            menu.style.bottom = '0';
        }
    }, 50);
};
window.deleteMessageForMe = async function(msgId) {
    try {
        const res = await authFetch(`/api/messages/${msgId}/delete-for-me`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: chatHandle })
        });
        const data = await res.json();
        if (data.success) {
            showToast('Message deleted for you.');
            window.loadMessages();
        } else {
            showToast('Failed to delete message.');
        }
    } catch (err) {
        showToast('Error deleting message.');
    }
};
window.deleteMessage = async function(msgId) {
    try {
        const res = await authFetch(`/api/messages/${msgId}/delete-for-all`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: chatHandle })
        });
        const data = await res.json();
        if (data.success) {
            showToast('Message deleted for all.');
            window.loadMessages();
        } else {
            showToast('Failed to delete message for all.');
        }
    } catch (err) {
        showToast('Error deleting message for all.');
    }
};
window.clearConversation = async function() {
    try {
        const res = await authFetch(`/api/chats/${activeChatId}/clear`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: chatHandle })
        });
        const data = await res.json();
        if (data.success) {
            showToast('Conversation cleared.');
            window.loadMessages();
        } else {
            showToast('Failed to clear conversation.');
        }
    } catch (err) {
        showToast('Error clearing conversation.');
    }
};

// Audio playback functions
function formatDuration(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

window.toggleAudioPlayback = function(audioId) {
    const audio = document.getElementById(audioId);
    const playIcon = document.getElementById('play-icon-' + audioId.replace('audio-', ''));
    const pauseIcon = document.getElementById('pause-icon-' + audioId.replace('audio-', ''));
    const progress = document.getElementById('progress-' + audioId.replace('audio-', ''));
    
    if (!audio) return;
    
    if (audio.paused) {
        // Pause all other audio first
        document.querySelectorAll('audio').forEach(a => {
            if (a.id !== audioId) {
                a.pause();
                const otherPlayIcon = document.getElementById('play-icon-' + a.id.replace('audio-', ''));
                const otherPauseIcon = document.getElementById('pause-icon-' + a.id.replace('audio-', ''));
                if (otherPlayIcon) otherPlayIcon.style.display = 'block';
                if (otherPauseIcon) otherPauseIcon.style.display = 'none';
            }
        });
        
        audio.play();
        if (playIcon) playIcon.style.display = 'none';
        if (pauseIcon) pauseIcon.style.display = 'block';
    } else {
        audio.pause();
        if (playIcon) playIcon.style.display = 'block';
        if (pauseIcon) pauseIcon.style.display = 'none';
    }
    
    // Update progress bar
    audio.ontimeupdate = function() {
        const percent = (audio.currentTime / audio.duration) * 100;
        if (progress) progress.style.width = percent + '%';
    };
    
    // Reset on end
    audio.onended = function() {
        if (playIcon) playIcon.style.display = 'block';
        if (pauseIcon) pauseIcon.style.display = 'none';
        if (progress) progress.style.width = '0%';
    };
};
window.deleteChat = async function() {
    try {
        const res = await authFetch(`/api/chats/${activeChatId}/delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: chatHandle })
        });
        const data = await res.json();
        if (data.success) {
            showToast('Chat deleted.');
            window.location.href = '/public/chat-list.html';
        } else {
            showToast('Failed to delete chat.');
        }
    } catch (err) {
        showToast('Error deleting chat.');
    }
};

// Call button handlers moved to main DOMContentLoaded block above to prevent race conditions

// Force register as online (manual button)
window.forceRegisterOnline = function() {
    if (!chatHandle) {
        showToast('❌ No user logged in');
        return;
    }
    
    if (!socket || !socket.connected) {
        showToast('❌ Socket not connected');
        return;
    }
    
    console.log('🔌 MANUAL: Force registering as online:', chatHandle);
    socket.emit('online', chatHandle);
    
    // Verify after 500ms
    setTimeout(() => {
        authFetch('/api/debug/online-users')
            .then(r => r.json())
            .then(data => {
                if (data.onlineUsers && data.onlineUsers[chatHandle]) {
                    console.log('✅ SUCCESS: Manually registered as ONLINE!');
                    showToast('✅ You are now ONLINE and can receive calls!');
                    document.getElementById('forceOnlineBtn').style.background = 'rgba(74, 222, 128, 0.3)';
                } else {
                    console.error('❌ FAILED: Still not registered!');
                    showToast('❌ Registration failed! Check server logs.');
                }
            });
    }, 500);
};

// NOTE: incoming-call-handler.js handles the 'incomingCall' event globally
// No need to duplicate the handler here

// Listen for call accepted (caller receives this)
socket.on('callAccepted', async (data) => {
    console.log(new Date().toISOString(), '✅ callAccepted event received (caller side):', data);
    const { recipient, roomId, callType } = data;

    // Track accepted rooms so late decline events are ignored
    try {
        window._acceptedCallRooms = window._acceptedCallRooms || new Set();
        if (roomId) window._acceptedCallRooms.add(roomId);
        // Clear any pending decline notification for this room (debounce)
        try {
            if (roomId && pendingDeclineTimers.has(roomId)) {
                clearTimeout(pendingDeclineTimers.get(roomId));
                pendingDeclineTimers.delete(roomId);
                console.log(new Date().toISOString(), '⤴️ Cleared pending decline timer for room due to accept', { roomId });
            }
        } catch (e) { console.warn('Error clearing pending decline timer', e); }
    } catch (e) { console.warn('Could not set acceptedCallRooms', e); }
    
    // Request permissions BEFORE opening popup window
    console.log('🎤 Requesting camera/microphone permissions for caller...');

    const constraints = {
        audio: true,
        video: callType === 'video'
    };

    const windowSize = callType === 'voice' ? 'width=600,height=700' : 'width=1200,height=800';
    const popup = window.open('', '_blank', windowSize);
    if (!popup) {
        console.error('Popup blocked by browser');
        showToast('Popup blocked. Please allow popups for this site.', 'error');
        socket.emit('callFailed', {
            recipient: recipient,
            roomId: roomId,
            callType: callType,
            reason: 'popup_blocked'
        });
        return;
    }

    let effectiveCallType = callType;
    let fallbackUsed = false;
    let permissionBlocked = false;
    let acquiredStream = null;

    try {
        acquiredStream = await navigator.mediaDevices.getUserMedia(constraints);
        console.log(new Date().toISOString(), '✅ Caller permissions granted (caller-side stream cached)');
    } catch (error) {
        console.error('❌ Caller primary permission request failed:', error);
        if (callType === 'video') {
            console.log('Attempting audio-only fallback for caller...');
            try {
                acquiredStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                effectiveCallType = 'voice';
                fallbackUsed = true;
                console.log(new Date().toISOString(), '✅ Caller audio-only fallback granted');
            } catch (audioErr) {
                console.error('Audio fallback failed for caller:', audioErr);
                permissionBlocked = true;
            }
        } else {
            permissionBlocked = true;
        }
    }

    if (acquiredStream) {
        cachePendingStream(roomId, acquiredStream);
        try { popup._pendingCallRoomId = roomId; } catch (e) {}
    }

    const urlParams = new URLSearchParams({
        room: roomId,
        with: recipient,
        type: effectiveCallType,
        autoStart: acquiredStream ? 'true' : 'false'
    });
    if (fallbackUsed) urlParams.append('fallback', 'true');
    if (permissionBlocked) urlParams.append('permissionError', '1');

    const callUrl = `/video-call.html?${urlParams.toString()}`;

    if (permissionBlocked) {
        showToast('✅ Call accepted. Enable camera/microphone in the call window.', 'warning');
    } else if (fallbackUsed) {
        showToast(`✅ ${recipient} accepted your call (audio-only)`, 'success');
    } else {
        showToast(`✅ ${recipient} accepted your call!`);
    }

    try {
        popup.location = callUrl;
    } catch (navErr) {
        console.error('Failed to navigate popup to call URL', navErr);
    }

    try { window._acceptedCallRooms = window._acceptedCallRooms || new Set(); if (roomId) window._acceptedCallRooms.add(roomId); } catch(e){}
    console.log(new Date().toISOString(), '⤴️ Caller navigated popup to call URL', { callUrl, roomId, recipient, callType: effectiveCallType, fallbackUsed, permissionBlocked });
});

// Listen for call declined (caller receives this)
socket.on('callDeclined', (data) => {
    console.log(new Date().toISOString(), '❌ callDeclined event received (caller side):', data);
    const { recipient, callType, roomId } = data;
    // Debounce decline display briefly to allow a nearly-simultaneous accept to arrive
    try {
        // If already accepted, ignore immediately
        if (window._acceptedCallRooms && roomId && window._acceptedCallRooms.has(roomId)) {
            console.log(new Date().toISOString(), '⤴️ Ignoring callDeclined because room was already accepted locally', { roomId });
            return;
        }

        // Clear any previous timer for this room
        if (roomId && pendingDeclineTimers.has(roomId)) {
            clearTimeout(pendingDeclineTimers.get(roomId));
            pendingDeclineTimers.delete(roomId);
        }

        const delayMs = 700; // wait briefly for a possible callAccepted
        const t = setTimeout(() => {
            // If an accept arrived meanwhile, skip showing decline
            if (window._acceptedCallRooms && roomId && window._acceptedCallRooms.has(roomId)) {
                console.log(new Date().toISOString(), '⤴️ Suppressing declined toast because accept arrived shortly after', { roomId });
                return;
            }
            showToast(`📵 ${recipient} declined your ${callType} call`);
        }, delayMs);
        if (roomId) pendingDeclineTimers.set(roomId, t);
    } catch (e) {
        console.error('Error handling callDeclined debounce:', e);
        showToast(`📵 ${recipient} declined your ${callType} call`);
    }
});

// ===== Message Context Menu Functions =====
let contextMenuMessageId = null;
let contextMenuIsSender = false;

window.showMessageMenu = function(messageId, isSender) {
    contextMenuMessageId = messageId;
    contextMenuIsSender = isSender;
    
    const menu = document.getElementById('messageContextMenu');
    const deleteBtn = document.getElementById('deleteMessageBtn');
    
    // Show delete button only for sender's messages
    if (isSender) {
        deleteBtn.classList.remove('hidden');
    } else {
        deleteBtn.classList.add('hidden');
    }
    
    // Position menu at cursor with viewport bounds checking
    const messageEl = document.getElementById(`msg-${messageId}`);
    if (messageEl) {
        const rect = messageEl.getBoundingClientRect();
        
        // Get viewport dimensions
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        // Menu dimensions
        const menuWidth = 220;
        const menuHeight = menu.offsetHeight || 300;
        
        // Calculate initial position
        let top = rect.top + window.scrollY;
        let left = isSender ? rect.left - menuWidth : rect.right + 10;
        
        // Prevent horizontal overflow
        if (left + menuWidth > viewportWidth) {
            left = viewportWidth - menuWidth - 16;
        }
        if (left < 16) {
            left = 16;
        }
        
        // Prevent vertical overflow
        if (top + menuHeight > viewportHeight + window.scrollY) {
            top = viewportHeight + window.scrollY - menuHeight - 16;
        }
        if (top < window.scrollY + 16) {
            top = window.scrollY + 16;
        }
        
        menu.style.top = `${top}px`;
        menu.style.left = `${left}px`;
    }
    
    menu.classList.remove('hidden');
    menu.style.display = 'block';
    
    console.log('📋 Context menu shown at:', { top, left, messageId, isSender });
    
    // Close menu when clicking outside
    setTimeout(() => {
        document.addEventListener('click', closeMessageMenu);
    }, 10);
};

function closeMessageMenu() {
    const menu = document.getElementById('messageContextMenu');
    menu.classList.add('hidden');
    menu.style.display = 'none';
    console.log('✅ Context menu closed');
    document.removeEventListener('click', closeMessageMenu);
}

window.replyToMessage = async function() {
    closeMessageMenu();
    if (!contextMenuMessageId) return;
    
    try {
        const response = await authFetch(`/api/messages/${activeChatId}?currentUser=${chatHandle}`);
        const data = await response.json();
        const message = data.messages.find(m => m._id === contextMenuMessageId);
        
        if (message) {
            replyTo = {
                _id: message._id,
                text: message.text || '📎 Attachment',
                sender: message.sender
            };
            
            // Show reply preview
            if (replyPreview) {
                replyPreview.innerHTML = `
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <div>
                            <div style="font-weight:600;margin-bottom:2px;">Replying to @${message.sender}</div>
                            <div style="opacity:0.8;">${message.text || '📎 Attachment'}</div>
                        </div>
                        <button onclick="cancelReply()" style="background:none;border:none;cursor:pointer;font-size:1.2rem;color:#666;">✕</button>
                    </div>
                `;
                replyPreview.style.display = 'block';
            }
            document.getElementById('message').focus();
        }
    } catch (error) {
        console.error('Error loading message for reply:', error);
    }
};

window.cancelReply = function() {
    replyTo = null;
    if (replyPreview) {
        replyPreview.style.display = 'none';
    }
};

window.forwardMessage = async function() {
    closeMessageMenu();
    if (!contextMenuMessageId) return;
    
    try {
        const response = await authFetch(`/api/messages/${activeChatId}?currentUser=${chatHandle}`);
        const data = await response.json();
        const message = data.messages.find(m => m._id === contextMenuMessageId);
        
        if (message) {
            // Store message for forwarding
            localStorage.setItem('forwardMessage', JSON.stringify({
                text: message.text,
                sender: message.sender,
                audio: message.audio,
                attachments: message.attachments
            }));
            
            // Redirect to chat list to select recipient
            showToast('📩 Select a chat to forward this message');
            setTimeout(() => {
                window.location.href = 'chat-list.html?action=forward';
            }, 1000);
        }
    } catch (error) {
        console.error('Error loading message for forward:', error);
    }
};

window.showReactionPicker = function() {
    closeMessageMenu();
    if (!contextMenuMessageId) return;
    
    const quickReactions = document.getElementById(`quick-reactions-${contextMenuMessageId}`);
    if (quickReactions) {
        quickReactions.style.display = 'block';
        setTimeout(() => {
            quickReactions.style.display = 'none';
        }, 5000);
    }
};

window.copyMessage = async function() {
    closeMessageMenu();
    if (!contextMenuMessageId) return;
    
    try {
        const response = await authFetch(`/api/messages/${activeChatId}?currentUser=${chatHandle}`);
        const data = await response.json();
        const message = data.messages.find(m => m._id === contextMenuMessageId);
        
        if (message && message.text) {
            await navigator.clipboard.writeText(message.text);
            showToast('✅ Message copied to clipboard');
        }
    } catch (error) {
        console.error('Error copying message:', error);
        showToast('❌ Failed to copy message');
    }
};

window.deleteMessage = async function() {
    closeMessageMenu();
    if (!contextMenuMessageId || !contextMenuIsSender) return;
    
    if (!confirm('Are you sure you want to delete this message?')) return;
    
    try {
        const response = await authFetch(`/api/messages/${contextMenuMessageId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' }
        });
        
        const data = await response.json();
        if (data.success) {
            showToast('✅ Message deleted');
            window.loadMessages();
            
            // Notify via socket
            if (socket) {
                socket.emit('messageDeleted', {
                    chatId: activeChatId,
                    messageId: contextMenuMessageId
                });
            }
        } else {
            showToast('❌ Failed to delete message');
        }
    } catch (error) {
        console.error('Error deleting message:', error);
        showToast('❌ Failed to delete message');
    }
};

window.clearConversation = async function() {
    closeMessageMenu();
    
    if (!confirm('Are you sure you want to clear all messages in this conversation? This cannot be undone.')) return;
    
    try {
        const response = await authFetch(`/api/chats/${activeChatId}/clear`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userHandle: chatHandle })
        });
        
        const data = await response.json();
        if (data.success) {
            showToast('✅ Conversation cleared');
            window.loadMessages();
        } else {
            showToast('❌ Failed to clear conversation');
        }
    } catch (error) {
        console.error('Error clearing conversation:', error);
        showToast('❌ Failed to clear conversation');
    }
};

window.deleteChat = async function() {
    closeMessageMenu();
    
    if (!confirm('Are you sure you want to delete this entire chat? This cannot be undone.')) return;
    
    try {
        const response = await authFetch(`/api/chats/${activeChatId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' }
        });
        
        const data = await response.json();
        if (data.success) {
            showToast('✅ Chat deleted');
            setTimeout(() => {
                window.location.href = 'chat-list.html';
            }, 1000);
        } else {
            showToast('❌ Failed to delete chat');
        }
    } catch (error) {
        console.error('Error deleting chat:', error);
        showToast('❌ Failed to delete chat');
    }
};

// Fix emoji reaction tray visibility
window.showQuickReactions = function(messageId) {
    const reactions = document.getElementById(`quick-reactions-${messageId}`);
    if (reactions) {
        reactions.style.display = 'flex';
    }
};

window.hideQuickReactions = function(messageId) {
    const reactions = document.getElementById(`quick-reactions-${messageId}`);
    if (reactions) {
        setTimeout(() => {
            if (!reactions.matches(':hover')) {
                reactions.style.display = 'none';
            }
        }, 300);
    }
};