// Helper function for authenticated fetch
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (token) {
        options.headers = options.headers || {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, options);
}

// Fetch and display chat threads for the logged-in user
const chatHandle = localStorage.getItem('chatHandle');
if (!chatHandle) {
    window.location.href = 'login.html';
}


const chatListDiv = document.getElementById('chatList');
const groupChatsSection = document.getElementById('groupChatsSection');

// Load current user info in header
async function loadCurrentUserInfo() {
    try {
        const response = await authFetch(`/api/profile/${chatHandle}`);
        const data = await response.json();
        
        if (data.success && data.user) {
            const user = data.user;
            const userNameEl = document.getElementById('currentUserName');
            const userAvatarEl = document.getElementById('currentUserAvatar');
            const statusIndicatorEl = document.getElementById('currentUserStatusIndicator');
            
            if (userNameEl) {
                userNameEl.textContent = user.name || user.handle;
            }
            
            if (userAvatarEl) {
                let photoUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.handle)}`;
                if (user.photo) {
                    const photoPath = user.photo;
                    if (photoPath.startsWith('avatars/') || photoPath.startsWith('uploads/')) {
                        photoUrl = `/${photoPath}`;
                    } else {
                        photoUrl = `/uploads/${photoPath}`;
                    }
                }
                userAvatarEl.style.backgroundImage = `url('${photoUrl}')`;
            }
            
            // Check online status
            if (statusIndicatorEl) {
                try {
                    const statusResponse = await authFetch(`/api/user-status/${chatHandle}`);
                    const statusData = await statusResponse.json();
                    if (statusData.isOnline) {
                        statusIndicatorEl.className = 'absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-background-dark bg-green-500';
                    } else {
                        statusIndicatorEl.className = 'absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-background-dark bg-gray-500';
                    }
                } catch (err) {
                    console.error('Failed to check online status:', err);
                }
            }
        }
    } catch (error) {
        console.error('Failed to load current user info:', error);
        const userNameEl = document.getElementById('currentUserName');
        if (userNameEl) {
            userNameEl.textContent = chatHandle;
        }
    }
}

loadCurrentUserInfo();

async function loadChats() {
    // Use bulk endpoint - MUCH FASTER! (reduces 20+ requests to 1)
    const res = await authFetch(`/api/chats-with-details/${chatHandle}`);
    const data = await res.json();
    
    chatListDiv.innerHTML = '';
    
    if (data.success && data.chats.length > 0) {
        // Cache chat list for openChat lookup
        localStorage.setItem('chatListCache', JSON.stringify(data.chats));
        
        for (const chat of data.chats) {
            const others = chat.participants.filter(h => h !== chatHandle);
            const otherHandle = others[0];
            
            // Get last message from pre-fetched data
            const lastMessage = data.chatMessages[chat._id];
            let lastMsg = '';
            let lastTime = '';
            let isUnread = false;
            
            if (lastMessage) {
                let msgText = lastMessage.text || '';
                if (lastMessage.audio) msgText = '🎤 Voice message';
                if (lastMessage.photo) msgText = '📷 Photo';
                if (lastMessage.isForwarded && msgText.includes('📩 Forwarded from @')) {
                    msgText = msgText.replace(/^📩 Forwarded from @[\w_]+\s*\n*\s*/i, '').trim();
                }
                lastMsg = lastMessage.isForwarded ? `📩 ${msgText}` : msgText;
                lastTime = lastMessage.createdAt ? new Date(lastMessage.createdAt).toLocaleString([], { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }) : '';
                
                // Check if message is unread (from someone else and not seen yet)
                const lastSeenKey = `lastSeen_${chat._id}`;
                const lastSeenTime = localStorage.getItem(lastSeenKey);
                if (lastMessage.sender !== chatHandle && (!lastSeenTime || new Date(lastMessage.createdAt) > new Date(lastSeenTime))) {
                    isUnread = true;
                }
            }
            
            // Get profile photo from pre-fetched user data
            const otherUser = data.users[otherHandle];
            let otherPhoto = `https://ui-avatars.com/api/?name=${encodeURIComponent(otherHandle)}`;
            
            if (otherUser && otherUser.photo) {
                const photoPath = otherUser.photo;
                if (photoPath.startsWith('avatars/') || photoPath.startsWith('uploads/')) {
                    otherPhoto = `/${photoPath}`;
                } else {
                    otherPhoto = `/uploads/${photoPath}`;
                }
            }
            
            // Unread indicator styling with glassmorphism
            const unreadBadge = isUnread ? `<div style="position:absolute;right:18px;bottom:14px;width:10px;height:10px;border-radius:50%;background:#25d366;box-shadow:0 0 8px rgba(37,211,102,0.6);"></div>` : '';
            const chatBg = isUnread ? 'rgba(13, 89, 242, 0.08)' : 'rgba(0, 0, 0, 0.4)';
            const msgWeight = isUnread ? '600' : '400';
            const msgColor = isUnread ? '#fff' : '#90a4cb';
            const nameColor = '#fff';
            
            chatListDiv.innerHTML += `
                <div style="display:flex;align-items:center;gap:16px;margin-bottom:12px;padding:14px 12px;border-radius:16px;background:${chatBg};backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,0.1);box-shadow:0 4px 12px rgba(0,0,0,0.2);cursor:pointer;position:relative;transition:all 0.2s;" onclick="openChat('${chat._id}')" onmouseover="this.style.background='rgba(0,0,0,0.5)';this.style.transform='translateY(-2px)'" onmouseout="this.style.background='${chatBg}';this.style.transform='translateY(0)'">
                    <img src="${otherPhoto}" alt="profile" style="width:52px;height:52px;border-radius:50%;object-fit:cover;box-shadow:0 2px 8px rgba(0,0,0,0.3);">
                    <div style="display:flex;flex-direction:column;justify-content:center;min-width:0;flex:1;text-align:left;">
                        <div style="font-weight:700;color:${nameColor};font-size:1.05rem;line-height:1.2;">${others[0]}</div>
                        <div style="color:${msgColor};font-size:0.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px;margin-top:4px;font-weight:${msgWeight};">${lastMsg ? lastMsg : '<span style=\'color:#555;\'>No messages yet</span>'}</div>
                    </div>
                    <div style="position:absolute;right:12px;top:14px;color:#90a4cb;font-size:0.85rem;font-weight:500;">${lastTime}</div>
                    ${unreadBadge}
                </div>
            `;
        }
    } else {
        chatListDiv.innerHTML = '<p>No chats available. Start a new chat!</p>';
    }

    // Load group chats from bulk data
    groupChatsSection.innerHTML = '';
    if (data.success && data.groups && data.groups.length > 0) {
        groupChatsSection.innerHTML += `<div style="height:1px;background:#e3eafc;margin:18px 0 18px 0;"></div>`;
        groupChatsSection.innerHTML += `<div style="text-align:left;color:#128c7e;font-weight:700;font-size:1.08rem;margin-bottom:10px;">Group Chats</div>`;
        
        for (const group of data.groups) {
            // Get last message from pre-fetched data
            const lastMessage = data.groupMessages[group._id];
            let lastMsg = '';
            let lastTime = '';
            let isUnread = false;
            
            if (lastMessage) {
                let msgText = lastMessage.text || '';
                if (lastMessage.audio) msgText = '🎤 Voice message';
                if (lastMessage.photo) msgText = '📷 Photo';
                if (lastMessage.isForwarded && msgText.includes('📩 Forwarded from @')) {
                    msgText = msgText.replace(/^📩 Forwarded from @[\w_]+\s*\n*\s*/i, '').trim();
                }
                lastMsg = lastMessage.isForwarded ? `📩 ${msgText}` : msgText;
                lastTime = lastMessage.createdAt ? new Date(lastMessage.createdAt).toLocaleString([], { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }) : '';
                
                // Check if message is unread (from someone else and not seen yet)
                const lastSeenKey = `lastSeen_group_${group._id}`;
                const lastSeenTime = localStorage.getItem(lastSeenKey);
                if (lastMessage.sender !== chatHandle && (!lastSeenTime || new Date(lastMessage.createdAt) > new Date(lastSeenTime))) {
                    isUnread = true;
                }
            }
            
            let groupIcon = group.icon ? (group.icon.startsWith('avatars/') ? group.icon : 'uploads/' + group.icon) : 'avatars/group.png';
            
            // Unread indicator styling with glassmorphism
            const unreadBadge = isUnread ? `<div style="position:absolute;right:18px;bottom:14px;width:10px;height:10px;border-radius:50%;background:#25d366;box-shadow:0 0 8px rgba(37,211,102,0.6);"></div>` : '';
            const chatBg = 'rgba(0,0,0,0.4)';
            const msgWeight = isUnread ? '600' : '400';
            const msgColor = isUnread ? '#fff' : '#90a4cb';
            const nameColor = '#fff';
            
            groupChatsSection.innerHTML += `
                <div style="display:flex;align-items:center;gap:16px;margin-bottom:18px;padding:14px 0 14px 0;border-radius:18px;background:${chatBg};backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,0.1);box-shadow:0 4px 16px rgba(0,0,0,0.2);cursor:pointer;position:relative;transition:all 0.3s;" onclick="openGroupChat('${group._id}')" onmouseover="this.style.background='rgba(13,89,242,0.3)';this.style.transform='translateY(-2px)'" onmouseout="this.style.background='rgba(0,0,0,0.4)';this.style.transform='translateY(0)'">
                    <img src="${groupIcon}" alt="group" style="width:56px;height:56px;border-radius:50%;object-fit:cover;margin-left:10px;box-shadow:0 2px 8px rgba(0,0,0,0.3);">
                    <div style="display:flex;flex-direction:column;justify-content:center;min-width:0;flex:1;text-align:left;">
                        <div style="font-weight:700;color:${nameColor};font-size:1.15rem;line-height:1.1;">${group.name}</div>
                        <div style="color:${msgColor};font-size:0.99rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px;margin-top:2px;font-weight:${msgWeight};">${lastMsg ? lastMsg : '<span style=\'color:#90a4cb;\'>No messages yet</span>'}</div>
                    </div>
                    <div style="position:absolute;right:18px;top:50%;transform:translateY(-50%);color:#90a4cb;font-size:0.97rem;font-weight:500;">${lastTime}</div>
                    ${unreadBadge}
                </div>
            `;
        }
    }
}

