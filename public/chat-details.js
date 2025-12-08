// Helper function for authenticated fetch
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (token) {
        options.headers = options.headers || {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, options);
}

// chat-details.js - Group chat details and management page
const urlParams = new URLSearchParams(window.location.search);
const groupId = urlParams.get('groupId');
const handle = localStorage.chatHandle;

const groupNameEl = document.getElementById('groupName');
const groupDescriptionEl = document.getElementById('groupDescription');
const groupAvatarEl = document.getElementById('groupAvatar');
const memberListEl = document.getElementById('memberList');
const addMemberInput = document.getElementById('addMemberInput');
const addMemberBtn = document.getElementById('addMemberBtn');
const exitGroupBtn = document.getElementById('exitGroupBtn');

let group = null;

// Store chat and online user lists for modal
let previousChats = [];
let onlineUsers = [];
let addMemberSelected = new Set();

// Fetch previous chats (people user has chatted with)
async function fetchPreviousChats() {
    const res = await authFetch(`/api/chats/${handle}`);
    const data = await res.json();
    if (data.success && Array.isArray(data.chats)) {
        // Flatten all participants except self
        const people = new Set();
        data.chats.forEach(chat => {
            (chat.participants || []).forEach(h => { if (h !== handle) people.add(h); });
        });
        previousChats = Array.from(people);
    } else {
        previousChats = [];
    }
}

// Fetch online users
async function fetchOnlineUsers() {
    const res = await authFetch('/api/online-users');
    const data = await res.json();
    if (data.success && Array.isArray(data.users)) {
        onlineUsers = data.users.filter(h => h !== handle);
    } else {
        onlineUsers = [];
    }
}

// Render add-member modal lists
function renderAddMemberModal(filter = '') {
    const chatListEl = document.getElementById('addMemberChatList');
    const onlineListEl = document.getElementById('addMemberSuggestedList');
    if (!chatListEl || !onlineListEl) return;
    // Filter out current group members
    const groupHandles = (group?.members || []).map(m => m.handle);
    // Filter and render previous chats
    let filteredChats = previousChats.filter(h => !groupHandles.includes(h));
    // Filter and render online users
    let filteredOnline = onlineUsers.filter(h => !groupHandles.includes(h));
    if (filter) {
        const f = filter.toLowerCase();
        filteredChats = filteredChats.filter(h => h.toLowerCase().includes(f));
        filteredOnline = filteredOnline.filter(h => h.toLowerCase().includes(f));
    }
    chatListEl.innerHTML = filteredChats.length ? filteredChats.map(h =>
        `<li><label style='width:100%;display:flex;align-items:center;gap:10px;'><input type='checkbox' class='add-member-checkbox' value='${h}' ${addMemberSelected.has(h) ? 'checked' : ''}> <span style='flex:1;'>${h}</span></label></li>`
    ).join('') : '<li style="color:#888;">No previous chats found.</li>';
    onlineListEl.innerHTML = filteredOnline.length ? filteredOnline.map(h =>
        `<li><label style='width:100%;display:flex;align-items:center;gap:10px;'><input type='checkbox' class='add-member-checkbox' value='${h}' ${addMemberSelected.has(h) ? 'checked' : ''}> <span style='flex:1;'>${h}</span></label></li>`
    ).join('') : '<li style="color:#888;">No online users found.</li>';
    // Bind checkbox events
    document.querySelectorAll('.add-member-checkbox').forEach(cb => {
        cb.onchange = function() {
            if (this.checked) addMemberSelected.add(this.value);
            else addMemberSelected.delete(this.value);
        };
    });
}

// Open add-member modal and populate lists
window.openAddMemberModal = async function() {
    addMemberSelected = new Set();
    await fetchPreviousChats();
    await fetchOnlineUsers();
    renderAddMemberModal();
    document.getElementById('addMemberModal').style.display = 'flex';
}

// Close modal
document.getElementById('closeAddMemberModal').onclick = function() {
    document.getElementById('addMemberModal').style.display = 'none';
};

// Search/filter in modal
document.getElementById('searchAddMember').oninput = function() {
    renderAddMemberModal(this.value);
};

