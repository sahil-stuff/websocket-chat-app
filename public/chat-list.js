// Fetch and display chat threads for the logged-in user
const chatHandle = localStorage.getItem('chatHandle');
if (!chatHandle) {
    window.location.href = 'login.html';
}


const chatListDiv = document.getElementById('chatList');
const groupChatsSection = document.getElementById('groupChatsSection');


async function loadChats() {
    // Load private chats
    const res = await fetch(`/api/chats/${chatHandle}`);
    const data = await res.json();
    chatListDiv.innerHTML = '';
    if (data.success && data.chats.length > 0) {
        // Cache chat list for openChat lookup
        localStorage.setItem('chatListCache', JSON.stringify(data.chats));
        for (const chat of data.chats) {
            const others = chat.participants.filter(h => h !== chatHandle);
            // Fetch last message for this chat
            let lastMsg = '';
            let lastTime = '';
            let lastSender = '';
            let lastPhoto = '';
            try {
                const msgRes = await fetch(`/api/messages/${chat._id}`);
                const msgData = await msgRes.json();
                if (msgData.success && msgData.messages.length > 0) {
                    const last = msgData.messages[msgData.messages.length - 1];
                    // Clean up forwarded message text
                    let msgText = last.text || '';
                    if (last.isForwarded && msgText.includes('📩 Forwarded from @')) {
                        msgText = msgText.replace(/^📩 Forwarded from @[\w_]+\s*\n*\s*/i, '').trim();
                    }
                    lastMsg = last.isForwarded ? `📩 ${msgText}` : msgText;
                    lastTime = last.createdAt ? new Date(last.createdAt).toLocaleString([], { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }) : '';
                    lastSender = last.sender;
                    lastPhoto = last.photo ? `/uploads/${last.photo}` : `https://ui-avatars.com/api/?name=${encodeURIComponent(last.sender)}`;
                }
            } catch {}
            // Get profile photo of other user
            let otherPhoto = '';
            try {
                const userRes = await fetch(`/api/profile/${others[0]}`);
                const userData = await userRes.json();
                if (userData.success && userData.user && userData.user.photo) {
                    // Check if photo path already includes avatars/ or uploads/
                    const photoPath = userData.user.photo;
                    if (photoPath.startsWith('avatars/') || photoPath.startsWith('uploads/')) {
                        otherPhoto = `/${photoPath}`;
                    } else {
                        otherPhoto = `/uploads/${photoPath}`;
                    }
                } else {
                    otherPhoto = `https://ui-avatars.com/api/?name=${encodeURIComponent(others[0])}`;
                }
            } catch {
                otherPhoto = `https://ui-avatars.com/api/?name=${encodeURIComponent(others[0])}`;
            }
            chatListDiv.innerHTML += `
                <div style="display:flex;align-items:center;gap:16px;margin-bottom:18px;padding:14px 0 14px 0;border-radius:18px;background:#fff;box-shadow:0 2px 12px rgba(33,147,176,0.10);cursor:pointer;position:relative;transition:box-shadow 0.2s;" onclick="openChat('${chat._id}')" onmouseover="this.style.boxShadow='0 4px 24px rgba(33,147,176,0.18)'" onmouseout="this.style.boxShadow='0 2px 12px rgba(33,147,176,0.10)'">
                    <img src="${otherPhoto}" alt="profile" style="width:56px;height:56px;border-radius:50%;object-fit:cover;margin-left:10px;box-shadow:0 2px 8px #2193b033;">
                    <div style="display:flex;flex-direction:column;justify-content:center;min-width:0;flex:1;text-align:left;">
                        <div style="font-weight:700;color:#222;font-size:1.15rem;line-height:1.1;">${others[0]}</div>
                        <div style="color:#888;font-size:0.99rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px;margin-top:2px;font-weight:400;">${lastMsg ? lastMsg : '<span style=\'color:#ccc;\'>No messages yet</span>'}</div>
                    </div>
                    <div style="position:absolute;right:18px;top:50%;transform:translateY(-50%);color:#888;font-size:0.97rem;font-weight:500;">${lastTime}</div>
                </div>
            `;
        }
    } else {
        chatListDiv.innerHTML = '<p>No chats available. Start a new chat!</p>';
    }

    // Load group chats
    const groupRes = await fetch(`/api/groups/${chatHandle}`);
    const groupData = await groupRes.json();
    groupChatsSection.innerHTML = '';
    if (groupData.success && groupData.groups && groupData.groups.length > 0) {
        groupChatsSection.innerHTML += `<div style="height:1px;background:#e3eafc;margin:18px 0 18px 0;"></div>`;
        groupChatsSection.innerHTML += `<div style="text-align:left;color:#128c7e;font-weight:700;font-size:1.08rem;margin-bottom:10px;">Group Chats</div>`;
        for (const group of groupData.groups) {
            let lastMsg = '';
            let lastTime = '';
            try {
                const msgRes = await fetch(`/api/groups/${group._id}/messages`);
                const msgData = await msgRes.json();
                if (msgData.success && msgData.messages.length > 0) {
                    const last = msgData.messages[msgData.messages.length - 1];
                    // Clean up forwarded message text
                    let msgText = last.text || '';
                    if (last.isForwarded && msgText.includes('📩 Forwarded from @')) {
                        msgText = msgText.replace(/^📩 Forwarded from @[\w_]+\s*\n*\s*/i, '').trim();
                    }
                    lastMsg = last.isForwarded ? `📩 ${msgText}` : msgText;
                    lastTime = last.createdAt ? new Date(last.createdAt).toLocaleString([], { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }) : '';
                }
            } catch {}
            let groupIcon = group.icon ? (group.icon.startsWith('avatars/') ? group.icon : 'uploads/' + group.icon) : 'avatars/group.png';
            groupChatsSection.innerHTML += `
                <div style="display:flex;align-items:center;gap:16px;margin-bottom:18px;padding:14px 0 14px 0;border-radius:18px;background:#fff;box-shadow:0 2px 12px rgba(33,147,176,0.10);cursor:pointer;position:relative;transition:box-shadow 0.2s;" onclick="openGroupChat('${group._id}')" onmouseover="this.style.boxShadow='0 4px 24px rgba(33,147,176,0.18)'" onmouseout="this.style.boxShadow='0 2px 12px rgba(33,147,176,0.10)'">
                    <img src="${groupIcon}" alt="group" style="width:56px;height:56px;border-radius:50%;object-fit:cover;margin-left:10px;box-shadow:0 2px 8px #2193b033;">
                    <div style="display:flex;flex-direction:column;justify-content:center;min-width:0;flex:1;text-align:left;">
                        <div style="font-weight:700;color:#222;font-size:1.15rem;line-height:1.1;">${group.name}</div>
                        <div style="color:#888;font-size:0.99rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px;margin-top:2px;font-weight:400;">${lastMsg ? lastMsg : '<span style=\'color:#ccc;\'>No messages yet</span>'}</div>
                    </div>
                    <div style="position:absolute;right:18px;top:50%;transform:translateY(-50%);color:#888;font-size:0.97rem;font-weight:500;">${lastTime}</div>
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
