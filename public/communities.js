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
let allCommunities = [];
let myCommunities = [];

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    if (!currentUserHandle) {
        window.location.href = 'login.html';
        return;
    }

    // Setup event listeners
    setupEventListeners();
    
    // Load communities
    loadCommunities();
});

function setupEventListeners() {
    // Create community button
    document.getElementById('createCommunityBtn').addEventListener('click', showCreateCommunityModal);
    
    // Cancel create button
    document.getElementById('cancelCreateBtn').addEventListener('click', hideCreateCommunityModal);
    
    // Create community form
    document.getElementById('createCommunityForm').addEventListener('submit', createCommunity);
    
    // Search and filters
    document.getElementById('communitySearch').addEventListener('input', debounce(filterCommunities, 300));
    document.getElementById('categoryFilter').addEventListener('change', filterCommunities);
    document.getElementById('sortFilter').addEventListener('change', filterCommunities);
    
    // Close modals on outside click
    document.getElementById('createCommunityModal').addEventListener('click', (e) => {
        if (e.target.id === 'createCommunityModal') hideCreateCommunityModal();
    });
    
    document.getElementById('communityDetailsModal').addEventListener('click', (e) => {
        if (e.target.id === 'communityDetailsModal') hideCommunityDetailsModal();
    });
}

async function loadCommunities() {
    try {
        // Load my communities
        const myResponse = await authFetch(`/api/communities/my/${currentUserHandle}`);
        const myData = await myResponse.json();
        
        if (myData.success) {
            myCommunities = myData.communities;
            renderMyCommunities();
        }
        
        // Load all communities for discovery
        const allResponse = await authFetch('/api/communities/discover');
        const allData = await allResponse.json();
        
        if (allData.success) {
            allCommunities = allData.communities;
            renderDiscoverCommunities();
            renderFeaturedCommunities();
        }
        
    } catch (error) {
        console.error('Error loading communities:', error);
        showToast('Failed to load communities', 'error');
    }
}

