// Helper function for authenticated fetch
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (token) {
        options.headers = options.headers || {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, options);
}

// group-chat.js - Group chat UI and admin panel
// Assumes user handle is stored in localStorage.chatHandle

const urlParams = new URLSearchParams(window.location.search);
const groupId = urlParams.get('groupId');
const handle = localStorage.chatHandle;

console.log('Group ID from URL:', groupId);
console.log('User handle:', handle);

// Validate groupId exists
if (!groupId || groupId === 'null' || groupId === 'undefined') {
    console.error('Invalid group ID');
    alert('No group ID provided. Redirecting to groups page.');
    window.location.href = 'groups.html';
}

// Navigation function for group details
function navigateToGroupDetails() {
    window.location.href = `group-details.html?groupId=${groupId}`;
}

let chatWindowContainer, groupAvatar, yourHandle, profileModal, profileModalContent, closeProfileModal, replyPreview;
let replyTo = null;
let group = null;

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', function() {
    chatWindowContainer = document.getElementById('groupChatOutput');
    groupAvatar = document.getElementById('groupAvatar');
    yourHandle = document.getElementById('yourHandle');
    profileModal = document.getElementById('profileModal');
    profileModalContent = document.getElementById('profileModalContent');
    closeProfileModal = document.getElementById('closeProfileModal');
    replyPreview = document.getElementById('replyPreview');
    
    // Initialize file attachment handler for group chat
    if (typeof FileAttachmentHandler !== 'undefined') {
        window.groupFileHandler = new FileAttachmentHandler({
            attachBtnId: 'groupAttachBtn',
            fileInputId: 'groupFileInput',
            previewAreaId: 'groupFilePreviewArea',
            previewContainerId: 'groupFilePreviewContainer',
            clearBtnId: 'groupClearFiles'
        });
    }
    
    // Initialize group video call button
    const groupVideoCallBtn = document.getElementById('groupVideoCallBtn');
    if (groupVideoCallBtn) {
        groupVideoCallBtn.addEventListener('click', () => {
            if (!groupId) {
                showToast('❌ Cannot start video call: Group ID missing');
                return;
            }
            // Use group ID as room ID for group video calls
            const roomId = `group-${groupId}`;
            const groupName = group ? group.name : 'Group';
            window.open(`/video-call.html?room=${roomId}&with=${groupName}`, '_blank', 'width=1200,height=800');
            showToast(`📹 Starting group video call for ${groupName}...`);
        });
    }
    
    if (!chatWindowContainer) {
        console.error('chatWindowContainer not found!');
        return;
    }
    
    // Initialize
    fetchGroup();
    fetchMessages();
    
    // Setup WebSocket for real-time updates (replaces polling)
    setupWebSocket();
    
    // Setup message sending form
    const sendMsgForm = document.getElementById('groupChatForm');
    const msgInput = document.getElementById('groupChatInput');
    if (sendMsgForm && msgInput && !sendMsgForm.dataset.listenerAttached) {
        sendMsgForm.dataset.listenerAttached = 'true';
        sendMsgForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const text = msgInput.value.trim();
            
            // Check if we have files or text
            const hasFiles = window.groupFileHandler && window.groupFileHandler.hasFiles();
            if (!text && !hasFiles) {
                console.log('No text or files to send');
                return;
            }
            
            if (!groupId || groupId === 'null' || groupId === 'undefined') {
                console.error('Invalid group ID at message send');
                alert('Invalid group ID. Please refresh and try again.');
                return;
            }
            
            console.log('Sending message to group:', groupId);
            console.log('Sender:', handle);
            console.log('Text:', text);
            console.log('Has files:', hasFiles);
            
            // Upload files if any
            let attachments = [];
            if (hasFiles) {
                try {
                    const uploadedFiles = await window.groupFileHandler.uploadFiles(groupId, handle, true);
                    console.log('Files uploaded:', uploadedFiles);
                    if (uploadedFiles && Array.isArray(uploadedFiles)) {
                        attachments = uploadedFiles;
                    }
                } catch (err) {
                    console.error('File upload failed:', err);
                    alert('Failed to upload files: ' + err.message);
                    return;
                }
            }
            
            try {
                const response = await authFetch(`/api/groups/${groupId}/message`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        sender: handle, 
                        text: text || (attachments.length > 0 ? '📎 Attachment' : ''),
                        replyTo: replyTo, 
                        attachments: attachments.length > 0 ? attachments : undefined
                    })
                });
                
                const data = await response.json();
                console.log('Message send response:', data);
                
                if (data.success) {
                    msgInput.value = '';
                    replyTo = null;
                    const replyPreview = document.getElementById('replyPreview');
                    if (replyPreview) replyPreview.style.display = 'none';
                    
                    // Clear file handler after successful send
                    if (window.groupFileHandler) {
                        window.groupFileHandler.clearFiles();
                    }
                    
                    // Refresh messages
                    await fetchMessages();
                } else {
                    console.error('Failed to send message:', data.message);
                    alert(data.message || 'Failed to send message.');
                }
            } catch (err) {
                console.error('Error sending message:', err);
                alert('Error sending message: ' + err.message);
            }
        });
        console.log('Group chat form listener attached');
    }
    
    if (closeProfileModal) closeProfileModal.onclick = () => { profileModal.style.display = 'none'; };
    window.onclick = function(event) {
        if (event.target === profileModal) profileModal.style.display = 'none';
    };
});

