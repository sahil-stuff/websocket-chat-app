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
let currentGroup = null;
let currentUserRole = 'user';
let currentUserHandle = localStorage.getItem('chatHandle');

document.addEventListener('DOMContentLoaded', function() {
    // Get group ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const groupId = urlParams.get('groupId');
    
    if (!groupId) {
        showToast('No group ID provided', 'error');
        window.history.back();
        return;
    }

    // Load group details
    loadGroupDetails(groupId);
    
    // Setup event listeners
    setupEventListeners();
});

async function loadGroupDetails(groupId) {
    try {
        const response = await authFetch(`/api/groups/${groupId}/details`);
        const data = await response.json();
        
        if (!data.success) {
            showToast(data.message || 'Failed to load group details', 'error');
            return;
        }
        
        currentGroup = data.group;
        const userMember = currentGroup.members.find(m => m.handle === currentUserHandle);
        currentUserRole = userMember ? userMember.role : 'user';
        
        renderGroupInfo();
        renderMembers();
        renderJoinRequests();
        setupRoleBasedUI();
        
    } catch (error) {
        console.error('Error loading group details:', error);
        showToast('Failed to load group details', 'error');
    }
}

function renderGroupInfo() {
    document.getElementById('groupTitle').textContent = currentGroup.name;
    document.getElementById('groupName').textContent = currentGroup.name;
    document.getElementById('groupDescription').textContent = currentGroup.description || 'No description';
    document.getElementById('memberCount').textContent = `${currentGroup.members.length} members`;
    document.getElementById('groupCreated').textContent = `Created ${formatDate(currentGroup.createdAt)}`;
    document.getElementById('groupType').textContent = currentGroup.type || 'Public';
    
    // Update group type select if user has permissions
    const groupTypeSelect = document.getElementById('groupTypeSelect');
    if (groupTypeSelect) {
        groupTypeSelect.value = currentGroup.type || 'public';
    }
}

function renderMembers() {
    const membersList = document.getElementById('membersList');
    
    if (!currentGroup.members || currentGroup.members.length === 0) {
        membersList.innerHTML = '<p class="text-slate-400 text-center py-4">No members found</p>';
        return;
    }
    
    // Sort members by role (admin, moderator, user)
    const sortedMembers = [...currentGroup.members].sort((a, b) => {
        const roleOrder = { admin: 0, moderator: 1, user: 2 };
        return roleOrder[a.role] - roleOrder[b.role];
    });
    
    membersList.innerHTML = sortedMembers.map(member => {
        const roleColors = {
            admin: 'text-yellow-400 bg-yellow-400/20',
            moderator: 'text-blue-400 bg-blue-400/20',
            user: 'text-slate-400 bg-slate-400/20'
        };
        
        const roleIcons = {
            admin: 'admin_panel_settings',
            moderator: 'shield',
            user: 'person'
        };
        
        const canManage = (currentUserRole === 'admin') || 
                         (currentUserRole === 'moderator' && member.role === 'user');
        
        return `
            <div class="flex items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
                <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                        <span class="material-symbols-outlined text-primary">${roleIcons[member.role]}</span>
                    </div>
                    <div>
                        <div class="text-white font-semibold">
                            ${member.handle}
                            ${member.handle === currentUserHandle ? ' (You)' : ''}
                        </div>
                        <div class="flex items-center gap-2">
                            <span class="px-2 py-1 rounded-full text-xs font-medium ${roleColors[member.role]}">
                                ${member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                            </span>
                            ${member.joinedAt ? `<span class="text-slate-400 text-xs">Joined ${formatDate(member.joinedAt)}</span>` : ''}
                        </div>
                    </div>
                </div>
                ${canManage && member.handle !== currentUserHandle ? `
                    <button onclick="showMemberActions('${member.handle}', '${member.role}')" 
                            class="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 transition-colors">
                        <span class="material-symbols-outlined text-lg">more_vert</span>
                    </button>
                ` : ''}
            </div>
        `;
    }).join('');
}

