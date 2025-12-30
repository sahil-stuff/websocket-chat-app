// Helper function for authenticated fetch
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (token) {
        options.headers = options.headers || {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, options);
}

// Global variables
let currentUserHandle = localStorage.getItem('chatHandle');
let userLocation = null;
let locationWatchId = null;
let isLocationSharing = false;

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    if (!currentUserHandle) {
        window.location.href = 'login.html';
        return;
    }

    // Setup event listeners
    setupEventListeners();
    
    // Load location data
    loadLocationData();
    
    // Check if location sharing is enabled
    checkLocationSharingStatus();
});

function setupEventListeners() {
    // Share location button
    document.getElementById('shareLocationBtn').addEventListener('click', showShareLocationModal);
    
    // Location sharing toggle
    document.getElementById('locationSharingToggle').addEventListener('change', toggleLocationSharing);
    
    // Share location modal
    document.getElementById('confirmShareLocationBtn').addEventListener('click', confirmShareLocation);
    document.getElementById('cancelShareLocationBtn').addEventListener('click', hideShareLocationModal);
    
    // Create event button
    document.getElementById('createEventBtn').addEventListener('click', showCreateEventModal);
    
    // Create event form
    document.getElementById('createEventForm').addEventListener('submit', createEvent);
    document.getElementById('cancelCreateEventBtn').addEventListener('click', hideCreateEventModal);
    
    // Clear history button
    document.getElementById('clearHistoryBtn').addEventListener('click', clearLocationHistory);
    
    // Close modals on outside click
    document.getElementById('shareLocationModal').addEventListener('click', (e) => {
        if (e.target.id === 'shareLocationModal') hideShareLocationModal();
    });
    
    document.getElementById('createEventModal').addEventListener('click', (e) => {
        if (e.target.id === 'createEventModal') hideCreateEventModal();
    });
}

async function loadLocationData() {
    try {
        // Load nearby users
        await loadNearbyUsers();
        
        // Load local groups
        await loadLocalGroups();
        
        // Load local events
        await loadLocalEvents();
        
        // Load location history
        await loadLocationHistory();
        
    } catch (error) {
        console.error('Error loading location data:', error);
    }
}

async function checkLocationSharingStatus() {
    try {
        const response = await authFetch(`/api/location/status/${currentUserHandle}`);
        const data = await response.json();
        
        if (data.success && data.isSharing) {
            isLocationSharing = true;
            document.getElementById('locationSharingToggle').checked = true;
            updateLocationSharingUI(true);
            
            if (data.location) {
                userLocation = data.location;
                updateCurrentLocationDisplay(data.location);
            }
        }
    } catch (error) {
        console.error('Error checking location status:', error);
    }
}

function toggleLocationSharing(e) {
    if (e.target.checked) {
        showShareLocationModal();
    } else {
        stopLocationSharing();
    }
}

function showShareLocationModal() {
    document.getElementById('shareLocationModal').classList.remove('hidden');
}

function hideShareLocationModal() {
    document.getElementById('shareLocationModal').classList.add('hidden');
    // Reset toggle if user cancels
    if (!isLocationSharing) {
        document.getElementById('locationSharingToggle').checked = false;
    }
}

