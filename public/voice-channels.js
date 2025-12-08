// Helper function for authenticated fetch
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (token) {
        options.headers = options.headers || {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, options);
}

// Check if user is logged in
const chatHandle = localStorage.getItem('chatHandle');
if (!chatHandle) {
  window.location.href = 'login.html';
}

const token = localStorage.getItem('token');
const socket = io({ auth: { token: token } });

// Register user as online
socket.on('connect', () => {
  console.log('Voice channels: Socket connected, registering user as online');
  socket.emit('online', chatHandle);
});

socket.on('reconnect', () => {
  console.log('Voice channels: Socket reconnected, re-registering user');
  socket.emit('online', chatHandle);
});

let channels = [];

// Load all voice channels
async function loadChannels() {
  try {
    const res = await authFetch('/api/voice-channels');
    const data = await res.json();
    
    if (data.success) {
      channels = data.channels;
      renderChannels();
    }
  } catch (err) {
    console.error('Error loading channels:', err);
    showToast('Failed to load voice channels', 'error');
  }
}

// Render channels list
function renderChannels() {
  const channelsList = document.getElementById('channelsList');
  
  if (channels.length === 0) {
    channelsList.innerHTML = `
      <div style="text-align:center;color:#999;padding:60px 20px;">
        <div style="font-size:3rem;margin-bottom:16px;">🎙️</div>
        <div style="font-size:1.1rem;font-weight:600;color:#666;">No active voice channels</div>
        <div style="font-size:0.95rem;color:#999;margin-top:8px;">Create one to get started!</div>
      </div>
    `;
    return;
  }
  
  channelsList.innerHTML = channels.map(channel => {
    const participantCount = channel.participants.length;
    const isFull = participantCount >= channel.maxParticipants;
    const isCreator = channel.creator === chatHandle;
    const isInChannel = channel.participants.some(p => p.handle === chatHandle);
    
    return `
      <div style="background:linear-gradient(135deg,#f5f7fa 0%,#c3cfe2 100%);border-radius:16px;padding:24px;box-shadow:0 4px 15px rgba(0,0,0,0.1);transition:all 0.3s;" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 8px 25px rgba(0,0,0,0.15)'" onmouseout="this.style.transform='translateY(0)';this.style.boxShadow='0 4px 15px rgba(0,0,0,0.1)'">
        <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:12px;">
          <div style="flex:1;">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
              <h3 style="font-size:1.4rem;font-weight:800;color:#333;">${channel.name}</h3>
              ${channel.isPublic ? '<span style="background:#25d366;color:#fff;font-size:0.75rem;padding:4px 10px;border-radius:8px;font-weight:700;">PUBLIC</span>' : '<span style="background:#f59e0b;color:#fff;font-size:0.75rem;padding:4px 10px;border-radius:8px;font-weight:700;">PRIVATE</span>'}
            </div>
            ${channel.description ? `<p style="color:#666;font-size:0.95rem;margin-bottom:8px;">${channel.description}</p>` : ''}
            <div style="display:flex;align-items:center;gap:8px;color:#888;font-size:0.9rem;">
              <span>👤 ${participantCount}/${channel.maxParticipants}</span>
              <span>•</span>
              <span>Created by @${channel.creator}</span>
            </div>
          </div>
          <div style="display:flex;gap:8px;">
            ${isInChannel ? `
              <button onclick="leaveChannel('${channel._id}')" style="background:#ef4444;color:#fff;border:none;padding:10px 20px;border-radius:10px;font-weight:700;cursor:pointer;transition:background 0.2s;" onmouseover="this.style.background='#dc2626'" onmouseout="this.style.background='#ef4444'">
                Leave
              </button>
              <button onclick="joinChannelRoom('${channel._id}')" style="background:#667eea;color:#fff;border:none;padding:10px 20px;border-radius:10px;font-weight:700;cursor:pointer;transition:background 0.2s;" onmouseover="this.style.background='#5568d3'" onmouseout="this.style.background='#667eea'">
                Enter Room
              </button>
            ` : `
              <button onclick="joinChannel('${channel._id}')" ${isFull ? 'disabled' : ''} style="background:${isFull ? '#ccc' : '#25d366'};color:#fff;border:none;padding:10px 20px;border-radius:10px;font-weight:700;cursor:${isFull ? 'not-allowed' : 'pointer'};transition:background 0.2s;" ${!isFull ? `onmouseover="this.style.background='#22c55e'" onmouseout="this.style.background='#25d366'"` : ''}>
                ${isFull ? 'Full' : 'Join'}
              </button>
            `}
            ${isCreator ? `
              <button onclick="deleteChannel('${channel._id}')" style="background:#ef4444;color:#fff;border:none;padding:10px 20px;border-radius:10px;font-weight:700;cursor:pointer;transition:background 0.2s;" onmouseover="this.style.background='#dc2626'" onmouseout="this.style.background='#ef4444'">
                Delete
              </button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Join a voice channel
async function joinChannel(channelId) {
  try {
    const res = await authFetch(`/api/voice-channels/${channelId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handle: chatHandle })
    });
    
    const data = await res.json();
    
    if (data.success) {
      showToast('Joined voice channel!', 'success');
      await loadChannels();
      // Auto-enter the room
      joinChannelRoom(channelId);
    } else {
      showToast(data.message || 'Failed to join channel', 'error');
    }
  } catch (err) {
    console.error('Error joining channel:', err);
    showToast('Failed to join channel', 'error');
  }
}

// Leave a voice channel
async function leaveChannel(channelId) {
  try {
    const res = await authFetch(`/api/voice-channels/${channelId}/leave`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handle: chatHandle })
    });
    
    const data = await res.json();
    
    if (data.success) {
      showToast('Left voice channel', 'info');
      loadChannels();
    }
  } catch (err) {
    console.error('Error leaving channel:', err);
    showToast('Failed to leave channel', 'error');
  }
}

// Delete a voice channel (creator only)
async function deleteChannel(channelId) {
  if (!confirm('Are you sure you want to delete this voice channel? All participants will be disconnected.')) {
    return;
  }
  
  try {
    const res = await authFetch(`/api/voice-channels/${channelId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handle: chatHandle })
    });
    
    const data = await res.json();
    
    if (data.success) {
      showToast('Voice channel deleted', 'success');
      loadChannels();
    } else {
      showToast(data.message || 'Failed to delete channel', 'error');
    }
  } catch (err) {
    console.error('Error deleting channel:', err);
    showToast('Failed to delete channel', 'error');
  }
}

// Join channel room (navigate to voice room page)
function joinChannelRoom(channelId) {
  localStorage.setItem('activeVoiceChannelId', channelId);
  window.location.href = `voice-room.html?channelId=${channelId}`;
}

// Create channel modal
const createChannelBtn = document.getElementById('createChannelBtn');
const createChannelModal = document.getElementById('createChannelModal');
const cancelCreateBtn = document.getElementById('cancelCreateBtn');
const createChannelForm = document.getElementById('createChannelForm');

createChannelBtn.addEventListener('click', () => {
  createChannelModal.style.display = 'flex';
});

cancelCreateBtn.addEventListener('click', () => {
  createChannelModal.style.display = 'none';
  createChannelForm.reset();
});

// Handle create channel form
createChannelForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const name = document.getElementById('channelName').value.trim();
  const description = document.getElementById('channelDescription').value.trim();
  const maxParticipants = parseInt(document.getElementById('channelMaxParticipants').value);
  const isPublic = document.getElementById('channelIsPublic').checked;
  
  if (!name) {
    showToast('Please enter a channel name', 'warning');
    return;
  }
  
  try {
    const res = await authFetch('/api/voice-channels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        description,
        maxParticipants,
        isPublic,
        creator: chatHandle
      })
    });
    
    const data = await res.json();
    
    if (data.success) {
      showToast('Voice channel created!', 'success');
      createChannelModal.style.display = 'none';
      createChannelForm.reset();
      await loadChannels();
      // Auto-join the created channel
      joinChannelRoom(data.channel._id);
    } else {
      showToast(data.message || 'Failed to create channel', 'error');
    }
  } catch (err) {
    console.error('Error creating channel:', err);
    showToast('Failed to create channel', 'error');
  }
});

// Toast notification function
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast-notification toast-${type}`;
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 30px;
    right: 30px;
    background: ${type === 'success' ? '#25d366' : type === 'error' ? '#ef4444' : type === 'warning' ? '#f59e0b' : '#3b82f6'};
    color: white;
    padding: 16px 24px;
    border-radius: 12px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.2);
    font-weight: 600;
    z-index: 10000;
    animation: slideIn 0.3s ease-out;
  `;
  
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s ease-out';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Socket.IO listeners for real-time updates
socket.on('voiceChannelUserJoined', (data) => {
  loadChannels();
});

socket.on('voiceChannelUserLeft', (data) => {
  loadChannels();
});

socket.on('voiceChannelClosed', (data) => {
  showToast('A voice channel was closed', 'info');
  loadChannels();
});

// Load channels on page load
loadChannels();

// Refresh channels every 10 seconds
setInterval(loadChannels, 30000); // Reduced frequency from 10s to 30s for better performance