async function renderJoinRequests() {
    if (currentUserRole !== 'admin' && currentUserRole !== 'moderator') {
        return;
    }
    
    try {
        const response = await authFetch(`/api/groups/${currentGroup._id}/join-requests`);
        const data = await response.json();
        
        if (!data.success) return;
        
        const requests = data.requests || [];
        const joinRequestsSection = document.getElementById('joinRequestsSection');
        const joinRequestsList = document.getElementById('joinRequestsList');
        const requestCount = document.getElementById('requestCount');
        
        if (requests.length === 0) {
            joinRequestsSection.classList.add('hidden');
            return;
        }
        
        joinRequestsSection.classList.remove('hidden');
        requestCount.textContent = requests.length;
        
        joinRequestsList.innerHTML = requests.map(request => `
            <div class="flex items-center justify-between p-4 rounded-xl bg-white/5">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-yellow-400/20 flex items-center justify-center">
                        <span class="material-symbols-outlined text-yellow-400">person</span>
                    </div>
                    <div>
                        <div class="text-white font-semibold">${request.handle}</div>
                        <div class="text-slate-400 text-sm">Requested ${formatDate(request.requestedAt)}</div>
                    </div>
                </div>
                <div class="flex gap-2">
                    <button onclick="handleJoinRequest('${request.handle}', 'approve')" 
                            class="px-3 py-1 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors">
                        Approve
                    </button>
                    <button onclick="handleJoinRequest('${request.handle}', 'reject')" 
                            class="px-3 py-1 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors">
                        Reject
                    </button>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading join requests:', error);
    }
}

function setupRoleBasedUI() {
    // Show/hide elements based on user role
    const isAdmin = currentUserRole === 'admin';
    const isModerator = currentUserRole === 'moderator';
    const canManage = isAdmin || isModerator;
    
    // Edit group button
    if (canManage) {
        document.getElementById('editGroupBtn').classList.remove('hidden');
    }
    
    // Group settings section
    if (canManage) {
        document.getElementById('groupSettingsSection').classList.remove('hidden');
    }
    
    // Danger zone (admin only)
    if (isAdmin) {
        document.getElementById('dangerZoneSection').classList.remove('hidden');
    }
}

function setupEventListeners() {
    // Invite members
    document.getElementById('inviteMembersBtn').addEventListener('click', showInviteModal);
    document.getElementById('sendInvitesBtn').addEventListener('click', sendInvites);
    document.getElementById('cancelInviteBtn').addEventListener('click', hideInviteModal);
    
    // Leave group
    document.getElementById('leaveGroupBtn').addEventListener('click', leaveGroup);
    
    // Delete group
    document.getElementById('deleteGroupBtn').addEventListener('click', deleteGroup);
    
    // Group settings
    document.getElementById('groupTypeSelect').addEventListener('change', updateGroupSettings);
    document.getElementById('messagePermissions').addEventListener('change', updateGroupSettings);
    
    // Close modals on outside click
    document.getElementById('inviteModal').addEventListener('click', (e) => {
        if (e.target.id === 'inviteModal') hideInviteModal();
    });
    
    document.getElementById('memberModal').addEventListener('click', (e) => {
        if (e.target.id === 'memberModal') hideMemberModal();
    });
}

function showInviteModal() {
    document.getElementById('inviteModal').classList.remove('hidden');
    document.getElementById('inviteInput').focus();
}

function hideInviteModal() {
    document.getElementById('inviteModal').classList.add('hidden');
    document.getElementById('inviteInput').value = '';
}

async function sendInvites() {
    const input = document.getElementById('inviteInput').value.trim();
    if (!input) {
        showToast('Please enter usernames to invite', 'error');
        return;
    }
    
    const usernames = input.split(',').map(u => u.trim()).filter(u => u);
    
    try {
        const response = await authFetch(`/api/groups/${currentGroup._id}/invite`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usernames, invitedBy: currentUserHandle })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Invitations sent successfully', 'success');
            hideInviteModal();
            loadGroupDetails(currentGroup._id); // Refresh
        } else {
            showToast(data.message || 'Failed to send invitations', 'error');
        }
    } catch (error) {
        console.error('Error sending invites:', error);
        showToast('Failed to send invitations', 'error');
    }
}

function showMemberActions(memberHandle, memberRole) {
    const modal = document.getElementById('memberModal');
    const title = document.getElementById('memberModalTitle');
    const content = document.getElementById('memberModalContent');
    
    title.textContent = `Actions for ${memberHandle}`;
    
    const actions = [];
    
    // Role management (admin only, or moderator for regular users)
    if (currentUserRole === 'admin' || (currentUserRole === 'moderator' && memberRole === 'user')) {
        if (memberRole === 'user') {
            actions.push({
                text: 'Promote to Moderator',
                icon: 'shield',
                color: 'blue',
                action: () => changeRole(memberHandle, 'moderator')
            });
        }
        
        if (currentUserRole === 'admin' && memberRole === 'moderator') {
            actions.push({
                text: 'Promote to Admin',
                icon: 'admin_panel_settings',
                color: 'yellow',
                action: () => changeRole(memberHandle, 'admin')
            });
            actions.push({
                text: 'Demote to User',
                icon: 'person',
                color: 'slate',
                action: () => changeRole(memberHandle, 'user')
            });
        }
        
        if (currentUserRole === 'admin' && memberRole === 'admin') {
            actions.push({
                text: 'Demote to Moderator',
                icon: 'shield',
                color: 'blue',
                action: () => changeRole(memberHandle, 'moderator')
            });
        }
    }
    
    // Remove member
    if (currentUserRole === 'admin' || (currentUserRole === 'moderator' && memberRole === 'user')) {
        actions.push({
            text: 'Remove from Group',
            icon: 'person_remove',
            color: 'red',
            action: () => removeMember(memberHandle)
        });
    }
    
    // Report member (for all users)
    actions.push({
        text: 'Report Member',
        icon: 'flag',
        color: 'orange',
        action: () => reportMember(memberHandle)
    });
    
    content.innerHTML = actions.map(action => `
        <button onclick="${action.action.toString().replace('function ', '').replace('()', `('${memberHandle}')`)}; hideMemberModal()" 
                class="w-full flex items-center gap-3 p-3 rounded-xl bg-${action.color}-500/10 hover:bg-${action.color}-500/20 text-${action.color}-400 transition-colors">
            <span class="material-symbols-outlined">${action.icon}</span>
            ${action.text}
        </button>
    `).join('') + `
        <button onclick="hideMemberModal()" 
                class="w-full flex items-center justify-center gap-3 p-3 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors">
            Cancel
        </button>
    `;
    
    modal.classList.remove('hidden');
}

function hideMemberModal() {
    document.getElementById('memberModal').classList.add('hidden');
}

async function changeRole(memberHandle, newRole) {
    try {
        const response = await authFetch(`/api/groups/${currentGroup._id}/change-role`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                memberHandle, 
                newRole, 
                changedBy: currentUserHandle 
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast(`${memberHandle} role changed to ${newRole}`, 'success');
            loadGroupDetails(currentGroup._id); // Refresh
        } else {
            showToast(data.message || 'Failed to change role', 'error');
        }
    } catch (error) {
        console.error('Error changing role:', error);
        showToast('Failed to change role', 'error');
    }
}

async function removeMember(memberHandle) {
    if (!confirm(`Are you sure you want to remove ${memberHandle} from the group?`)) {
        return;
    }
    
    try {
        const response = await authFetch(`/api/groups/${currentGroup._id}/remove-member`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                memberHandle, 
                removedBy: currentUserHandle 
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast(`${memberHandle} removed from group`, 'success');
            loadGroupDetails(currentGroup._id); // Refresh
        } else {
            showToast(data.message || 'Failed to remove member', 'error');
        }
    } catch (error) {
        console.error('Error removing member:', error);
        showToast('Failed to remove member', 'error');
    }
}

async function reportMember(memberHandle) {
    const reason = prompt(`Why are you reporting ${memberHandle}?`);
    if (!reason || !reason.trim()) return;
    
    try {
        const response = await authFetch(`/api/groups/${currentGroup._id}/report-member`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                reportedHandle: memberHandle,
                reason: reason.trim(),
                reportedBy: currentUserHandle 
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Report submitted successfully', 'success');
        } else {
            showToast(data.message || 'Failed to submit report', 'error');
        }
    } catch (error) {
        console.error('Error reporting member:', error);
        showToast('Failed to submit report', 'error');
    }
}

async function handleJoinRequest(handle, action) {
    try {
        const response = await authFetch(`/api/groups/${currentGroup._id}/join-request/${action}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                handle, 
                handledBy: currentUserHandle 
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast(`Join request ${action}d`, 'success');
            renderJoinRequests(); // Refresh requests
            if (action === 'approve') {
                loadGroupDetails(currentGroup._id); // Refresh members
            }
        } else {
            showToast(data.message || `Failed to ${action} request`, 'error');
        }
    } catch (error) {
        console.error(`Error ${action}ing request:`, error);
        showToast(`Failed to ${action} request`, 'error');
    }
}

