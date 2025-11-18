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
        fetch(`/api/groups/${handle}`)
            .then(res => res.json())
            .then(data => renderGroups(data.groups || []));
    }

    createGroupForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const name = groupName.value.trim();
        const description = groupDesc.value.trim();
        const members = groupMembers.value.split(',').map(h => h.trim()).filter(h => h && h !== handle);
        fetch('/api/groups', {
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
            myGroupsDiv.innerHTML = '<em>No groups yet.</em>';
            return;
        }
        myGroupsDiv.innerHTML = '<ul>' + groups.map(g => {
            console.log('Group:', g.name, 'ID:', g._id);
            return `<li><b>${g.name}</b> (${g.members.length} members)
                <button onclick="openGroup('${g._id}', '${g.name}')">Open</button>
                <span style='font-size:0.9em;color:#888;'>[${g.members.find(m=>m.handle===handle)?.role||'user'}]</span>
            </li>`;
        }).join('') + '</ul>';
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
