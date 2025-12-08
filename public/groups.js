// Helper function for authenticated fetch
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (token) {
        options.headers = options.headers || {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, options);
}

document.addEventListener('DOMContentLoaded', function() {
// groups.js - Group chat UI logic
// Assumes user handle is stored in localStorage.chatHandle

    const createGroupForm = document.getElementById('createGroupForm');
    const groupName = document.getElementById('groupName');
    const groupDesc = document.getElementById('groupDesc');
    const groupMembers = document.getElementById('groupMembers');
    const myGroupsDiv = document.getElementById('myGroups');
    const handle = localStorage.chatHandle;

    function fetchGroups() {
        authFetch(`/api/groups/${handle}`)
            .then(res => res.json())
            .then(data => renderGroups(data.groups || []));
    }

    createGroupForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const name = groupName.value.trim();
        const description = groupDesc.value.trim();
        const members = groupMembers.value.split(',').map(h => h.trim()).filter(h => h && h !== handle);
        authFetch('/api/groups', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, description, members, createdBy: handle })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                groupName.value = '';
                groupDesc.value = '';
                groupMembers.value = '';
                fetchGroups();
            } else {
                alert(data.message || 'Failed to create group.');
            }
        });
    });

    function renderGroups(groups) {
        if (!groups.length) {
            myGroupsDiv.innerHTML = '<p class="text-slate-400 text-center py-8">No groups yet. Create one to get started!</p>';
            return;
        }
        myGroupsDiv.innerHTML = groups.map(g => {
            console.log('Group:', g.name, 'ID:', g._id);
            const userRole = g.members.find(m=>m.handle===handle)?.role || 'user';
            const roleColors = {
                admin: 'text-yellow-400',
                moderator: 'text-blue-400',
                user: 'text-slate-400'
            };
            return `
                <div onclick="openGroup('${g._id}', '${g.name}')" class="flex items-center gap-4 p-4 rounded-2xl cursor-pointer transition-all duration-300 hover:transform hover:-translate-y-1" style="background: rgba(0,0,0,0.4); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.1);">
                    <div class="w-14 h-14 rounded-full bg-primary/30 flex items-center justify-center">
                        <span class="material-symbols-outlined text-3xl text-primary">group</span>
                    </div>
                    <div class="flex-1">
                        <div class="text-white font-semibold text-lg">${g.name}</div>
                        <div class="text-slate-400 text-sm">${g.members.length} members • <span class="${roleColors[userRole]}">${userRole}</span></div>
                    </div>
                    <button class="flex h-10 w-10 items-center justify-center rounded-full text-white bg-primary hover:bg-primary/80 transition-colors">
                        <span class="material-symbols-outlined">arrow_forward</span>
                    </button>
                </div>
            `;
        }).join('');
    }
    
    window.openGroup = function(groupId, groupName) {
        console.log('Opening group:', groupName, 'with ID:', groupId);
        if (!groupId || groupId === 'undefined') {
            alert('Group ID is missing! Cannot open group.');
            return;
        }
        window.location.href = `group-chat.html?groupId=${groupId}`;
    };

    fetchGroups();
});