// Add selected members
document.getElementById('addSelectedMembersBtn').onclick = async function() {
    if (!addMemberSelected.size) return alert('Select at least one user to add.');
    for (const h of addMemberSelected) {
        await authFetch(`/api/groups/${groupId}/add`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: h, adminHandle: handle })
        });
    }
    document.getElementById('addMemberModal').style.display = 'none';
    fetchGroupDetails();
};

function fetchGroupDetails() {
    authFetch(`/api/groups/${handle}`)
        .then(res => res.json())
        .then(data => {
            group = (data.groups || []).find(g => g._id === groupId);
            if (!group) {
                groupNameEl.textContent = 'Group Not Found';
                document.getElementById('groupNameValue').textContent = '';
                document.getElementById('groupDescriptionValue').textContent = '';
                memberListEl.innerHTML = '';
                return;
            }
            groupNameEl.textContent = group.name;
            document.getElementById('groupNameValue').textContent = group.name;
            document.getElementById('groupDescriptionValue').textContent = group.description || '';
            if (groupAvatarEl) groupAvatarEl.src = group.icon ? (group.icon.startsWith('avatars/') ? group.icon : 'uploads/' + group.icon) : 'avatars/group.png';
            renderMembers();
            setupAdminEditing();
        });
}

function renderMembers() {
    if (!group) return;
    const isAdmin = group.members.find(me => me.handle === handle && me.role === 'admin');
    let addMemberRowEl = document.getElementById('addMemberRow');
    memberListEl.innerHTML = group.members.map(m => {
        // Avatar fallback logic
        let avatar = m.photo ? (m.photo.startsWith('avatars/') ? m.photo : 'uploads/' + m.photo) : 'avatars/default.png';
        let roleBadge = m.role === 'admin' ? `<span class='member-role'>Admin</span>` : '';
        let actionBtns = '';
        if (isAdmin && m.handle !== handle) {
            actionBtns += `<button class='member-action-btn remove-btn' title='Remove from group' onclick=\"removeMember('${m.handle}')\"><span>🗑️</span>Remove</button>`;
            if (m.role !== 'admin') {
                actionBtns += `<button class='member-action-btn make-admin-btn' title='Make admin' onclick=\"makeAdmin('${m.handle}')\"><span>⭐</span>Make Admin</button>`;
            } else {
                actionBtns += `<button class='member-action-btn revoke-admin-btn' title='Revoke admin' onclick=\"revokeAdmin('${m.handle}')\"><span>🚫</span>Revoke Admin</button>`;
            }
        } else if (m.handle === handle && m.role === 'admin') {
            roleBadge += ' <span style="color:#888;font-size:0.93em;">(You)</span>';
        }
        return `<li style='transition:background 0.2s;display:flex;align-items:center;'>
            <img src='${avatar}' class='member-avatar' alt='avatar' onerror="this.onerror=null;this.src='avatars/default.png';">
            <span style='color:#2193b0;font-weight:600;'>${m.handle}</span> ${roleBadge}
            <div class='member-actions'>${actionBtns}</div>
        </li>`;
    }).join('');
    // Show add-member row for admins
    if (addMemberRowEl) {
        addMemberRowEl.style.display = isAdmin ? 'flex' : 'none';
    }
// Revoke admin role from a member
window.revokeAdmin = function(memberHandle) {
    authFetch(`/api/groups/${groupId}/role`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle: memberHandle, adminHandle: handle, role: 'member' })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            fetchGroupDetails();
        } else {
            alert(data.message || 'Failed to revoke admin role.');
        }
    });
}
    // Show add-member row for admins
    const addMemberRow = document.getElementById('addMemberRow');
    if (addMemberRow) {
        addMemberRow.style.display = isAdmin ? 'flex' : 'none';
    }
}

