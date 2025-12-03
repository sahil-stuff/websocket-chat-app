// Track online status for any logged-in user on any page
(function() {
    const chatHandle = localStorage.getItem('chatHandle');
    if (chatHandle && window.io) {
        if (!window._globalSocket) {
            window._globalSocket = io();
            window._globalSocket.emit('online', chatHandle);
            
            // Cache online users for 2 seconds (faster updates)
            window._onlineUsersCache = {
                users: [],
                timestamp: 0,
                duration: 2000
            };
            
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
                return fetch('/api/online-users')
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
        }
    }
})();
