// Show online users and allow starting a chat
const chatHandle = localStorage.getItem('chatHandle');
if (!chatHandle) {
    window.location.href = 'login.html';
}

const onlineDiv = document.getElementById('onlineUsersList');
const emptyState = document.getElementById('emptyState');

// Ensure socket emits 'online' event
let socket;
if (window.io) {
    socket = io();
    console.log('Socket connected:', socket.id, 'Handle:', chatHandle);
    socket.emit('online', chatHandle);
    console.log('Emitted online event for', chatHandle);
    socket.on('updateOnline', (users) => {
        console.log('Received updateOnline event:', users);
        loadOnlineUsers();
    });
}

async function loadOnlineUsers() {
    const res = await fetch('/api/online-users');
    const data = await res.json();
    if (data.success) {
        // Fetch user details for each online user
        const userDetails = await Promise.all(
            data.users.filter(u => u !== chatHandle).map(async handle => {
                const res = await fetch(`/api/profile/${handle}`);
                const user = await res.json();
                return user.success ? user.user : null;
            })
        );
        onlineDiv.innerHTML = '';
        
        const validUsers = userDetails.filter(user => user !== null);
        
        if (validUsers.length === 0) {
            onlineDiv.style.display = 'none';
            emptyState.style.display = 'block';
        } else {
            onlineDiv.style.display = 'flex';
            emptyState.style.display = 'none';
            
            validUsers.forEach(user => {
                // Handle photo path
                let photoPath = user.photo ? (user.photo.startsWith('avatars/') ? user.photo : 'uploads/' + user.photo) : 'avatars/default.png';
                
                onlineDiv.innerHTML += `
                    <div class="custom-list-item" onclick="startChatWith('${user.handle}')" style="cursor: pointer;">
                        <img src="${photoPath}" alt="profile" class="custom-list-item-avatar">
                        <div class="custom-list-item-content">
                            <div class="custom-list-item-title">@${user.handle}</div>
                            <div class="custom-list-item-subtitle">${user.name || 'User'}</div>
                        </div>
                        <div class="custom-list-item-status online"></div>
                    </div>
                `;
            });
        }
    }
}

window.startChatWith = function(otherHandle) {
    fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ participants: [chatHandle, otherHandle] })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            localStorage.setItem('activeChatId', data.chatId);
            window.location.href = 'index.html';
        }
    });
};

loadOnlineUsers();
