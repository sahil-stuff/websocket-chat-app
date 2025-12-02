// Fetch and display chat threads for the logged-in user
const chatHandle = localStorage.getItem('chatHandle');
if (!chatHandle) {
    window.location.href = 'login.html';
}


const chatListDiv = document.getElementById('chatList');
const groupChatsSection = document.getElementById('groupChatsSection');


async function loadChats() {
    // Use bulk endpoint - MUCH FASTER! (reduces 20+ requests to 1)
    const res = await fetch(`/api/chats-with-details/${chatHandle}`);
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
            
            // Unread indicator styling
            const unreadBadge = isUnread ? `<div style="position:absolute;right:18px;bottom:14px;width:10px;height:10px;border-radius:50%;background:#25d366;box-shadow:0 0 8px rgba(37,211,102,0.6);"></div>` : '';
            const chatBg = isUnread ? '#f0f9ff' : '#fff';
            const msgWeight = isUnread ? '600' : '400';
            const msgColor = isUnread ? '#222' : '#888';
            
            chatListDiv.innerHTML += `
                <div style="display:flex;align-items:center;gap:16px;margin-bottom:18px;padding:14px 0 14px 0;border-radius:18px;background:${chatBg};box-shadow:0 2px 12px rgba(33,147,176,0.10);cursor:pointer;position:relative;transition:box-shadow 0.2s;" onclick="openChat('${chat._id}')" onmouseover="this.style.boxShadow='0 4px 24px rgba(33,147,176,0.18)'" onmouseout="this.style.boxShadow='0 2px 12px rgba(33,147,176,0.10)'">
                    <img src="${otherPhoto}" alt="profile" style="width:56px;height:56px;border-radius:50%;object-fit:cover;margin-left:10px;box-shadow:0 2px 8px #2193b033;">
                    <div style="display:flex;flex-direction:column;justify-content:center;min-width:0;flex:1;text-align:left;">
                        <div style="font-weight:700;color:#222;font-size:1.15rem;line-height:1.1;">${others[0]}</div>
                        <div style="color:${msgColor};font-size:0.99rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px;margin-top:2px;font-weight:${msgWeight};">${lastMsg ? lastMsg : '<span style=\'color:#ccc;\'>No messages yet</span>'}</div>
                    </div>
                    <div style="position:absolute;right:18px;top:50%;transform:translateY(-50%);color:#888;font-size:0.97rem;font-weight:500;">${lastTime}</div>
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
            
            // Unread indicator styling
            const unreadBadge = isUnread ? `<div style="position:absolute;right:18px;bottom:14px;width:10px;height:10px;border-radius:50%;background:#25d366;box-shadow:0 0 8px rgba(37,211,102,0.6);"></div>` : '';
            const chatBg = isUnread ? '#f0f9ff' : '#fff';
            const msgWeight = isUnread ? '600' : '400';
            const msgColor = isUnread ? '#222' : '#888';
            
            groupChatsSection.innerHTML += `
                <div style="display:flex;align-items:center;gap:16px;margin-bottom:18px;padding:14px 0 14px 0;border-radius:18px;background:${chatBg};box-shadow:0 2px 12px rgba(33,147,176,0.10);cursor:pointer;position:relative;transition:box-shadow 0.2s;" onclick="openGroupChat('${group._id}')" onmouseover="this.style.boxShadow='0 4px 24px rgba(33,147,176,0.18)'" onmouseout="this.style.boxShadow='0 2px 12px rgba(33,147,176,0.10)'">
                    <img src="${groupIcon}" alt="group" style="width:56px;height:56px;border-radius:50%;object-fit:cover;margin-left:10px;box-shadow:0 2px 8px #2193b033;">
                    <div style="display:flex;flex-direction:column;justify-content:center;min-width:0;flex:1;text-align:left;">
                        <div style="font-weight:700;color:#222;font-size:1.15rem;line-height:1.1;">${group.name}</div>
                        <div style="color:${msgColor};font-size:0.99rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px;margin-top:2px;font-weight:${msgWeight};">${lastMsg ? lastMsg : '<span style=\'color:#ccc;\'>No messages yet</span>'}</div>
                    </div>
                    <div style="position:absolute;right:18px;top:50%;transform:translateY(-50%);color:#888;font-size:0.97rem;font-weight:500;">${lastTime}</div>
                    ${unreadBadge}
                </div>
            `;
        }
    }
}

window.openChat = function(chatId) {
    // Find the chat object and set the recipient handle
    const chatList = JSON.parse(localStorage.getItem('chatListCache') || '[]');
    let chatObj = chatList.find(c => c._id === chatId);
    let chatHandle = localStorage.getItem('chatHandle');
    let recipient = '';
    if (chatObj && chatObj.participants) {
        recipient = chatObj.participants.find(h => h !== chatHandle);
    }
    if (!recipient) {
        // fallback: try to get from last loaded chats
        recipient = chatId; // fallback, not ideal
    }
    localStorage.setItem('chatRecipientHandle', recipient);
    localStorage.setItem('chatRecipient', recipient);
    localStorage.setItem('activeChatId', chatId);
    window.location.href = 'chat.html';
};

window.openGroupChat = function(groupId) {
    window.location.href = `group-chat.html?groupId=${groupId}`;
};

loadChats();

// Real-time updates using Socket.IO
if (typeof io !== 'undefined') {
    const socket = io();
    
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
