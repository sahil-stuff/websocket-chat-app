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

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    if (!currentUserHandle) {
        window.location.href = 'login.html';
        return;
    }

    // Setup event listeners
    setupEventListeners();
    
    // Load trending hashtags
    loadTrendingHashtags();
});

function setupEventListeners() {
    const searchInput = document.getElementById('hashtagSearch');
    const searchBtn = document.getElementById('searchBtn');
    
    // Search button click
    searchBtn.addEventListener('click', performSearch);
    
    // Enter key in search input
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            performSearch();
        }
    });
    
    // Real-time search suggestions (optional)
    searchInput.addEventListener('input', debounce(showSearchSuggestions, 300));
}

async function performSearch() {
    const searchInput = document.getElementById('hashtagSearch');
    const query = searchInput.value.trim();
    
    if (!query) {
        showToast('Please enter a hashtag to search', 'warning');
        return;
    }
    
    // Remove # if user added it
    const hashtag = query.startsWith('#') ? query.slice(1) : query;
    
    try {
        const response = await authFetch(`/api/hashtags/search?q=${encodeURIComponent(hashtag)}`);
        const data = await response.json();
        
        if (data.success) {
            displaySearchResults(hashtag, data.results);
        } else {
            showToast(data.message || 'Search failed', 'error');
        }
    } catch (error) {
        console.error('Search error:', error);
        showToast('Search failed', 'error');
    }
}

function displaySearchResults(hashtag, results) {
    const searchResults = document.getElementById('searchResults');
    const searchResultsTitle = document.getElementById('searchResultsTitle');
    const searchResultsContent = document.getElementById('searchResultsContent');
    
    searchResultsTitle.innerHTML = `
        <span class="material-symbols-outlined text-primary">search</span>
        Results for #${hashtag}
        <span class="text-sm font-normal text-slate-400">(${results.length} found)</span>
    `;
    
    if (results.length === 0) {
        searchResultsContent.innerHTML = `
            <div class="text-center py-8">
                <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-500/20 flex items-center justify-center">
                    <span class="material-symbols-outlined text-slate-400 text-2xl">search_off</span>
                </div>
                <h3 class="text-lg font-semibold text-white mb-2">No results found</h3>
                <p class="text-slate-400 mb-4">No messages found with #${hashtag}</p>
                <button onclick="createHashtagPost('${hashtag}')" class="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold transition-colors">
                    Create first post with #${hashtag}
                </button>
            </div>
        `;
    } else {
        searchResultsContent.innerHTML = results.map(result => renderSearchResult(result)).join('');
    }
    
    searchResults.classList.remove('hidden');
    searchResults.scrollIntoView({ behavior: 'smooth' });
}

function renderSearchResult(result) {
    const timeAgo = formatTimeAgo(result.timestamp);
    const hashtags = extractHashtags(result.text);
    
    return `
        <div class="p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/10">
            <div class="flex items-start gap-3">
                <div class="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <span class="material-symbols-outlined text-primary">person</span>
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2 mb-2">
                        <span class="font-semibold text-white">@${result.sender}</span>
                        <span class="text-slate-400 text-sm">${timeAgo}</span>
                        ${result.chatType === 'group' ? `
                            <span class="px-2 py-1 rounded-full bg-purple-500/20 text-purple-400 text-xs">
                                ${result.groupName || 'Group'}
                            </span>
                        ` : ''}
                    </div>
                    <div class="text-white mb-2">${highlightHashtags(result.text)}</div>
                    <div class="flex flex-wrap gap-2">
                        ${hashtags.map(tag => `
                            <button onclick="searchHashtag('${tag}')" class="px-2 py-1 rounded-full bg-primary/20 text-primary hover:bg-primary/30 transition-colors text-xs">
                                #${tag}
                            </button>
                        `).join('')}
                    </div>
                </div>
                <button onclick="openChat('${result.chatId}', '${result.chatType}')" class="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 transition-colors">
                    <span class="material-symbols-outlined text-lg">arrow_forward</span>
                </button>
            </div>
        </div>
    `;
}

async function loadTrendingHashtags() {
    try {
        const response = await authFetch('/api/hashtags/trending');
        const data = await response.json();
        
        if (data.success) {
            displayTrendingHashtags(data.hashtags);
        }
    } catch (error) {
        console.error('Error loading trending hashtags:', error);
        // Show fallback trending hashtags
        displayTrendingHashtags([
            { tag: 'general', count: 42, growth: 15 },
            { tag: 'tech', count: 38, growth: 22 },
            { tag: 'gaming', count: 31, growth: 8 },
            { tag: 'music', count: 28, growth: 12 },
            { tag: 'food', count: 25, growth: 5 },
            { tag: 'travel', count: 19, growth: 18 }
        ]);
    }
}

