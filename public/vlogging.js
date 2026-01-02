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
let allVlogs = [];
let myVlogs = [];
let selectedVideoFile = null;
let selectedThumbnailFile = null;

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    if (!currentUserHandle) {
        window.location.href = 'login.html';
        return;
    }

    // Setup event listeners
    setupEventListeners();
    
    // Load vlogs
    loadVlogs();
});

function setupEventListeners() {
    // Create vlog button
    document.getElementById('createVlogBtn').addEventListener('click', showCreateVlogModal);
    
    // Cancel create button
    document.getElementById('cancelCreateVlogBtn').addEventListener('click', hideCreateVlogModal);
    
    // Create vlog form
    document.getElementById('createVlogForm').addEventListener('submit', createVlog);
    
    // File inputs
    document.getElementById('videoFile').addEventListener('change', handleVideoUpload);
    document.getElementById('thumbnailFile').addEventListener('change', handleThumbnailUpload);
    
    // Search and filters
    document.getElementById('vlogSearch').addEventListener('input', debounce(filterVlogs, 300));
    document.getElementById('categoryFilter').addEventListener('change', filterVlogs);
    document.getElementById('sortFilter').addEventListener('change', filterVlogs);
    
    // Close modals on outside click
    document.getElementById('createVlogModal').addEventListener('click', (e) => {
        if (e.target.id === 'createVlogModal') hideCreateVlogModal();
    });
    
    document.getElementById('vlogPlayerModal').addEventListener('click', (e) => {
        if (e.target.id === 'vlogPlayerModal') closeVlogPlayer();
    });
}

async function loadVlogs() {
    try {
        showLoadingState('myVlogsList', 'Loading your vlogs...');
        showLoadingState('discoverVlogsList', 'Loading discover vlogs...');
        
        // Load my vlogs
        const myResponse = await authFetch(`/api/vlogs/my/${currentUserHandle}`);
        const myData = await myResponse.json();
        
        if (myData.success) {
            myVlogs = myData.vlogs;
            renderMyVlogs();
        } else {
            showErrorState('myVlogsList', 'Failed to load your vlogs');
        }
        
        // Load all vlogs for discovery
        const allResponse = await authFetch('/api/vlogs/discover');
        const allData = await allResponse.json();
        
        if (allData.success) {
            allVlogs = allData.vlogs;
            renderDiscoverVlogs();
        } else {
            showErrorState('discoverVlogsList', 'Failed to load discover vlogs');
        }
        
    } catch (error) {
        console.error('Error loading vlogs:', error);
        showErrorState('myVlogsList', 'Network error loading vlogs');
        showErrorState('discoverVlogsList', 'Network error loading vlogs');
    }
}

// Show loading state
function showLoadingState(containerId, message) {
    const container = document.getElementById(containerId);
    container.innerHTML = `
        <div class="col-span-full text-center py-8">
            <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/20 flex items-center justify-center">
                <span class="material-symbols-outlined text-primary text-2xl animate-spin">refresh</span>
            </div>
            <p class="text-slate-400">${message}</p>
        </div>
    `;
}

// Show error state
function showErrorState(containerId, message) {
    const container = document.getElementById(containerId);
    container.innerHTML = `
        <div class="col-span-full text-center py-8">
            <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/20 flex items-center justify-center">
                <span class="material-symbols-outlined text-red-400 text-2xl">error</span>
            </div>
            <p class="text-red-400">${message}</p>
            <button onclick="loadVlogs()" class="mt-4 px-4 py-2 bg-red-500/20 text-red-400 hover:bg-red-500/30 rounded-lg font-semibold transition-colors">
                Retry
            </button>
        </div>
    `;
}

