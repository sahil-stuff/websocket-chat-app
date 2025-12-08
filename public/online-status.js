// Track online status for any logged-in user on any page
(function() {
    const chatHandle = localStorage.getItem('chatHandle');
    if (chatHandle && window.io) {
        // Wait a bit for other scripts to initialize socket
        setTimeout(() => {
            // Reuse existing socket instead of creating a new one
            if (!window._globalSocket) {
                if (window.socket) {
                    window._globalSocket = window.socket;
                    console.log('Online-status: Reusing existing window.socket');
                } else if (window.chatSocket) {
                    window._globalSocket = window.chatSocket;
                    console.log('Online-status: Reusing existing window.chatSocket');
                } else {
                    const token = localStorage.getItem('token');
                    window._globalSocket = io({ auth: { token: token } });
                    window.socket = window._globalSocket;
                    window.chatSocket = window._globalSocket;
                    console.log('Online-status: Created new socket');
                }
                
                // ALWAYS emit 'online' event to ensure user is registered
                console.log('Online-status: Emitting online event for', chatHandle);
                window._globalSocket.emit('online', chatHandle);
                
                // Re-emit on reconnect
                window._globalSocket.on('reconnect', () => {
                    console.log('Online-status: Reconnected, re-emitting online event');
                    window._globalSocket.emit('online', chatHandle);
                });
            } else {
                // Socket already exists, still emit online event
                console.log('Online-status: Global socket exists, emitting online event');
                window._globalSocket.emit('online', chatHandle);
            }
            
            // Cache online users for 2 seconds (faster updates)
            if (!window._onlineUsersCache) {
                window._onlineUsersCache = {
                    users: [],
                    timestamp: 0,
                    duration: 2000
                };
            }
            
            window._globalSocket.on('updateOnline', users => {
                console.log('Global updateOnline:', users);
                // Update cache immediately when socket updates
                window._onlineUsersCache = {
                    users: users,
                    timestamp: Date.now(),
                    duration: 2000
                };
            });
            
            // Helper function to check if user is online (with caching)
            window.isUserOnline = function(handle) {
                if (window._onlineUsersCache && window._onlineUsersCache.users) {
                    return window._onlineUsersCache.users.includes(handle);
                }
                return false;
            };
            
            // Helper function to get all online users (with caching)
            window.getOnlineUsers = function() {
                const now = Date.now();
                const cache = window._onlineUsersCache;
                
                // Return cached data if valid
                if (cache && (now - cache.timestamp < cache.duration)) {
                    return Promise.resolve(cache.users);
                }
                
                // Fetch from API if cache expired
                const token = localStorage.getItem('token');
                return fetch('/api/online-users', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                })
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            window._onlineUsersCache = {
                                users: data.users,
                                timestamp: now,
                                duration: 2000
                            };
                            return data.users;
                        }
                        return [];
                    })
                    .catch(() => []);
            };
        }, 100); // Small delay to let other scripts initialize
    }
})();