function displayTrendingHashtags(hashtags) {
    const container = document.getElementById('trendingHashtags');
    
    if (!hashtags || hashtags.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-8">
                <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-orange-500/20 flex items-center justify-center">
                    <span class="material-symbols-outlined text-orange-400 text-2xl">trending_up</span>
                </div>
                <p class="text-slate-400">No trending hashtags yet</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = hashtags.map((hashtag, index) => {
        const colors = [
            'from-red-500/20 to-pink-500/20 border-red-500/30 text-red-400',
            'from-blue-500/20 to-cyan-500/20 border-blue-500/30 text-blue-400',
            'from-green-500/20 to-emerald-500/20 border-green-500/30 text-green-400',
            'from-purple-500/20 to-violet-500/20 border-purple-500/30 text-purple-400',
            'from-yellow-500/20 to-orange-500/20 border-yellow-500/30 text-yellow-400',
            'from-indigo-500/20 to-blue-500/20 border-indigo-500/30 text-indigo-400'
        ];
        
        const colorClass = colors[index % colors.length];
        const trendIcon = hashtag.growth > 10 ? 'trending_up' : hashtag.growth > 0 ? 'trending_flat' : 'trending_down';
        const trendColor = hashtag.growth > 10 ? 'text-green-400' : hashtag.growth > 0 ? 'text-yellow-400' : 'text-red-400';
        
        return `
            <div onclick="searchHashtag('${hashtag.tag}')" class="p-4 rounded-xl bg-gradient-to-br ${colorClass} border cursor-pointer hover:scale-105 transition-all">
                <div class="flex items-center justify-between mb-2">
                    <span class="font-bold text-lg">#${hashtag.tag}</span>
                    <span class="material-symbols-outlined ${trendColor}">${trendIcon}</span>
                </div>
                <div class="text-sm opacity-80">
                    ${hashtag.count} posts
                    ${hashtag.growth !== undefined ? `
                        <span class="${trendColor}">
                            ${hashtag.growth > 0 ? '+' : ''}${hashtag.growth}%
                        </span>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function searchHashtag(hashtag) {
    document.getElementById('hashtagSearch').value = hashtag;
    performSearch();
}

function searchCategory(category) {
    const categoryHashtags = {
        technology: ['tech', 'programming', 'ai', 'coding', 'software', 'web'],
        entertainment: ['movies', 'music', 'gaming', 'tv', 'netflix', 'youtube'],
        lifestyle: ['health', 'fitness', 'food', 'travel', 'fashion', 'beauty'],
        sports: ['football', 'basketball', 'soccer', 'tennis', 'baseball', 'hockey'],
        education: ['learning', 'study', 'science', 'books', 'university', 'school'],
        business: ['startup', 'marketing', 'finance', 'entrepreneur', 'business', 'work']
    };
    
    const hashtags = categoryHashtags[category] || [];
    if (hashtags.length > 0) {
        // Search for the first hashtag in the category
        searchHashtag(hashtags[0]);
    }
}

async function createHashtagPost(hashtag) {
    // For now, redirect to chat-list to start a conversation
    // In the future, this could open a dedicated post creation modal
    showToast(`Start a conversation and use #${hashtag} in your message!`, 'info');
    setTimeout(() => {
        window.location.href = 'chat-list.html';
    }, 2000);
}

function openChat(chatId, chatType) {
    if (chatType === 'group') {
        window.location.href = `group-chat.html?groupId=${chatId}`;
    } else {
        localStorage.setItem('activeChatId', chatId);
        window.location.href = 'chat.html';
    }
}

// Utility functions
function extractHashtags(text) {
    const hashtagRegex = /#(\w+)/g;
    const hashtags = [];
    let match;
    
    while ((match = hashtagRegex.exec(text)) !== null) {
        hashtags.push(match[1]);
    }
    
    return [...new Set(hashtags)]; // Remove duplicates
}

function highlightHashtags(text) {
    return text.replace(/#(\w+)/g, '<span class="text-primary font-semibold">#$1</span>');
}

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
    
    return date.toLocaleDateString();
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

async function showSearchSuggestions() {
    const searchInput = document.getElementById('hashtagSearch');
    const query = searchInput.value.trim();
    
    if (query.length < 2) return;
    
    // This would typically fetch suggestions from the server
    // For now, we'll skip this feature
}

function showToast(message, type = 'info') {
    // Create toast notification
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
    
    // Animate in
    setTimeout(() => {
        toast.classList.remove('translate-x-full');
    }, 100);
    
    // Animate out and remove
    setTimeout(() => {
        toast.classList.add('translate-x-full');
        setTimeout(() => {
            if (document.body.contains(toast)) {
                document.body.removeChild(toast);
            }
        }, 300);
    }, 3000);
}