function renderMyVlogs() {
    const container = document.getElementById('myVlogsList');
    
    if (myVlogs.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-8">
                <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
                    <span class="material-symbols-outlined text-green-400 text-2xl">video_camera_front</span>
                </div>
                <h3 class="text-lg font-semibold text-white mb-2">No Vlogs Yet</h3>
                <p class="text-slate-400 mb-4">Create your first vlog to get started</p>
                <button onclick="showCreateVlogModal()" class="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold transition-colors">
                    Create Vlog
                </button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = myVlogs.map(vlog => renderVlogCard(vlog, true)).join('');
}

function renderDiscoverVlogs() {
    const container = document.getElementById('discoverVlogsList');
    
    // Filter out user's own vlogs
    const discoverVlogs = allVlogs.filter(vlog => vlog.creator !== currentUserHandle);
    
    if (discoverVlogs.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-8">
                <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
                    <span class="material-symbols-outlined text-blue-400 text-2xl">explore</span>
                </div>
                <p class="text-slate-400">No vlogs to discover yet</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = discoverVlogs.map(vlog => renderVlogCard(vlog, false)).join('');
}

function renderVlogCard(vlog, isOwner) {
    const timeAgo = formatTimeAgo(vlog.createdAt);
    const duration = formatDuration(vlog.duration || 0);
    
    return `
        <div class="video-card bg-white/5 rounded-2xl overflow-hidden border border-white/10 cursor-pointer" 
             onclick="playVlog('${vlog._id}')">
            <div class="video-thumbnail relative">
                ${vlog.thumbnail ? `
                    <img src="/${vlog.thumbnail}" alt="${vlog.title}" class="w-full h-full object-cover">
                ` : `
                    <div class="w-full h-full flex items-center justify-center">
                        <span class="material-symbols-outlined text-white text-4xl">play_circle</span>
                    </div>
                `}
                <div class="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/70 text-white text-xs font-medium">
                    ${duration}
                </div>
                ${vlog.privacy !== 'public' ? `
                    <div class="absolute top-2 left-2 px-2 py-1 rounded bg-black/70 text-white text-xs font-medium">
                        ${vlog.privacy}
                    </div>
                ` : ''}
            </div>
            
            <div class="p-4">
                <h3 class="text-white font-semibold mb-2 line-clamp-2">${vlog.title}</h3>
                
                <div class="flex items-center gap-2 mb-2">
                    <div class="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                        <span class="material-symbols-outlined text-primary text-sm">person</span>
                    </div>
                    <span class="text-slate-400 text-sm">@${vlog.creator}</span>
                </div>
                
                <div class="flex items-center justify-between text-slate-400 text-sm mb-3">
                    <span>${vlog.views || 0} views</span>
                    <span>${timeAgo}</span>
                </div>
                
                ${vlog.hashtags && vlog.hashtags.length > 0 ? `
                    <div class="flex flex-wrap gap-1 mb-3">
                        ${vlog.hashtags.slice(0, 3).map(tag => `
                            <span class="px-2 py-1 rounded-full bg-primary/20 text-primary text-xs">
                                #${tag}
                            </span>
                        `).join('')}
                        ${vlog.hashtags.length > 3 ? `<span class="text-slate-400 text-xs">+${vlog.hashtags.length - 3}</span>` : ''}
                    </div>
                ` : ''}
                
                <div class="flex items-center justify-between">
                    <span class="px-2 py-1 rounded-full bg-white/10 text-white text-xs">
                        ${vlog.category}
                    </span>
                    
                    ${isOwner ? `
                        <div class="flex gap-2">
                            <button onclick="event.stopPropagation(); editVlog('${vlog._id}')" 
                                    class="text-slate-400 hover:text-white transition-colors">
                                <span class="material-symbols-outlined text-sm">edit</span>
                            </button>
                            <button onclick="event.stopPropagation(); deleteVlog('${vlog._id}')" 
                                    class="text-slate-400 hover:text-red-400 transition-colors">
                                <span class="material-symbols-outlined text-sm">delete</span>
                            </button>
                        </div>
                    ` : `
                        <div class="flex items-center gap-2">
                            <button onclick="event.stopPropagation(); likeVlog('${vlog._id}')" 
                                    class="flex items-center gap-1 text-slate-400 hover:text-red-400 transition-colors">
                                <span class="material-symbols-outlined text-sm">favorite</span>
                                <span class="text-xs">${vlog.likes || 0}</span>
                            </button>
                        </div>
                    `}
                </div>
            </div>
        </div>
    `;
}

function showCreateVlogModal() {
    document.getElementById('createVlogModal').classList.remove('hidden');
    document.getElementById('vlogTitle').focus();
}

function hideCreateVlogModal() {
    document.getElementById('createVlogModal').classList.add('hidden');
    document.getElementById('createVlogForm').reset();
    
    // Reset file selections
    selectedVideoFile = null;
    selectedThumbnailFile = null;
    
    // Reset UI
    document.getElementById('videoUploadArea').style.display = 'block';
    document.getElementById('videoPreview').classList.add('hidden');
    document.getElementById('thumbnailUploadArea').style.display = 'block';
    document.getElementById('thumbnailPreview').classList.add('hidden');
}

function handleVideoUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('video/')) {
        showToast('Please select a valid video file', 'error');
        return;
    }
    
    // Validate file size (100MB limit)
    if (file.size > 100 * 1024 * 1024) {
        showToast('Video file must be less than 100MB', 'error');
        return;
    }
    
    selectedVideoFile = file;
    
    // Show preview
    const videoPreview = document.getElementById('videoPreview');
    const previewVideo = document.getElementById('previewVideo');
    const uploadArea = document.getElementById('videoUploadArea');
    
    const url = URL.createObjectURL(file);
    previewVideo.src = url;
    
    uploadArea.style.display = 'none';
    videoPreview.classList.remove('hidden');
}

function handleThumbnailUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
        showToast('Please select a valid image file', 'error');
        return;
    }
    
    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
        showToast('Thumbnail must be less than 5MB', 'error');
        return;
    }
    
    selectedThumbnailFile = file;
    
    // Show preview
    const thumbnailPreview = document.getElementById('thumbnailPreview');
    const previewThumbnail = document.getElementById('previewThumbnail');
    const uploadArea = document.getElementById('thumbnailUploadArea');
    
    const url = URL.createObjectURL(file);
    previewThumbnail.src = url;
    
    uploadArea.style.display = 'none';
    thumbnailPreview.classList.remove('hidden');
}

function removeVideo() {
    selectedVideoFile = null;
    document.getElementById('videoFile').value = '';
    document.getElementById('videoUploadArea').style.display = 'block';
    document.getElementById('videoPreview').classList.add('hidden');
}

function removeThumbnail() {
    selectedThumbnailFile = null;
    document.getElementById('thumbnailFile').value = '';
    document.getElementById('thumbnailUploadArea').style.display = 'block';
    document.getElementById('thumbnailPreview').classList.add('hidden');
}

async function createVlog(e) {
    e.preventDefault();
    
    if (!selectedVideoFile) {
        showToast('Please select a video file', 'error');
        return;
    }
    
    const formData = new FormData();
    formData.append('video', selectedVideoFile);
    if (selectedThumbnailFile) {
        formData.append('thumbnail', selectedThumbnailFile);
    }
    
    // Add vlog metadata
    const vlogData = {
        title: document.getElementById('vlogTitle').value.trim(),
        description: document.getElementById('vlogDescription').value.trim(),
        category: document.getElementById('vlogCategory').value,
        privacy: document.getElementById('vlogPrivacy').value,
        hashtags: document.getElementById('vlogHashtags').value.split(',').map(tag => tag.trim()).filter(tag => tag),
        creator: currentUserHandle
    };
    
    formData.append('metadata', JSON.stringify(vlogData));
    
    try {
        showToast('Uploading vlog...', 'info');
        
        const response = await authFetch('/api/vlogs', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Vlog uploaded successfully!', 'success');
            hideCreateVlogModal();
            loadVlogs(); // Refresh
        } else {
            showToast(data.message || 'Failed to upload vlog', 'error');
        }
    } catch (error) {
        console.error('Error uploading vlog:', error);
        showToast('Failed to upload vlog', 'error');
    }
}

async function playVlog(vlogId) {
    try {
        // Get vlog details
        const response = await authFetch(`/api/vlogs/${vlogId}`);
        const data = await response.json();
        
        if (!data.success) {
            showToast('Failed to load vlog', 'error');
            return;
        }
        
        const vlog = data.vlog;
        
        // Update view count
        authFetch(`/api/vlogs/${vlogId}/view`, { method: 'POST' }).catch(console.error);
        
        // Show player modal
        const modal = document.getElementById('vlogPlayerModal');
        const player = document.getElementById('vlogPlayer');
        const info = document.getElementById('vlogPlayerInfo');
        
        player.src = `/${vlog.videoPath}`;
        
        info.innerHTML = `
            <div class="flex items-start justify-between mb-4">
                <div class="flex-1">
                    <h2 class="text-xl font-bold text-white mb-2">${vlog.title}</h2>
                    <div class="flex items-center gap-4 text-slate-400 text-sm mb-3">
                        <span class="flex items-center gap-1">
                            <span class="material-symbols-outlined text-sm">person</span>
                            @${vlog.creator}
                        </span>
                        <span>${vlog.views || 0} views</span>
                        <span>${formatTimeAgo(vlog.createdAt)}</span>
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <button onclick="likeVlog('${vlog._id}')" class="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors">
                        <span class="material-symbols-outlined">favorite</span>
                        <span>${vlog.likes || 0}</span>
                    </button>
                    <button onclick="shareVlog('${vlog._id}')" class="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors">
                        <span class="material-symbols-outlined">share</span>
                        Share
                    </button>
                </div>
            </div>
            
            ${vlog.description ? `
                <div class="mb-4">
                    <p class="text-slate-300">${vlog.description}</p>
                </div>
            ` : ''}
            
            ${vlog.hashtags && vlog.hashtags.length > 0 ? `
                <div class="flex flex-wrap gap-2">
                    ${vlog.hashtags.map(tag => `
                        <button onclick="searchHashtag('${tag}')" class="px-3 py-1 rounded-full bg-primary/20 text-primary hover:bg-primary/30 transition-colors text-sm">
                            #${tag}
                        </button>
                    `).join('')}
                </div>
            ` : ''}
        `;
        
        modal.classList.remove('hidden');
        
    } catch (error) {
        console.error('Error playing vlog:', error);
        showToast('Failed to play vlog', 'error');
    }
}