function setupAdminEditing() {
    const isAdmin = group.members.find(me => me.handle === handle && me.role === 'admin');
    // Name
    const nameValue = document.getElementById('groupNameValue');
    const nameEdit = document.getElementById('groupNameEdit');
    const editNameBtn = document.getElementById('editNameBtn');
    const saveNameBtn = document.getElementById('saveNameBtn');
    // Desc
    const descValue = document.getElementById('groupDescriptionValue');
    const descEdit = document.getElementById('groupDescriptionEdit');
    const editDescBtn = document.getElementById('editDescBtn');
    const saveDescBtn = document.getElementById('saveDescBtn');
    // Avatar
    const editAvatarBtn = document.getElementById('editAvatarBtn');
    const groupAvatarInput = document.getElementById('groupAvatarInput');
    // Only admin can edit
    if (!isAdmin) {
        [editNameBtn, saveNameBtn, nameEdit, editDescBtn, saveDescBtn, descEdit, editAvatarBtn].forEach(el => { if (el) el.style.display = 'none'; });
        return;
    }
    // Name edit
    if (editNameBtn && nameEdit && nameValue && saveNameBtn) {
        editNameBtn.onclick = () => {
            nameEdit.value = group.name;
            nameValue.style.display = 'none';
            nameEdit.style.display = 'inline-block';
            editNameBtn.style.display = 'none';
            saveNameBtn.style.display = 'inline-block';
            nameEdit.focus();
        };
        saveNameBtn.onclick = () => {
            const newName = nameEdit.value.trim();
            if (!newName) return;
            authFetch(`/api/groups/${groupId}/update`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ adminHandle: handle, name: newName })
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    fetchGroupDetails();
                } else {
                    alert(data.message || 'Failed to update name.');
                }
            });
            nameEdit.style.display = 'none';
            saveNameBtn.style.display = 'none';
            nameValue.style.display = 'inline-block';
            editNameBtn.style.display = 'inline-block';
        };
    }
    // Desc edit
    if (editDescBtn && descEdit && descValue && saveDescBtn) {
        editDescBtn.onclick = () => {
            descEdit.value = group.description || '';
            descValue.style.display = 'none';
            descEdit.style.display = 'inline-block';
            editDescBtn.style.display = 'none';
            saveDescBtn.style.display = 'inline-block';
            descEdit.focus();
        };
        saveDescBtn.onclick = () => {
            const newDesc = descEdit.value.trim();
            authFetch(`/api/groups/${groupId}/update`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ adminHandle: handle, description: newDesc })
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    fetchGroupDetails();
                } else {
                    alert(data.message || 'Failed to update description.');
                }
            });
            descEdit.style.display = 'none';
            saveDescBtn.style.display = 'none';
            descValue.style.display = 'inline-block';
            editDescBtn.style.display = 'inline-block';
        };
    }
    // Avatar edit
    if (editAvatarBtn && groupAvatarInput) {
        editAvatarBtn.onclick = () => {
            groupAvatarInput.click();
        };
        groupAvatarInput.onchange = function() {
            const file = this.files[0];
            if (!file) return;
            const formData = new FormData();
            formData.append('icon', file);
            formData.append('adminHandle', handle);
            authFetch(`/api/groups/${groupId}/icon`, {
                method: 'POST',
                body: formData
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    fetchGroupDetails();
                } else {
                    alert(data.message || 'Failed to update icon.');
                }
            });
        };
    }
}

window.removeMember = function(memberHandle) {
    authFetch(`/api/groups/${groupId}/remove`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle: memberHandle, adminHandle: handle })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            fetchGroupDetails();
        } else {
            alert(data.message || 'Failed to remove member.');
        }
    });
}

window.makeAdmin = function(memberHandle) {
    authFetch(`/api/groups/${groupId}/role`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle: memberHandle, adminHandle: handle, role: 'admin' })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            fetchGroupDetails();
        } else {
            alert(data.message || 'Failed to change role.');
        }
    });
}

// Always re-bind add-member button after DOM updates
function setupAddMemberRow() {
    const addMemberBtn = document.getElementById('addMemberBtn');
    const addMemberInput = document.getElementById('addMemberInput');
    if (addMemberBtn && addMemberInput) {
        addMemberBtn.onclick = function() {
            const newHandle = addMemberInput.value.trim();
            if (!newHandle) return;
            authFetch(`/api/groups/${groupId}/add`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ handle: newHandle, adminHandle: handle })
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    addMemberInput.value = '';
                    fetchGroupDetails();
                } else {
                    alert(data.message || 'Failed to add member.');
                }
            });
        }
    }
}
// Call after rendering members
setupAddMemberRow();

exitGroupBtn.onclick = function() {
    if (confirm('Are you sure you want to exit this group?')) {
        authFetch(`/api/groups/${groupId}/remove`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: handle, adminHandle: handle })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                window.location.href = 'groups.html';
            } else {
                alert(data.message || 'Failed to exit group.');
            }
        });
    }
};

fetchGroupDetails();