// Setup WebSocket for real-time group messages
function setupWebSocket() {
    const socketServer = (typeof TUNNEL_URL !== 'undefined' && TUNNEL_URL) ? TUNNEL_URL : 'http://localhost:4000';
    const token = localStorage.getItem('token');
    const socket = io(socketServer, { auth: { token: token } });
    
    // Register user as online
    socket.on('connect', () => {
        console.log('Group chat: Socket connected, registering user as online');
        socket.emit('online', chatHandle);
        // Join the group room
        socket.emit('joinRoom', groupId);
    });
    
    socket.on('reconnect', () => {
        console.log('Group chat: Socket reconnected, re-registering user');
        socket.emit('online', chatHandle);
        socket.emit('joinRoom', groupId);
    });
    
    // Listen for new group messages
    socket.on('groupMessage', (data) => {
        if (data.groupId === groupId) {
            // Append new message without refetching all
            fetchMessages();
        }
    });
    
    socket.on('connect', () => {
        console.log('WebSocket connected for group:', groupId);
    });
    
    socket.on('disconnect', () => {
        console.log('WebSocket disconnected');
    });
}

function fetchGroup() {
    authFetch(`/api/groups/${handle}`)
        .then(res => res.json())
        .then(data => {
            group = (data.groups || []).find(g => g._id === groupId);
            if (!group) {
                chatWindowContainer.innerHTML = '<div style="padding:32px;text-align:center;">Group Not Found</div>';
                return;
            }
        });
}

function fetchMessages() {
    authFetch(`/api/groups/${groupId}/messages?limit=50`)
        .then(res => res.json())
        .then(data => {
            renderChatWindow(data.messages || []);
            
            // Mark this group as seen (for unread indicator)
            if (groupId) {
                localStorage.setItem(`lastSeen_group_${groupId}`, new Date().toISOString());
            }
        });
}