function closeVlogPlayer() {
    const modal = document.getElementById('vlogPlayerModal');
    const player = document.getElementById('vlogPlayer');
    
    player.pause();
    player.src = '';
    modal.classList.add('hidden');
}

async function likeVlog(vlogId) {
    try {
        const response = await authFetch(`/api/vlogs/${vlogId}/like`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: currentUserHandle })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast(data.liked ? 'Vlog liked!' : 'Like removed', 'success');
            loadVlogs(); // Refresh to update like counts
        }
    } catch (error) {
        console.error('Error liking vlog:', error);
    }
}

function shareVlog(vlogId) {
    const url = `${window.location.origin}/vlogging.html?play=${vlogId}`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Check out this vlog!',
            url: url
        });
    } else {
        navigator.clipboard.writeText(url).then(() => {
            showToast('Vlog link copied to clipboard!', 'success');
        });
    }
}

function searchHashtag(hashtag) {
    document.getElementById('vlogSearch').value = `#${hashtag}`;
    filterVlogs();
    closeVlogPlayer();
}

async function deleteVlog(vlogId) {
    if (!confirm('Are you sure you want to delete this vlog? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await authFetch(`/api/vlogs/${vlogId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Vlog deleted successfully', 'success');
            loadVlogs(); // Refresh
        } else {
            showToast(data.message || 'Failed to delete vlog', 'error');
        }
    } catch (error) {
        console.error('Error deleting vlog:', error);
        showToast('Failed to delete vlog', 'error');
    }
}

function filterVlogs() {
    const searchTerm = document.getElementById('vlogSearch').value.toLowerCase();
    const categoryFilter = document.getElementById('categoryFilter').value;
    const sortFilter = document.getElementById('sortFilter').value;
    
    let filteredVlogs = [...allVlogs].filter(vlog => vlog.creator !== currentUserHandle);
    
    // Apply search filter
    if (searchTerm) {
        filteredVlogs = filteredVlogs.filter(vlog =>
            vlog.title.toLowerCase().includes(searchTerm) ||
            vlog.description.toLowerCase().includes(searchTerm) ||
            vlog.creator.toLowerCase().includes(searchTerm) ||
            (vlog.hashtags && vlog.hashtags.some(tag => tag.toLowerCase().includes(searchTerm.replace('#', ''))))
        );
    }
    
    // Apply category filter
    if (categoryFilter) {
        filteredVlogs = filteredVlogs.filter(vlog => vlog.category === categoryFilter);
    }
    
    // Apply sorting
    switch (sortFilter) {
        case 'popular':
            filteredVlogs.sort((a, b) => ((b.likes || 0) + (b.views || 0)) - ((a.likes || 0) + (a.views || 0)));
            break;
        case 'trending':
            // Simple trending algorithm based on recent views and likes
            filteredVlogs.sort((a, b) => {
                const aScore = (a.likes || 0) * 2 + (a.views || 0);
                const bScore = (b.likes || 0) * 2 + (b.views || 0);
                return bScore - aScore;
            });
            break;
        case 'views':
            filteredVlogs.sort((a, b) => (b.views || 0) - (a.views || 0));
            break;
        default: // recent
            filteredVlogs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    
    // Update discover vlogs display
    const container = document.getElementById('discoverVlogsList');
    
    if (filteredVlogs.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-8">
                <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-500/20 flex items-center justify-center">
                    <span class="material-symbols-outlined text-slate-400 text-2xl">search_off</span>
                </div>
                <p class="text-slate-400">No vlogs found matching your criteria</p>
            </div>
        `;
    } else {
        container.innerHTML = filteredVlogs.map(vlog => renderVlogCard(vlog, false)).join('');
    }
}

// Utility functions
function formatTimeAgo(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffMinutes < 1) return 'just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
    return `${Math.floor(diffDays / 30)}mo ago`;
}

function formatDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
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

// Check for direct vlog play from URL
document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const playVlogId = urlParams.get('play');
    
    if (playVlogId) {
        // Small delay to ensure page is loaded
        setTimeout(() => playVlog(playVlogId), 1000);
    }
});