async function confirmShareLocation() {
    const duration = document.querySelector('input[name="locationDuration"]:checked').value;
    
    try {
        // Request geolocation permission
        if (!navigator.geolocation) {
            showToast('Geolocation is not supported by this browser', 'error');
            return;
        }
        
        showToast('Getting your location...', 'info');
        
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const location = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: position.coords.accuracy
                };
                
                // Send location to server
                const response = await authFetch('/api/location/share', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        handle: currentUserHandle,
                        location: location,
                        duration: duration
                    })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    isLocationSharing = true;
                    userLocation = location;
                    
                    updateLocationSharingUI(true);
                    updateCurrentLocationDisplay(location);
                    hideShareLocationModal();
                    
                    // Start watching location for updates
                    startLocationWatching();
                    
                    // Reload location data
                    loadLocationData();
                    
                    showToast('Location sharing enabled!', 'success');
                } else {
                    showToast(data.message || 'Failed to share location', 'error');
                }
            },
            (error) => {
                console.error('Geolocation error:', error);
                let message = 'Failed to get location';
                
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        message = 'Location access denied. Please enable location permissions.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        message = 'Location information unavailable.';
                        break;
                    case error.TIMEOUT:
                        message = 'Location request timed out.';
                        break;
                }
                
                showToast(message, 'error');
                document.getElementById('locationSharingToggle').checked = false;
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 60000
            }
        );
        
    } catch (error) {
        console.error('Error sharing location:', error);
        showToast('Failed to share location', 'error');
    }
}

async function stopLocationSharing() {
    try {
        const response = await authFetch('/api/location/stop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: currentUserHandle })
        });
        
        const data = await response.json();
        
        if (data.success) {
            isLocationSharing = false;
            userLocation = null;
            
            updateLocationSharingUI(false);
            stopLocationWatching();
            
            showToast('Location sharing disabled', 'success');
        }
    } catch (error) {
        console.error('Error stopping location sharing:', error);
        showToast('Failed to stop location sharing', 'error');
    }
}

function startLocationWatching() {
    if (locationWatchId) return;
    
    locationWatchId = navigator.geolocation.watchPosition(
        async (position) => {
            const newLocation = {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                accuracy: position.coords.accuracy
            };
            
            // Update location if user has moved significantly (>100 meters)
            if (userLocation && calculateDistance(userLocation, newLocation) > 0.1) {
                userLocation = newLocation;
                
                // Update server
                authFetch('/api/location/update', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        handle: currentUserHandle,
                        location: newLocation
                    })
                }).catch(console.error);
                
                updateCurrentLocationDisplay(newLocation);
            }
        },
        (error) => {
            console.error('Location watch error:', error);
        },
        {
            enableHighAccuracy: false,
            timeout: 30000,
            maximumAge: 300000 // 5 minutes
        }
    );
}

function stopLocationWatching() {
    if (locationWatchId) {
        navigator.geolocation.clearWatch(locationWatchId);
        locationWatchId = null;
    }
}

function updateLocationSharingUI(isSharing) {
    const toggle = document.getElementById('locationSharingToggle');
    const toggleContainer = toggle.parentElement.querySelector('div');
    const toggleButton = toggleContainer.querySelector('div:last-child');
    
    if (isSharing) {
        toggleContainer.classList.remove('bg-slate-600');
        toggleContainer.classList.add('bg-primary');
        toggleButton.style.transform = 'translateX(1rem)';
    } else {
        toggleContainer.classList.remove('bg-primary');
        toggleContainer.classList.add('bg-slate-600');
        toggleButton.style.transform = 'translateX(0)';
    }
}

async function updateCurrentLocationDisplay(location) {
    try {
        // Reverse geocoding to get address (simplified)
        const locationText = `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`;
        document.getElementById('currentLocationText').textContent = `Sharing location: ${locationText}`;
    } catch (error) {
        document.getElementById('currentLocationText').textContent = 'Location shared';
    }
}

