// --- Global State (declared first) ---
let replyTo = null;
let activeChatId = localStorage.getItem('activeChatId');
let chatHandle = localStorage.getItem('chatHandle');
let chatRecipientHandle = localStorage.getItem('chatRecipientHandle');
let chatRecipient = chatRecipientHandle || '';
let chatRecipientAvatar = '';

// --- Chat App Main Logic ---

// Dynamic URL configuration - automatically set by start-app.js
// If config.js exists, it will be loaded via HTML script tag
// Otherwise, falls back to local development URL
const socketServer = (typeof TUNNEL_URL !== 'undefined' && TUNNEL_URL) 
    ? TUNNEL_URL 
    : `${window.location.protocol}//${window.location.hostname}:4000`;

// Wait for socket.io to load
let socket;
if (!window.chatSocket) {
    if (typeof io !== 'undefined') {
        console.log('🔌 Connecting to socket server:', socketServer);
        socket = io(socketServer, { 
            transports: ["websocket", "polling"],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000
        });
        window.chatSocket = socket;
        window.socket = socket; // Also set as window.socket for other scripts
        
        // CRITICAL: Register user as online when socket connects
        socket.on('connect', () => {
            console.log('✅ Chat: Socket connected!', socket.id);
            if (chatHandle) {
                console.log('📡 CRITICAL: Registering user as ONLINE:', chatHandle);
                socket.emit('online', chatHandle);
                console.log('✅ Emitted "online" event - You should now be ONLINE and can receive calls');
                
                // Verify registration after 500ms
                setTimeout(() => {
                    fetch('/api/debug/online-users')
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
    }
} else {
    socket = window.chatSocket;
    console.log('♻️ Reusing existing socket connection', socket.id);
    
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
            const res = await fetch(`/api/blocking-status?currentUser=${chatHandle}&otherUser=${chatRecipientHandle}`);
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
        if (banner) {
            banner.style.display = 'block';
            console.log('[DEBUG] Unblock banner should now be visible');
        } else {
            console.error('[DEBUG] Unblock banner element not found!');
        }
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
        const timeEl = document.getElementById('blockedSinceTime');
        const onlineStatusEl = document.getElementById('onlineStatus');
        const feedback = document.getElementById('feedback');
        
        // Hide activity status when blocked
        if (onlineStatusEl) {
            onlineStatusEl.style.display = 'none';
        }
        if (feedback) {
            feedback.style.display = 'none';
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
            feedback.style.display = 'block';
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
            const res = await fetch('/api/unrestrict', {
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
            const res = await fetch(`/api/profile/${chatRecipientHandle}`);
            const data = await res.json();
            
            if (data.success && data.user) {
                const user = data.user;
                const photoPath = user.photo ? (user.photo.startsWith('avatars/') ? user.photo : 'uploads/' + user.photo) : 'avatars/default.png';
                
                // Update header with avatar and info
                const headerInfo = document.querySelector('.custom-chat-header-info');
                if (headerInfo) {
                    headerInfo.innerHTML = `
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <img src="${photoPath}" alt="avatar" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover; border: 2px solid white;">
                            <div>
                                <div class="custom-chat-header-name">@${user.handle}</div>
                                <div class="custom-chat-header-status" id="chatRecipientStatus"></div>
                            </div>
                        </div>
                    `;
                }
                
                chatRecipient = user.handle;
                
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
            window.location.href = 'login.html';
            return;
        }
        
        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    console.log('✅ Notification permission granted');
                } else {
                    console.log('⚠️ Notification permission denied');
                }
            });
        }
        
        // Set chatRecipient from chatRecipientHandle
        if (chatRecipientHandle) {
            chatRecipient = chatRecipientHandle;
            loadRecipientProfile();
        }
        
        // Join the chat room for real-time updates
        if (activeChatId && socket) {
            console.log('📡 Joining chat room:', activeChatId);
            socket.emit('joinChat', activeChatId);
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
    });
}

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
            const res = await fetch(`/api/messages/${activeChatId}?currentUser=${chatHandle}`);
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
                    const res = await fetch('/api/profile/' + userHandle);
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
                
                // Create message with modern bubble design
                renderedHtml += `
                    <div class="custom-message ${isSender ? 'custom-message-sent' : 'custom-message-received'}">
                        ${!isSender ? `<div class="custom-message-sender">@${msg.sender}</div>` : ''}
                        <div class="custom-message-bubble" id="msg-${msg._id}" onmouseenter="showQuickReactions('${msg._id}')" onmouseleave="hideQuickReactions('${msg._id}')">
                            ${msg.replyTo && msg.replyTo.sender && msg.replyTo.text ? `
                                <div class="custom-reply-preview" style="margin-bottom: 8px;">
                                    <strong>Reply to @${msg.replyTo.sender}:</strong>
                                    <div style="opacity: 0.8;">${msg.replyTo.text}</div>
                                </div>
                            ` : ''}
                            ${msg.isForwarded ? `
                                <div style="background: ${isSender ? 'rgba(0,0,0,0.1)' : 'rgba(102,126,234,0.1)'}; padding: 8px 10px; border-radius: 8px; margin-bottom: 8px; border-left: 3px solid ${isSender ? 'rgba(255,255,255,0.5)' : '#667eea'};">
                                    <div style="font-size: 0.75rem; color: ${isSender ? 'rgba(255,255,255,0.9)' : '#667eea'}; font-weight: 600; margin-bottom: 4px; display: flex; align-items: center; gap: 4px;">
                                        <span style="font-size: 1rem;">📩</span>
                                        <span>Forwarded message</span>
                                    </div>
                                    ${msg.originalSender ? `<div style="font-size: 0.8rem; color: ${isSender ? 'rgba(255,255,255,0.8)' : '#5568d3'}; font-style: italic; opacity: 0.85;">From: @${msg.originalSender}</div>` : ''}
                                </div>
                            ` : ''}
                            ${msg.audio ? `
                                <div class="audio-message-container">
                                    <div class="audio-message">
                                        <button onclick="toggleAudioPlayback('audio-${msg._id}')" style="background:${isSender ? 'rgba(255,255,255,0.3)' : 'rgba(102,126,234,0.2)'};">
                                            <svg id="play-icon-${msg._id}" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M8 5v14l11-7z"/>
                                            </svg>
                                            <svg id="pause-icon-${msg._id}" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="display:none;">
                                                <path d="M6 4h4v16H6zM14 4h4v16h-4z"/>
                                            </svg>
                                        </button>
                                        <div class="audio-waveform">
                                            <div class="audio-progress" id="progress-${msg._id}" style="width:0%;"></div>
                                        </div>
                                        <span class="audio-duration">${formatDuration(msg.audioDuration || 0)}</span>
                                        <audio id="audio-${msg._id}" src="/${msg.audio}" preload="metadata" style="display:none;"></audio>
                                    </div>
                                    ${reactionsHtml}
                                    <div style="display:flex;align-items:center;justify-content:space-between;margin-top:4px;">
                                        <div class="custom-message-time" style="position:static;">
                                            ${timestamp}${deliveryTick}
                                        </div>
                                        <span class="custom-message-menu" style="position:static;" onclick="event.stopPropagation(); hideQuickReactions('${msg._id}'); window.showMessageMenu('${msg._id}', ${isSender})">⋮</span>
                                    </div>
                                </div>
                            ` : `
                                ${msg.attachments && msg.attachments.length > 0 ? `
                                    <div class="message-attachments" style="margin-bottom:8px;">
                                        ${msg.attachments.map(file => {
                                            const isImage = file.type.startsWith('image/');
                                            const isVideo = file.type.startsWith('video/');
                                            return isImage ? `
                                                <div style="position:relative;border-radius:8px;overflow:hidden;max-width:300px;margin-bottom:4px;">
                                                    <img src="/${file.path}" alt="${file.name}" style="width:100%;display:block;cursor:pointer;" onclick="window.open('/${file.path}', '_blank')" />
                                                    <div style="position:absolute;bottom:0;left:0;right:0;background:rgba(0,0,0,0.6);color:white;padding:4px 8px;font-size:0.75rem;">${file.name}</div>
                                                </div>
                                            ` : isVideo ? `
                                                <div style="position:relative;border-radius:8px;overflow:hidden;max-width:300px;margin-bottom:4px;">
                                                    <video src="/${file.path}" controls style="width:100%;display:block;"></video>
                                                    <div style="position:absolute;bottom:30px;left:0;right:0;background:rgba(0,0,0,0.6);color:white;padding:4px 8px;font-size:0.75rem;">${file.name}</div>
                                                </div>
                                            ` : `
                                                <a href="/${file.path}" download="${file.name}" style="display:flex;align-items:center;gap:8px;padding:8px 12px;background:#f5f5f5;border-radius:8px;text-decoration:none;color:#333;margin-bottom:4px;">
                                                    <span style="font-size:1.5rem;">📎</span>
                                                    <div style="flex:1;">
                                                        <div style="font-weight:600;font-size:0.9rem;">${file.name}</div>
                                                        <div style="font-size:0.75rem;color:#666;">${(file.size / 1024).toFixed(1)} KB</div>
                                                    </div>
                                                    <span style="font-size:1.2rem;">⬇️</span>
                                                </a>
                                            `;
                                        }).join('')}
                                    </div>
                                ` : ''}
                                ${msg.text && msg.text !== '📎 Attachment' ? `<div class="custom-message-text">${
                                    // Clean up old forwarded message format
                                    msg.isForwarded && msg.text.includes('📩 Forwarded from @') 
                                        ? msg.text.replace(/^📩 Forwarded from @[\w_]+\s*\n*\s*/i, '').trim()
                                        : msg.text
                                }</div>` : ''}
                                ${reactionsHtml}
                                <div class="custom-message-time">
                                    ${timestamp}${deliveryTick}
                                </div>
                                <span class="custom-message-menu" onclick="event.stopPropagation(); hideQuickReactions('${msg._id}'); window.showMessageMenu('${msg._id}', ${isSender})">⋮</span>
                            `}
                            <div class="quick-reactions" id="quick-reactions-${msg._id}" style="display:none;position:absolute;bottom:-35px;left:50%;transform:translateX(-50%);background:white;padding:6px 10px;border-radius:20px;box-shadow:0 4px 12px rgba(0,0,0,0.15);z-index:50;">
                                <span onclick="event.stopPropagation(); sendReaction('${msg._id}','❤️')" style="cursor:pointer;font-size:1.3rem;margin:0 4px;transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.3)'" onmouseout="this.style.transform='scale(1)'">❤️</span>
                                <span onclick="event.stopPropagation(); sendReaction('${msg._id}','😂')" style="cursor:pointer;font-size:1.3rem;margin:0 4px;transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.3)'" onmouseout="this.style.transform='scale(1)'">😂</span>
                                <span onclick="event.stopPropagation(); sendReaction('${msg._id}','👍')" style="cursor:pointer;font-size:1.3rem;margin:0 4px;transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.3)'" onmouseout="this.style.transform='scale(1)'">👍</span>
                                <span onclick="event.stopPropagation(); sendReaction('${msg._id}','🙏')" style="cursor:pointer;font-size:1.3rem;margin:0 4px;transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.3)'" onmouseout="this.style.transform='scale(1)'">🙏</span>
                                <span onclick="event.stopPropagation(); sendReaction('${msg._id}','🔥')" style="cursor:pointer;font-size:1.3rem;margin:0 4px;transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.3)'" onmouseout="this.style.transform='scale(1)'">🔥</span>
                                <span onclick="event.stopPropagation(); window.reactToMessage('${msg._id}')" style="cursor:pointer;font-size:1.1rem;margin:0 4px;color:#666;">➕</span>
                            </div>
                        </div>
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
                    const uploadedFiles = await fileHandler.uploadFiles(activeChatId, chatHandle, false);
                    if (!uploadedFiles) {
                        showToast('Failed to upload files');
                        return;
                    }
                    attachments = uploadedFiles;
                }
                
                // Send message with or without attachments
                const response = await fetch(`/api/messages/${activeChatId}`, {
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
            
            const res = await fetch(`/api/messages/${messageId}/react`, {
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
        let msgRes = await fetch(`/api/messages/single/${msgId}`);
        let msgData = await msgRes.json();
        if (!msgData.success || !msgData.message) {
            showToast('Failed to fetch message to forward.');
            return;
        }
        const originalMsg = msgData.message;
        const messageText = originalMsg.text;
        const originalSender = originalMsg.sender;
        
        let chatsRes = await fetch(`/api/chats/${chatHandle}`);
        let chatsData = await chatsRes.json();
        let groupsRes = await fetch(`/api/groups/${chatHandle}`);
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
                    res = await fetch(`/api/messages/${id}`, {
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
                    res = await fetch(`/api/groups/${id}/message`, {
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
        
        // Use cached data if available (instant update)
        if (window.isUserOnline) {
            const isOnline = window.isUserOnline(chatRecipient);
            const statusEl = document.getElementById('chatRecipientStatus');
            if (statusEl) {
                statusEl.textContent = isOnline ? 'Online' : 'Offline';
                statusEl.style.color = isOnline ? '#43ea7c' : 'rgba(255,255,255,0.7)';
                statusEl.style.fontSize = '0.85rem';
                statusEl.style.fontWeight = '500';
            }
            return;
        }
        
        // Fallback to API if cache not available
        fetch('/api/online-users')
            .then(r => r.json())
            .then(data => {
                if (data.success) {
                    const isOnline = data.users.includes(chatRecipient);
                    const statusEl = document.getElementById('chatRecipientStatus');
                    if (statusEl) {
                        statusEl.textContent = isOnline ? 'Online' : 'Offline';
                        statusEl.style.color = isOnline ? '#43ea7c' : 'rgba(255,255,255,0.7)';
                        statusEl.style.fontSize = '0.85rem';
                        statusEl.style.fontWeight = '500';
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
    
    // Update immediately when socket broadcasts online status changes
    socket.on('updateOnline', () => {
        console.log('📡 Online users updated, refreshing status...');
        // Small delay to ensure cache is updated
        setTimeout(updateRecipientStatus, 100);
    });

    // --- Socket Events ---
    // Remove existing listeners to prevent duplicates
    if (!socket) {
        console.error('❌ Socket not initialized! Cannot set up listeners.');
    } else {
        console.log('✅ Setting up socket event listeners...');
        
        socket.off('messageDeleted');
        socket.off('messageReacted');
        socket.off('chat');
        socket.off('messagesDelivered');
        socket.off('typing');
        socket.off('updateOnline');
    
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
        console.log('💬 CHAT EVENT RECEIVED:', data);
        if (data.chatId === activeChatId) {
            console.log('📨 New message received in real-time:', data);
            window.loadMessages();
            
            // Only play sound and show notification if message is from someone else
            console.log('🔍 Message sender:', data.sender, '| Current user:', chatHandle, '| Show notification:', data.sender !== chatHandle);
            if (data.sender !== chatHandle) {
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
                    playNotificationSound();
                    showToast(`💬 ${data.sender}: ${data.message ? data.message.substring(0, 50) : 'New message'}...`);
                }
            } else {
                console.log('✅ Your message sent successfully');
            }
        }
    });
    socket.on('messagesDelivered', (data) => {
        console.log('✅ Messages delivered event:', data);
        if (data.chatId === activeChatId) {
            window.loadMessages();
        }
    });
    let typingTimeout;
    socket.on('typing', (handle) => {
        if (handle === chatRecipient && handle !== chatHandle) {
            feedback.innerHTML = `<p><em>@${handle} is typing...</em></p>`;
            
            // Clear existing timeout
            if (typingTimeout) clearTimeout(typingTimeout);
            
            // Auto-clear after 3 seconds
            typingTimeout = setTimeout(() => {
                feedback.innerHTML = '';
            }, 3000);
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
    
    } // Close the socket check if statement

    // --- Typing Feedback ---
    if (message && !message.dataset.typingListenerAttached) {
        message.dataset.typingListenerAttached = 'true';
        let typingActive = false;
        let typingTimer;
        message.addEventListener('focus', () => { typingActive = true; });
        message.addEventListener('blur', () => {
            typingActive = false;
            feedback.innerHTML = '';
        });
        message.addEventListener('input', () => {
            // Throttle typing events - only emit every 500ms
            if (typingTimer) clearTimeout(typingTimer);
            
            socket.emit('typing', { chatId: activeChatId, handle: chatHandle });
            
            typingTimer = setTimeout(() => {
                // Stop typing indicator after 1 second of no input
                socket.emit('stopTyping', { chatId: activeChatId, handle: chatHandle });
            }, 1000);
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
        const res = await fetch(`/api/messages/single/${msgId}`);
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
        const res = await fetch(`/api/messages/single/${msgId}`);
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
        const res = await fetch(`/api/messages/${msgId}/delete-for-me`, {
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
        const res = await fetch(`/api/messages/${msgId}/delete-for-all`, {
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
        const res = await fetch(`/api/chats/${activeChatId}/clear`, {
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
        const res = await fetch(`/api/chats/${activeChatId}/delete`, {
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

// Video Call Button Handler
document.addEventListener('DOMContentLoaded', () => {
    const videoCallBtn = document.getElementById('videoCallBtn');
    if (videoCallBtn) {
        videoCallBtn.addEventListener('click', () => {
            if (!chatRecipientHandle) {
                showToast('⚠️ Unable to start video call');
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
            
            // DON'T open video window yet - wait for recipient to accept!
            // Window will open when 'callAccepted' event is received
            
            showToast(`📹 Calling ${chatRecipientHandle}... Waiting for answer...`);
        });
    }
    
    // Voice Call Button Handler
    const voiceCallBtn = document.getElementById('voiceCallBtn');
    if (voiceCallBtn) {
        voiceCallBtn.addEventListener('click', () => {
            if (!chatRecipientHandle) {
                showToast('⚠️ Unable to start voice call');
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
            
            // DON'T open call window yet - wait for recipient to accept!
            // Window will open when 'callAccepted' event is received
            
            showToast(`📞 Calling ${chatRecipientHandle}... Waiting for answer...`);
        });
    }
});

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
        fetch('/api/debug/online-users')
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
socket.on('callAccepted', (data) => {
    console.log('✅ Call accepted by recipient:', data);
    const { recipient, roomId, callType } = data;
    
    // Open call window now that recipient accepted
    const windowSize = callType === 'voice' ? 'width=600,height=700' : 'width=1200,height=800';
    window.open(`/video-call.html?room=${roomId}&with=${recipient}&type=${callType}`, '_blank', windowSize);
    
    showToast(`✅ ${recipient} accepted your call!`);
});

// Listen for call declined (caller receives this)
socket.on('callDeclined', (data) => {
    console.log('❌ Call declined by recipient:', data);
    const { recipient, callType } = data;
    showToast(`📵 ${recipient} declined your ${callType} call`);
});