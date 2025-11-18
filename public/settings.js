// settings.js - Handles user restriction logic for settings.html

document.addEventListener('DOMContentLoaded', function() {
    const restrictForm = document.getElementById('restrictForm');
    const restrictHandle = document.getElementById('restrictHandle');
    const restrictType = document.getElementById('restrictType');
    const restrictedUsersDiv = document.getElementById('restrictedUsers');

    // Load restricted users on page load
    fetch('/api/restricted')
        .then(res => res.json())
        .then(data => renderRestrictedUsers(data))
        .catch(() => restrictedUsersDiv.innerHTML = '<em>Could not load restricted users.</em>');

    restrictForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const handle = restrictHandle.value.trim();
        const type = restrictType.value;
        if (!handle) return;
        fetch('/api/restrict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle, type })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                restrictHandle.value = '';
                renderRestrictedUsers(data.restricted);
            } else {
                alert(data.error || 'Failed to restrict user.');
            }
        });
    });

    function renderRestrictedUsers(users) {
        if (!users || users.length === 0) {
            restrictedUsersDiv.innerHTML = '<em>No users restricted.</em>';
            return;
        }
        restrictedUsersDiv.innerHTML = '<ul>' + users.map(u =>
            `<li>${u.handle} (${u.type}) <button onclick="unrestrictUser('${u.handle}')">Unrestrict</button></li>`
        ).join('') + '</ul>';
    }

    window.unrestrictUser = function(handle) {
        fetch('/api/unrestrict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                renderRestrictedUsers(data.restricted);
            } else {
                alert(data.error || 'Failed to unrestrict user.');
            }
        });
    }
});