function renderMyCommunities() {
    const container = document.getElementById('myCommunitiesList');
    
    if (myCommunities.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-8">
                <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
                    <span class="material-symbols-outlined text-green-400 text-2xl">group_add</span>
                </div>
                <h3 class="text-lg font-semibold text-white mb-2">No Communities Yet</h3>
                <p class="text-slate-400 mb-4">Join or create your first community to get started</p>
                <button onclick="showCreateCommunityModal()" class="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold transition-colors">
                    Create Community
                </button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = myCommunities.map(community => renderCommunityCard(community, true)).join('');
}

function renderDiscoverCommunities() {
    const container = document.getElementById('discoverCommunitiesList');
    
    // Filter out communities user is already a member of
    const discoverCommunities = allCommunities.filter(community => 
        !myCommunities.some(myCommunity => myCommunity._id === community._id)
    ).slice(0, 9); // Show top 9
    
    if (discoverCommunities.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-8">
                <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
                    <span class="material-symbols-outlined text-blue-400 text-2xl">explore</span>
                </div>
                <p class="text-slate-400">No new communities to discover</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = discoverCommunities.map(community => renderCommunityCard(community, false)).join('');
}

function renderFeaturedCommunities() {
    const container = document.getElementById('featuredCommunitiesList');
    
    // Get featured communities (most active or popular)
    const featuredCommunities = allCommunities
        .filter(community => community.featured || community.memberCount > 50)
        .slice(0, 6);
    
    if (featuredCommunities.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-8">
                <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-yellow-500/20 flex items-center justify-center">
                    <span class="material-symbols-outlined text-yellow-400 text-2xl">star</span>
                </div>
                <p class="text-slate-400">No featured communities available</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = featuredCommunities.map(community => renderCommunityCard(community, false)).join('');
}

function renderCommunityCard(community, isMember) {
    const categoryColors = {
        technology: 'from-blue-500/20 to-cyan-500/20 border-blue-500/30',
        gaming: 'from-purple-500/20 to-pink-500/20 border-purple-500/30',
        art: 'from-pink-500/20 to-rose-500/20 border-pink-500/30',
        music: 'from-green-500/20 to-emerald-500/20 border-green-500/30',
        sports: 'from-orange-500/20 to-red-500/20 border-orange-500/30',
        education: 'from-yellow-500/20 to-amber-500/20 border-yellow-500/30',
        business: 'from-slate-500/20 to-gray-500/20 border-slate-500/30',
        lifestyle: 'from-indigo-500/20 to-blue-500/20 border-indigo-500/30'
    };
    
    const categoryIcons = {
        technology: 'computer',
        gaming: 'sports_esports',
        art: 'palette',
        music: 'music_note',
        sports: 'sports_soccer',
        education: 'school',
        business: 'business',
        lifestyle: 'spa'
    };
    
    const colorClass = categoryColors[community.category] || categoryColors.technology;
    const iconClass = categoryIcons[community.category] || categoryIcons.technology;
    
    return `
        <div class="community-card p-6 rounded-2xl bg-gradient-to-br ${colorClass} border cursor-pointer" 
             onclick="showCommunityDetails('${community._id}')">
            <div class="flex items-start justify-between mb-4">
                <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                        <span class="material-symbols-outlined text-white text-2xl">${iconClass}</span>
                    </div>
                    <div>
                        <h3 class="text-lg font-bold text-white">${community.name}</h3>
                        <p class="text-white/70 text-sm">${community.category}</p>
                    </div>
                </div>
                ${community.featured ? '<span class="material-symbols-outlined text-yellow-400">star</span>' : ''}
            </div>
            
            <p class="text-white/80 text-sm mb-4 line-clamp-2">${community.description}</p>
            
            <div class="flex items-center justify-between">
                <div class="flex items-center gap-4 text-sm text-white/70">
                    <span class="flex items-center gap-1">
                        <span class="material-symbols-outlined text-sm">group</span>
                        ${community.memberCount || 0}
                    </span>
                    <span class="flex items-center gap-1">
                        <span class="material-symbols-outlined text-sm">forum</span>
                        ${community.postCount || 0}
                    </span>
                </div>
                
                ${isMember ? `
                    <span class="px-3 py-1 rounded-full bg-green-500/30 text-green-300 text-xs font-medium">
                        Member
                    </span>
                ` : `
                    <button onclick="event.stopPropagation(); joinCommunity('${community._id}')" 
                            class="px-4 py-2 rounded-lg bg-white/20 hover:bg-white/30 text-white text-sm font-medium transition-colors">
                        Join
                    </button>
                `}
            </div>
            
            ${community.tags && community.tags.length > 0 ? `
                <div class="flex flex-wrap gap-2 mt-3">
                    ${community.tags.slice(0, 3).map(tag => `
                        <span class="px-2 py-1 rounded-full bg-white/20 text-white/80 text-xs">
                            #${tag}
                        </span>
                    `).join('')}
                    ${community.tags.length > 3 ? `<span class="text-white/60 text-xs">+${community.tags.length - 3} more</span>` : ''}
                </div>
            ` : ''}
        </div>
    `;
}

function showCreateCommunityModal() {
    document.getElementById('createCommunityModal').classList.remove('hidden');
    document.getElementById('communityName').focus();
}

function hideCreateCommunityModal() {
    document.getElementById('createCommunityModal').classList.add('hidden');
    document.getElementById('createCommunityForm').reset();
    // Clear dynamic rules
    const rulesContainer = document.getElementById('rulesContainer');
    const dynamicRules = rulesContainer.querySelectorAll('.dynamic-rule');
    dynamicRules.forEach(rule => rule.remove());
}

async function createCommunity(e) {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('communityName').value.trim(),
        description: document.getElementById('communityDescription').value.trim(),
        category: document.getElementById('communityCategory').value,
        privacy: document.getElementById('communityPrivacy').value,
        tags: document.getElementById('communityTags').value.split(',').map(tag => tag.trim()).filter(tag => tag),
        rules: [],
        createdBy: currentUserHandle
    };
    
    // Collect rules
    const ruleInputs = document.querySelectorAll('#rulesContainer input[type="text"]');
    ruleInputs.forEach(input => {
        if (input.value.trim()) {
            formData.rules.push(input.value.trim());
        }
    });
    
    try {
        const response = await authFetch('/api/communities', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Community created successfully!', 'success');
            hideCreateCommunityModal();
            loadCommunities(); // Refresh
        } else {
            showToast(data.message || 'Failed to create community', 'error');
        }
    } catch (error) {
        console.error('Error creating community:', error);
        showToast('Failed to create community', 'error');
    }
}

function addRule() {
    const rulesContainer = document.getElementById('rulesContainer');
    const ruleDiv = document.createElement('div');
    ruleDiv.className = 'flex gap-3 dynamic-rule';
    ruleDiv.innerHTML = `
        <input type="text" placeholder="Enter a community rule..."
               class="flex-1 px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-slate-400 focus:outline-none focus:border-primary">
        <button type="button" onclick="this.parentElement.remove()" class="px-4 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors">
            <span class="material-symbols-outlined">remove</span>
        </button>
    `;
    rulesContainer.appendChild(ruleDiv);
}

async function joinCommunity(communityId) {
    try {
        const response = await authFetch(`/api/communities/${communityId}/join`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: currentUserHandle })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Successfully joined community!', 'success');
            loadCommunities(); // Refresh
        } else {
            showToast(data.message || 'Failed to join community', 'error');
        }
    } catch (error) {
        console.error('Error joining community:', error);
        showToast('Failed to join community', 'error');
    }
}