window.openChat = function(chatId) {
    console.log('[openChat] Opening chat:', chatId);
    // Find the chat object and set the recipient handle
    const chatList = JSON.parse(localStorage.getItem('chatListCache') || '[]');
    console.log('[openChat] Chat list cache:', chatList.length, 'chats');
    let chatObj = chatList.find(c => c._id === chatId);
    console.log('[openChat] Found chat object:', chatObj);
    let chatHandle = localStorage.getItem('chatHandle');
    console.log('[openChat] Current user handle:', chatHandle);
    let recipient = '';
    if (chatObj && chatObj.participants) {
        recipient = chatObj.participants.find(h => h !== chatHandle);
        console.log('[openChat] Found recipient:', recipient);
    }
    if (!recipient) {
        console.warn('[openChat] No recipient found! Using fallback');
        // fallback: try to get from last loaded chats
        recipient = chatId; // fallback, not ideal
    }
    localStorage.setItem('chatRecipientHandle', recipient);
    localStorage.setItem('chatRecipient', recipient);
    localStorage.setItem('activeChatId', chatId);
    console.log('[openChat] Set localStorage - activeChatId:', chatId, ', chatRecipientHandle:', recipient);
    console.log('[openChat] Navigating to chat.html...');
    window.location.href = 'chat.html';
};

window.openGroupChat = function(groupId) {
    window.location.href = `group-chat.html?groupId=${groupId}`;
};

loadChats();

// Real-time updates using Socket.IO
if (typeof io !== 'undefined') {
    const token = localStorage.getItem('token');
    const socket = io({ auth: { token: token } });
    
    // Register user as online on connection
    socket.on('connect', () => {
        console.log('Chat list: Socket connected, registering user as online');
        socket.emit('online', chatHandle);
    });
    
    socket.on('reconnect', () => {
        console.log('Chat list: Socket reconnected, re-registering user');
        socket.emit('online', chatHandle);
    });
    
    // Listen for chat list updates from backend
    socket.on('chatListUpdate', (data) => {
        // Only update if this message is for the current user
        if (data.handle === chatHandle) {
            console.log('Chat list update received:', data);
            // Reload the chat list to show the new message
            loadChats();
        }
    });
    
    // Listen for new messages (fallback)
    socket.on('chat', (msg) => {
        console.log('Chat message received:', msg);
        loadChats();
    });
    
    // Listen for new group messages (fallback)
    socket.on('groupMessage', (msg) => {
        console.log('Group message received:', msg);
        loadChats();
    });
}
