// Helper function for authenticated fetch
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (token) {
        options.headers = options.headers || {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, options);
}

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
    const token = localStorage.getItem('token');
    socket = io({ auth: { token: token } });
    console.log('Socket connected:', socket.id, 'Handle:', chatHandle);
    socket.emit('online', chatHandle);
    console.log('Emitted online event for', chatHandle);
    socket.on('updateOnline', (users) => {
        console.log('Received updateOnline event:', users);
        loadOnlineUsers();
    });
}

async function loadOnlineUsers() {
    const res = await authFetch('/api/online-users');
    const data = await res.json();
    if (data.success) {
        // Fetch user details for each online user
        const userDetails = await Promise.all(
            data.users.filter(u => u !== chatHandle).map(async handle => {
                const res = await authFetch(`/api/profile/${handle}`);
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
                let photoUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.handle)}`;
                if (user.photo) {
                    const photoPath = user.photo;
                    if (photoPath.startsWith('avatars/') || photoPath.startsWith('uploads/')) {
                        photoUrl = `/${photoPath}`;
                    } else {
                        photoUrl = `/uploads/${photoPath}`;
                    }
                }
                
                onlineDiv.innerHTML += `
                    <div onclick="startChatWith('${user.handle}')" class="flex items-center gap-4 p-4 rounded-2xl cursor-pointer transition-all duration-300 hover:transform hover:-translate-y-1" style="background: rgba(0,0,0,0.4); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.1);">
                        <div class="relative">
                            <div class="w-14 h-14 rounded-full bg-cover bg-center border-2 border-primary/30" style="background-image: url('${photoUrl}')"></div>
                            <div class="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-green-500 border-2 border-background-dark"></div>
                        </div>
                        <div class="flex-1">
                            <div class="text-white font-semibold text-lg">${user.name || user.handle}</div>
                            <div class="text-slate-400 text-sm">@${user.handle}</div>
                        </div>
                        <button class="flex h-10 w-10 items-center justify-center rounded-full text-white bg-primary hover:bg-primary/80 transition-colors">
                            <span class="material-symbols-outlined">chat</span>
                        </button>
                    </div>
                `;
            });
        }
    }
}

window.startChatWith = function(otherHandle) {
    authFetch('/api/chat', {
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