async function loadNearbyUsers() {
    try {
        const response = await authFetch(`/api/location/nearby-users/${currentUserHandle}`);
        const data = await response.json();
        
        const container = document.getElementById('nearbyUsersList');
        const countElement = document.getElementById('nearbyUsersCount');
        
        if (!data.success || !data.users || data.users.length === 0) {
            container.innerHTML = `
                <div class="text-center py-6">
                    <div class="w-12 h-12 mx-auto mb-3 rounded-full bg-green-500/20 flex items-center justify-center">
                        <span class="material-symbols-outlined text-green-400">location_off</span>
                    </div>
                    <p class="text-slate-400 text-sm">No nearby users found</p>
                    <p class="text-slate-500 text-xs mt-1">Enable location sharing to find nearby users</p>
                </div>
            `;
            countElement.textContent = '0';
            return;
        }
        
        countElement.textContent = data.users.length;
        
        container.innerHTML = data.users.map(user => `
            <div class="location-card flex items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                        <span class="material-symbols-outlined text-green-400">person</span>
                    </div>
                    <div>
                        <div class="text-white font-medium">@${user.handle}</div>
                        <div class="text-slate-400 text-sm">${user.distance ? `${user.distance.toFixed(1)} km away` : 'Nearby'}</div>
                    </div>
                </div>
                <div class="flex gap-2">
                    <button onclick="startChatWithUser('${user.handle}')" class="px-3 py-1 rounded-lg bg-primary/20 text-primary hover:bg-primary/30 transition-colors text-sm">
                        Chat
                    </button>
                    <button onclick="viewUserLocation('${user.handle}')" class="px-3 py-1 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-colors text-sm">
                        View
                    </button>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading nearby users:', error);
    }
}

async function loadLocalGroups() {
    try {
        const response = await authFetch(`/api/location/local-groups/${currentUserHandle}`);
        const data = await response.json();
        
        const container = document.getElementById('localGroupsList');
        const countElement = document.getElementById('localGroupsCount');
        
        if (!data.success || !data.groups || data.groups.length === 0) {
            container.innerHTML = `
                <div class="text-center py-6">
                    <div class="w-12 h-12 mx-auto mb-3 rounded-full bg-purple-500/20 flex items-center justify-center">
                        <span class="material-symbols-outlined text-purple-400">group_off</span>
                    </div>
                    <p class="text-slate-400 text-sm">No local groups found</p>
                </div>
            `;
            countElement.textContent = '0';
            return;
        }
        
        countElement.textContent = data.groups.length;
        
        container.innerHTML = data.groups.map(group => `
            <div class="location-card flex items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
                        <span class="material-symbols-outlined text-purple-400">group</span>
                    </div>
                    <div>
                        <div class="text-white font-medium">${group.name}</div>
                        <div class="text-slate-400 text-sm">${group.memberCount || 0} members • ${group.distance ? `${group.distance.toFixed(1)} km away` : 'Local'}</div>
                    </div>
                </div>
                <button onclick="joinLocalGroup('${group._id}')" class="px-3 py-1 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 transition-colors text-sm">
                    Join
                </button>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading local groups:', error);
    }
}

async function loadLocalEvents() {
    try {
        const response = await authFetch(`/api/location/local-events/${currentUserHandle}`);
        const data = await response.json();
        
        const container = document.getElementById('localEventsList');
        
        if (!data.success || !data.events || data.events.length === 0) {
            container.innerHTML = `
                <div class="col-span-full text-center py-8">
                    <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-orange-500/20 flex items-center justify-center">
                        <span class="material-symbols-outlined text-orange-400 text-2xl">event_busy</span>
                    </div>
                    <h3 class="text-lg font-semibold text-white mb-2">No Local Events</h3>
                    <p class="text-slate-400 mb-4">Be the first to create an event in your area</p>
                    <button onclick="showCreateEventModal()" class="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-500/90 text-white font-semibold transition-colors">
                        Create Event
                    </button>
                </div>
            `;
            return;
        }
        
        container.innerHTML = data.events.map(event => {
            const eventDate = new Date(event.date);
            const isUpcoming = eventDate > new Date();
            
            return `
                <div class="location-card bg-white/5 rounded-2xl p-6 border border-white/10">
                    <div class="flex items-start justify-between mb-4">
                        <div class="flex items-center gap-3">
                            <div class="w-12 h-12 rounded-xl bg-orange-500/20 flex items-center justify-center">
                                <span class="material-symbols-outlined text-orange-400">event</span>
                            </div>
                            <div>
                                <h3 class="text-white font-semibold">${event.title}</h3>
                                <p class="text-slate-400 text-sm">${event.category}</p>
                            </div>
                        </div>
                        ${isUpcoming ? `
                            <span class="px-2 py-1 rounded-full bg-green-500/20 text-green-400 text-xs">
                                Upcoming
                            </span>
                        ` : `
                            <span class="px-2 py-1 rounded-full bg-slate-500/20 text-slate-400 text-xs">
                                Past
                            </span>
                        `}
                    </div>
                    
                    <p class="text-slate-300 text-sm mb-4 line-clamp-2">${event.description || 'No description'}</p>
                    
                    <div class="space-y-2 mb-4">
                        <div class="flex items-center gap-2 text-slate-400 text-sm">
                            <span class="material-symbols-outlined text-sm">schedule</span>
                            <span>${eventDate.toLocaleDateString()} at ${eventDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        </div>
                        <div class="flex items-center gap-2 text-slate-400 text-sm">
                            <span class="material-symbols-outlined text-sm">location_on</span>
                            <span>${event.location}</span>
                        </div>
                        <div class="flex items-center gap-2 text-slate-400 text-sm">
                            <span class="material-symbols-outlined text-sm">person</span>
                            <span>By @${event.creator}</span>
                        </div>
                    </div>
                    
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-4 text-sm text-slate-400">
                            <span>${event.attendees || 0} attending</span>
                            ${event.fee ? `<span>${event.fee}</span>` : '<span>Free</span>'}
                        </div>
                        
                        ${isUpcoming ? `
                            <button onclick="attendEvent('${event._id}')" class="px-4 py-2 rounded-lg bg-orange-500/20 text-orange-400 hover:bg-orange-500/30 transition-colors text-sm">
                                Attend
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Error loading local events:', error);
    }
}

async function loadLocationHistory() {
    try {
        const response = await authFetch(`/api/location/history/${currentUserHandle}`);
        const data = await response.json();
        
        const container = document.getElementById('locationHistoryList');
        
        if (!data.success || !data.history || data.history.length === 0) {
            container.innerHTML = `
                <div class="text-center py-6">
                    <div class="w-12 h-12 mx-auto mb-3 rounded-full bg-indigo-500/20 flex items-center justify-center">
                        <span class="material-symbols-outlined text-indigo-400">history</span>
                    </div>
                    <p class="text-slate-400 text-sm">No location history</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = data.history.slice(0, 10).map(entry => {
            const date = new Date(entry.timestamp);
            return `
                <div class="flex items-center justify-between p-3 rounded-lg bg-white/5">
                    <div class="flex items-center gap-3">
                        <div class="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center">
                            <span class="material-symbols-outlined text-indigo-400 text-sm">location_on</span>
                        </div>
                        <div>
                            <div class="text-white text-sm">${entry.address || `${entry.latitude.toFixed(4)}, ${entry.longitude.toFixed(4)}`}</div>
                            <div class="text-slate-400 text-xs">${date.toLocaleDateString()} ${date.toLocaleTimeString()}</div>
                        </div>
                    </div>
                    <button onclick="viewLocationOnMap(${entry.latitude}, ${entry.longitude})" class="text-slate-400 hover:text-white transition-colors">
                        <span class="material-symbols-outlined text-sm">map</span>
                    </button>
                </div>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Error loading location history:', error);
    }
}

function showCreateEventModal() {
    document.getElementById('createEventModal').classList.remove('hidden');
    
    // Set minimum date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('eventDate').min = today;
    
    document.getElementById('eventTitle').focus();
}

function hideCreateEventModal() {
    document.getElementById('createEventModal').classList.add('hidden');
    document.getElementById('createEventForm').reset();
}

async function createEvent(e) {
    e.preventDefault();
    
    const eventData = {
        title: document.getElementById('eventTitle').value.trim(),
        description: document.getElementById('eventDescription').value.trim(),
        category: document.getElementById('eventCategory').value,
        date: document.getElementById('eventDate').value,
        time: document.getElementById('eventTime').value,
        location: document.getElementById('eventLocation').value.trim(),
        maxAttendees: document.getElementById('eventMaxAttendees').value || null,
        fee: document.getElementById('eventFee').value.trim() || 'Free',
        creator: currentUserHandle,
        creatorLocation: userLocation
    };
    
    try {
        const response = await authFetch('/api/location/events', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(eventData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Event created successfully!', 'success');
            hideCreateEventModal();
            loadLocalEvents(); // Refresh
        } else {
            showToast(data.message || 'Failed to create event', 'error');
        }
    } catch (error) {
        console.error('Error creating event:', error);
        showToast('Failed to create event', 'error');
    }
}

// Action functions
async function startChatWithUser(handle) {
    try {
        // Create or get existing chat
        const response = await authFetch('/api/chats/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                participants: [currentUserHandle, handle]
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            localStorage.setItem('activeChatId', data.chatId);
            localStorage.setItem('chatRecipientHandle', handle);
            window.location.href = 'chat.html';
        } else {
            showToast('Failed to start chat', 'error');
        }
    } catch (error) {
        console.error('Error starting chat:', error);
        showToast('Failed to start chat', 'error');
    }
}

function viewUserLocation(handle) {
    showToast(`Viewing location of @${handle}`, 'info');
    // In a real implementation, this would show the user's location on the map
}

function viewLocationOnMap(lat, lng) {
    showToast(`Viewing location: ${lat.toFixed(4)}, ${lng.toFixed(4)}`, 'info');
    // In a real implementation, this would center the map on the location
}

async function joinLocalGroup(groupId) {
    try {
        const response = await authFetch(`/api/groups/${groupId}/join`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: currentUserHandle })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Successfully joined group!', 'success');
            loadLocalGroups(); // Refresh
        } else {
            showToast(data.message || 'Failed to join group', 'error');
        }
    } catch (error) {
        console.error('Error joining group:', error);
        showToast('Failed to join group', 'error');
    }
}

async function attendEvent(eventId) {
    try {
        const response = await authFetch(`/api/location/events/${eventId}/attend`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: currentUserHandle })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('You\'re now attending this event!', 'success');
            loadLocalEvents(); // Refresh
        } else {
            showToast(data.message || 'Failed to attend event', 'error');
        }
    } catch (error) {
        console.error('Error attending event:', error);
        showToast('Failed to attend event', 'error');
    }
}

async function clearLocationHistory() {
    if (!confirm('Are you sure you want to clear your location history? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await authFetch(`/api/location/history/${currentUserHandle}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Location history cleared', 'success');
            loadLocationHistory(); // Refresh
        } else {
            showToast('Failed to clear location history', 'error');
        }
    } catch (error) {
        console.error('Error clearing location history:', error);
        showToast('Failed to clear location history', 'error');
    }
}

// Utility functions
function calculateDistance(pos1, pos2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (pos2.latitude - pos1.latitude) * Math.PI / 180;
    const dLon = (pos2.longitude - pos1.longitude) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(pos1.latitude * Math.PI / 180) * Math.cos(pos2.latitude * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `fixed top-4 right-4 z-50 px-6 py-3 rounded-xl text-white font-semibold transition-all duration-300 transform translate-x-full`;
    
    const colors = {
        success: 'bg-green-500',
        error: 'bg-red-500',
        warning: 'bg-yellow-500',
        info: 'bg-blue-500'
    };
    
    toast.classList.add(colors[type] || colors.info);
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.remove('translate-x-full'), 100);
    setTimeout(() => {
        toast.classList.add('translate-x-full');
        setTimeout(() => {
            if (document.body.contains(toast)) {
                document.body.removeChild(toast);
            }
        }, 300);
    }, 3000);
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    stopLocationWatching();
});