async function showCommunityDetails(communityId) {
    try {
        const response = await authFetch(`/api/communities/${communityId}/details`);
        const data = await response.json();
        
        if (!data.success) {
            showToast('Failed to load community details', 'error');
            return;
        }
        
        const community = data.community;
        const isMember = myCommunities.some(c => c._id === communityId);
        
        const modal = document.getElementById('communityDetailsModal');
        const content = document.getElementById('communityDetailsContent');
        
        content.innerHTML = `
            <div class="flex items-start justify-between mb-6">
                <div class="flex items-center gap-4">
                    <div class="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center">
                        <span class="material-symbols-outlined text-primary text-3xl">diversity_3</span>
                    </div>
                    <div>
                        <h3 class="text-2xl font-bold text-white">${community.name}</h3>
                        <p class="text-slate-400">${community.category} • ${community.memberCount || 0} members</p>
                    </div>
                </div>
                <button onclick="hideCommunityDetailsModal()" class="text-white/60 hover:text-white">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            
            <div class="space-y-6">
                <div>
                    <h4 class="text-lg font-semibold text-white mb-2">Description</h4>
                    <p class="text-slate-300">${community.description}</p>
                </div>
                
                ${community.rules && community.rules.length > 0 ? `
                    <div>
                        <h4 class="text-lg font-semibold text-white mb-2">Community Rules</h4>
                        <ul class="space-y-2">
                            ${community.rules.map((rule, index) => `
                                <li class="flex items-start gap-2 text-slate-300">
                                    <span class="text-primary font-bold">${index + 1}.</span>
                                    <span>${rule}</span>
                                </li>
                            `).join('')}
                        </ul>
                    </div>
                ` : ''}
                
                ${community.tags && community.tags.length > 0 ? `
                    <div>
                        <h4 class="text-lg font-semibold text-white mb-2">Tags</h4>
                        <div class="flex flex-wrap gap-2">
                            ${community.tags.map(tag => `
                                <span class="px-3 py-1 rounded-full bg-primary/20 text-primary text-sm">
                                    #${tag}
                                </span>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
                
                <div class="flex gap-3 pt-4">
                    ${isMember ? `
                        <button onclick="openCommunity('${community._id}')" class="flex-1 px-6 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold transition-colors">
                            Open Community
                        </button>
                        <button onclick="leaveCommunity('${community._id}')" class="px-6 py-3 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors">
                            Leave
                        </button>
                    ` : `
                        <button onclick="joinCommunity('${community._id}')" class="flex-1 px-6 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold transition-colors">
                            Join Community
                        </button>
                    `}
                </div>
            </div>
        `;
        
        modal.classList.remove('hidden');
        
    } catch (error) {
        console.error('Error loading community details:', error);
        showToast('Failed to load community details', 'error');
    }
}

function hideCommunityDetailsModal() {
    document.getElementById('communityDetailsModal').classList.add('hidden');
}

async function leaveCommunity(communityId) {
    if (!confirm('Are you sure you want to leave this community?')) {
        return;
    }
    
    try {
        const response = await authFetch(`/api/communities/${communityId}/leave`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: currentUserHandle })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Left community successfully', 'success');
            hideCommunityDetailsModal();
            loadCommunities(); // Refresh
        } else {
            showToast(data.message || 'Failed to leave community', 'error');
        }
    } catch (error) {
        console.error('Error leaving community:', error);
        showToast('Failed to leave community', 'error');
    }
}

function openCommunity(communityId) {
    // For now, redirect to a community chat page (to be implemented)
    window.location.href = `community-chat.html?communityId=${communityId}`;
}

function filterCommunities() {
    const searchTerm = document.getElementById('communitySearch').value.toLowerCase();
    const categoryFilter = document.getElementById('categoryFilter').value;
    const sortFilter = document.getElementById('sortFilter').value;
    
    let filteredCommunities = [...allCommunities];
    
    // Apply search filter
    if (searchTerm) {
        filteredCommunities = filteredCommunities.filter(community =>
            community.name.toLowerCase().includes(searchTerm) ||
            community.description.toLowerCase().includes(searchTerm) ||
            (community.tags && community.tags.some(tag => tag.toLowerCase().includes(searchTerm)))
        );
    }
    
    // Apply category filter
    if (categoryFilter) {
        filteredCommunities = filteredCommunities.filter(community =>
            community.category === categoryFilter
        );
    }
    
    // Apply sorting
    switch (sortFilter) {
        case 'newest':
            filteredCommunities.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
        case 'active':
            filteredCommunities.sort((a, b) => (b.postCount || 0) - (a.postCount || 0));
            break;
        case 'members':
            filteredCommunities.sort((a, b) => (b.memberCount || 0) - (a.memberCount || 0));
            break;
        default: // popular
            filteredCommunities.sort((a, b) => 
                ((b.memberCount || 0) + (b.postCount || 0)) - ((a.memberCount || 0) + (a.postCount || 0))
            );
    }
    
    // Update discover communities display
    const container = document.getElementById('discoverCommunitiesList');
    const discoverCommunities = filteredCommunities.filter(community => 
        !myCommunities.some(myCommunity => myCommunity._id === community._id)
    );
    
    if (discoverCommunities.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-8">
                <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-500/20 flex items-center justify-center">
                    <span class="material-symbols-outlined text-slate-400 text-2xl">search_off</span>
                </div>
                <p class="text-slate-400">No communities found matching your criteria</p>
            </div>
        `;
    } else {
        container.innerHTML = discoverCommunities.map(community => renderCommunityCard(community, false)).join('');
    }
}

// Utility functions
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