async function updateGroupSettings() {
    const groupType = document.getElementById('groupTypeSelect').value;
    const messagePermissions = document.getElementById('messagePermissions').value;
    
    try {
        const response = await authFetch(`/api/groups/${currentGroup._id}/settings`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                type: groupType,
                messagePermissions,
                updatedBy: currentUserHandle 
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Group settings updated', 'success');
            currentGroup.type = groupType;
            currentGroup.messagePermissions = messagePermissions;
        } else {
            showToast(data.message || 'Failed to update settings', 'error');
        }
    } catch (error) {
        console.error('Error updating settings:', error);
        showToast('Failed to update settings', 'error');
    }
}

async function leaveGroup() {
    if (!confirm('Are you sure you want to leave this group?')) {
        return;
    }
    
    try {
        const response = await authFetch(`/api/groups/${currentGroup._id}/leave`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: currentUserHandle })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Left group successfully', 'success');
            window.location.href = 'groups.html';
        } else {
            showToast(data.message || 'Failed to leave group', 'error');
        }
    } catch (error) {
        console.error('Error leaving group:', error);
        showToast('Failed to leave group', 'error');
    }
}

async function deleteGroup() {
    if (!confirm('Are you sure you want to delete this group? This action cannot be undone.')) {
        return;
    }
    
    const confirmText = prompt('Type "DELETE" to confirm group deletion:');
    if (confirmText !== 'DELETE') {
        showToast('Group deletion cancelled', 'info');
        return;
    }
    
    try {
        const response = await authFetch(`/api/groups/${currentGroup._id}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ deletedBy: currentUserHandle })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Group deleted successfully', 'success');
            window.location.href = 'groups.html';
        } else {
            showToast(data.message || 'Failed to delete group', 'error');
        }
    } catch (error) {
        console.error('Error deleting group:', error);
        showToast('Failed to delete group', 'error');
    }
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'today';
    if (diffDays === 1) return 'yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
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
            document.body.removeChild(toast);
        }, 300);
    }, 3000);
}