function renderChatWindow(messages) {
    if (!messages || messages.length === 0) {
        chatWindowContainer.innerHTML = '<p style="text-align:center;color:#999;padding:20px;">No messages yet.</p>';
        return;
    }
    
    chatWindowContainer.innerHTML = messages.map(m => {
        const isSender = m.sender === handle;
        let replyHtml = '';
        if (m.replyTo && m.replyTo.sender && m.replyTo.text) {
            replyHtml = `<div class='custom-reply-preview' style='background:#f5f5f5;padding:6px 10px;border-left:3px solid #667eea;margin-bottom:6px;border-radius:4px;'>` +
                `<strong style='color:#667eea;font-size:0.85em;'>Reply to ${m.replyTo.sender}:</strong> <span style='color:#666;font-size:0.9em;'>${m.replyTo.text}</span></div>`;
        }
        return `<div class='custom-message ${isSender ? 'custom-message-sent' : 'custom-message-received'}' style='margin:6px 12px;display:flex;${isSender ? 'justify-content:flex-end;' : 'justify-content:flex-start;'}'>` +
            `<div id='msg-${m._id}' style='display:inline-block;max-width:75%;min-width:120px;padding:8px 12px;border-radius:16px;background:${isSender ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : '#ffffff'};color:${isSender ? '#fff' : '#333'};box-shadow:0 1px 2px rgba(0,0,0,0.1);position:relative;'>` +
            `<div style='font-weight:600;font-size:0.8em;margin-bottom:2px;color:${isSender ? 'rgba(255,255,255,0.9)' : '#667eea'};cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' onclick='showProfileModal("${m.sender}")'>${m.sender}</div>` +
            replyHtml +
            (m.audio ? `
                <div class="audio-message-container">
                    <div class="audio-message">
                        <button onclick="toggleAudioPlayback('audio-${m._id}')" style="background:${isSender ? 'rgba(255,255,255,0.3)' : 'rgba(102,126,234,0.2)'};">
                            <svg id="play-icon-${m._id}" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M8 5v14l11-7z"/>
                            </svg>
                            <svg id="pause-icon-${m._id}" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="display:none;">
                                <path d="M6 4h4v16H6zM14 4h4v16h-4z"/>
                            </svg>
                        </button>
                        <div class="audio-waveform">
                            <div class="audio-progress" id="progress-${m._id}" style="width:0%;"></div>
                        </div>
                        <span class="audio-duration">${formatDuration(m.audioDuration || 0)}</span>
                        <audio id="audio-${m._id}" src="/${m.audio}" preload="metadata" style="display:none;"></audio>
                    </div>
                    <div style='display:flex;align-items:center;justify-content:space-between;margin-top:4px;'>
                        <span style='font-size:0.7em;color:${isSender ? 'rgba(255,255,255,0.8)' : '#999'};'>${new Date(m.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        <span onclick='showMessageMenu("${m._id}", ${isSender})' style='font-size:1.2em;color:${isSender ? 'rgba(255,255,255,0.7)' : '#999'};cursor:pointer;margin-left:8px;line-height:1;'>⋮</span>
                    </div>
                </div>
            ` : `
                ${m.attachments && m.attachments.length > 0 ? `
                    <div class="message-attachments" style="margin-bottom:8px;">
                        ${m.attachments.map(file => {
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
                                <a href="/${file.path}" download="${file.name}" style="display:flex;align-items:center;gap:8px;padding:8px 12px;background:${isSender ? 'rgba(255,255,255,0.2)' : '#f5f5f5'};border-radius:8px;text-decoration:none;color:${isSender ? '#fff' : '#333'};margin-bottom:4px;">
                                    <span style="font-size:1.5rem;">📎</span>
                                    <div style="flex:1;">
                                        <div style="font-weight:600;font-size:0.9rem;">${file.name}</div>
                                        <div style="font-size:0.75rem;color:${isSender ? 'rgba(255,255,255,0.8)' : '#666'};">${(file.size / 1024).toFixed(1)} KB</div>
                                    </div>
                                    <span style="font-size:1.2rem;">⬇️</span>
                                </a>
                            `;
                        }).join('')}
                    </div>
                ` : ''}
                ${m.text ? `<div class='msg-text-${m._id}' style='font-size:0.95em;word-wrap:break-word;line-height:1.4;margin:4px 0;'>${m.text}</div>` : ''}
                <div style='display:flex;align-items:center;justify-content:space-between;margin-top:4px;'>
                    <span style='font-size:0.7em;color:${isSender ? 'rgba(255,255,255,0.8)' : '#999'};'>${new Date(m.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    <span onclick='showMessageMenu("${m._id}", ${isSender})' style='font-size:1.2em;color:${isSender ? 'rgba(255,255,255,0.7)' : '#999'};cursor:pointer;margin-left:8px;line-height:1;'>⋮</span>
                </div>
            `) +
            `</div>` +
        `</div>`;
    }).join('');

    // Message form is now handled separately - removed duplicate listener
}

// Reply logic
window.replyToMessage = function(msgId, sender, text) {
    replyTo = { msgId, sender, text };
    replyPreview.style.display = 'block';
    replyPreview.innerHTML = `<b>Replying to ${sender}:</b> <span style='color:#555;'>${text}</span> <span style='float:right;cursor:pointer;color:#e53935;font-weight:700;' onclick='cancelReply()'>&times;</span>`;
    msgInput.focus();
};
window.cancelReply = function() {
    replyTo = null;
    replyPreview.style.display = 'none';
};

// (Removed duplicate sendMsgForm event listener. Now attached after rendering the chat window.)
// Profile modal logic
window.showProfileModal = async function(userHandle) {
    profileModal.style.display = 'flex';
    profileModalContent.innerHTML = '<div style="padding:24px 0;">Loading...</div>';
    const res = await authFetch('/api/profile/' + userHandle);
    const data = await res.json();
    if (data.success && data.user) {
        const user = data.user;
        let photoPath = user.photo ? (user.photo.startsWith('avatars/') ? user.photo : 'uploads/' + user.photo) : 'avatars/default.png';
        profileModalContent.innerHTML = `
            <img src="${photoPath}" alt="profile" class="profile-photo" style="width:90px;height:90px;object-fit:cover;border-radius:50%;margin-bottom:14px;border:2px solid #6dd5ed;background:#fff;">
            <div style="margin-bottom:10px;"><strong>Name:</strong> ${user.name}</div>
            <div style="margin-bottom:10px;"><strong>Handle:</strong> ${user.handle}</div>
            <div style="margin-bottom:10px;"><strong>Email:</strong> ${user.email}</div>
            <div style="margin-bottom:10px;"><strong>Date of Birth:</strong> ${user.dob}</div>
            <div style="margin-bottom:10px;"><strong>Gender:</strong> ${user.gender}</div>
            <button onclick=\"window.location.href='profile-update.html'\" style='margin-top:12px;padding:8px 0;width:100%;background:#2193b0;color:#fff;border:none;border-radius:8px;font-weight:700;'>Edit Profile</button>
        `;
    } else {
        profileModalContent.innerHTML = '<div style="padding:24px 0;">User not found.</div>';
    }
};
if (closeProfileModal) closeProfileModal.onclick = () => { profileModal.style.display = 'none'; };
window.onclick = function(event) {
    if (event.target === profileModal) profileModal.style.display = 'none';
};

// Message menu functions
window.showMessageMenu = function(msgId, isSender) {
    const existingMenu = document.getElementById('message-context-menu');
    if (existingMenu) existingMenu.remove();
    
    const menu = document.createElement('div');
    menu.id = 'message-context-menu';
    menu.style.position = 'fixed';
    menu.style.background = 'white';
    menu.style.borderRadius = '12px';
    menu.style.boxShadow = '0 4px 24px rgba(0,0,0,0.15)';
    menu.style.padding = '8px 0';
    menu.style.zIndex = '10000';
    menu.style.minWidth = '200px';
    
    const menuItems = [
        { label: 'Reply', icon: '↩️', action: () => { replyToMessageById(msgId); menu.remove(); } },
        { label: 'Copy', icon: '📋', action: () => { copyMessageText(msgId); menu.remove(); } },
        { label: 'divider' },
    ];
    
    if (isSender) {
        menuItems.push({ label: 'Delete message', icon: '🗑️', action: () => { deleteMessage(msgId); menu.remove(); }, danger: true });
    }
    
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
        if (item.danger) menuItem.style.color = '#e53935';
        menuItem.innerHTML = `<span>${item.icon}</span><span>${item.label}</span>`;
        menuItem.onmouseover = () => menuItem.style.background = item.danger ? '#ffebee' : '#f5f5f5';
        menuItem.onmouseout = () => menuItem.style.background = 'transparent';
        menuItem.onclick = item.action;
        menu.appendChild(menuItem);
    });
    
    document.body.appendChild(menu);
    
    const msgElement = document.getElementById('msg-' + msgId);
    if (msgElement) {
        const msgRect = msgElement.getBoundingClientRect();
        setTimeout(() => {
            const menuHeight = menu.offsetHeight;
            const menuWidth = menu.offsetWidth;

            let top = msgRect.top + window.scrollY;
            let left = msgRect.right + 10 + window.scrollX;

            if (top + menuHeight > window.scrollY + window.innerHeight) {
                top = Math.min(msgRect.bottom - menuHeight, window.scrollY + window.innerHeight - menuHeight - 10);
            }

            if (left + menuWidth > window.scrollX + window.innerWidth) {
                left = msgRect.left - menuWidth - 10 + window.scrollX;
            }

            top = Math.max(window.scrollY + 8, Math.min(top, window.scrollY + window.innerHeight - menuHeight - 8));
            left = Math.max(window.scrollX + 8, Math.min(left, window.scrollX + window.innerWidth - menuWidth - 8));

            menu.style.top = top + 'px';
            menu.style.left = left + 'px';
        }, 0);
    }
    
    document.addEventListener('click', function closeMenu(e) {
        if (!menu.contains(e.target)) {
            menu.remove();
            document.removeEventListener('click', closeMenu);
        }
    });
};

function replyToMessageById(msgId) {
    // Find message in current messages
    authFetch(`/api/groups/${groupId}/messages`)
        .then(res => res.json())
        .then(data => {
            const msg = data.messages.find(m => m._id === msgId);
            if (msg) {
                window.replyToMessage(msgId, msg.sender, msg.text);
            }
        });
}

function copyMessageText(msgId) {
    const textElement = document.querySelector('.msg-text-' + msgId);
    if (textElement) {
        navigator.clipboard.writeText(textElement.textContent).then(() => {
            alert('Message copied to clipboard!');
        });
    }
}

function deleteMessage(msgId) {
    if (confirm('Delete this message for everyone?')) {
        authFetch(`/api/groups/${groupId}/messages/${msgId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sender: handle })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                fetchMessages();
            } else {
                alert(data.message || 'Failed to delete message');
            }
        })
        .catch(err => console.error('Error deleting message:', err));
    }
}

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

