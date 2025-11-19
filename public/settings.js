// settings.js - Handles user restriction logic for settings.html

// Toast notification function
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast-notification ${type}`;
    
    const icons = {
        success: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>',
        error: '<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>',
        warning: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
        info: '<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line>'
    };
    
    toast.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            ${icons[type] || icons.info}
        </svg>
        <span>${message}</span>
    `;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Custom confirm dialog
function showConfirmDialog(title, message, onConfirm) {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';
    
    const dialog = document.createElement('div');
    dialog.style.cssText = 'background:white;border-radius:16px;padding:24px;max-width:450px;width:90%;box-shadow:0 8px 32px rgba(0,0,0,0.2);';
    
    dialog.innerHTML = `
        <h3 style="margin:0 0 12px 0;color:#e53935;font-size:1.3rem;">${title}</h3>
        <p style="margin:0 0 24px 0;color:#666;line-height:1.6;white-space:pre-line;">${message}</p>
        <div style="display:flex;gap:12px;justify-content:flex-end;">
            <button id="cancelBtn" style="padding:10px 24px;border:1px solid #ddd;background:white;border-radius:8px;cursor:pointer;font-weight:600;color:#666;">Cancel</button>
            <button id="confirmBtn" style="padding:10px 24px;border:none;background:#e53935;color:white;border-radius:8px;cursor:pointer;font-weight:600;">Confirm</button>
        </div>
    `;
    
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    
    dialog.querySelector('#cancelBtn').onclick = () => overlay.remove();
    dialog.querySelector('#confirmBtn').onclick = () => {
        overlay.remove();
        onConfirm();
    };
    overlay.onclick = (e) => {
        if (e.target === overlay) overlay.remove();
    };
}

// Custom prompt dialog
function showPromptDialog(title, message, onSubmit) {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';
    
    const dialog = document.createElement('div');
    dialog.style.cssText = 'background:white;border-radius:16px;padding:24px;max-width:450px;width:90%;box-shadow:0 8px 32px rgba(0,0,0,0.2);';
    
    dialog.innerHTML = `
        <h3 style="margin:0 0 12px 0;color:#e53935;font-size:1.3rem;">${title}</h3>
        <p style="margin:0 0 16px 0;color:#666;line-height:1.6;">${message}</p>
        <input type="text" id="promptInput" placeholder="Type DELETE" style="width:100%;padding:12px;border:2px solid #ddd;border-radius:8px;font-size:1rem;margin-bottom:24px;box-sizing:border-box;">
        <div style="display:flex;gap:12px;justify-content:flex-end;">
            <button id="cancelBtn" style="padding:10px 24px;border:1px solid #ddd;background:white;border-radius:8px;cursor:pointer;font-weight:600;color:#666;">Cancel</button>
            <button id="confirmBtn" style="padding:10px 24px;border:none;background:#e53935;color:white;border-radius:8px;cursor:pointer;font-weight:600;">Submit</button>
        </div>
    `;
    
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    
    const input = dialog.querySelector('#promptInput');
    input.focus();
    
    dialog.querySelector('#cancelBtn').onclick = () => overlay.remove();
    dialog.querySelector('#confirmBtn').onclick = () => {
        const value = input.value.trim();
        overlay.remove();
        onSubmit(value);
    };
    
    input.onkeypress = (e) => {
        if (e.key === 'Enter') {
            const value = input.value.trim();
            overlay.remove();
            onSubmit(value);
        }
    };
    
    overlay.onclick = (e) => {
        if (e.target === overlay) overlay.remove();
    };
}

document.addEventListener('DOMContentLoaded', function() {
    const restrictForm = document.getElementById('restrictForm');
    const restrictHandle = document.getElementById('restrictHandle');
    const restrictType = document.getElementById('restrictType');
    const restrictedUsersDiv = document.getElementById('restrictedUsers');
    const chatHandle = localStorage.getItem('chatHandle');

    // Load restricted users on page load
    fetch(`/api/restricted?handle=${chatHandle}`)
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
            body: JSON.stringify({ handle, type, currentUser: chatHandle })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                restrictHandle.value = '';
                renderRestrictedUsers(data.restricted);
                showToast('User blocked successfully', 'success');
            } else {
                showToast(data.error || 'Failed to block user', 'error');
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
            body: JSON.stringify({ handle, currentUser: chatHandle })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                renderRestrictedUsers(data.restricted);
                showToast('User unblocked successfully', 'success');
            } else {
                showToast(data.error || 'Failed to unblock user', 'error');
            }
        });
    }

    // Handle account deletion
    const deleteAccountForm = document.getElementById('deleteAccountForm');
    if (deleteAccountForm) {
        deleteAccountForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const password = document.getElementById('deletePassword').value;
            const confirmed = document.getElementById('confirmDelete').checked;
            
            if (!password) {
                showToast('Please enter your password', 'warning');
                return;
            }
            
            if (!confirmed) {
                showToast('Please confirm that you understand this action is permanent', 'warning');
                return;
            }
            
            // Final confirmation dialog
            showConfirmDialog(
                '⚠️ FINAL WARNING',
                'Are you absolutely sure you want to delete your account?\n\n' +
                'This will:\n' +
                '• Permanently delete all your messages\n' +
                '• Remove you from all groups\n' +
                '• Delete your profile completely\n' +
                '• Cannot be undone',
                () => {
                    // Second confirmation - type DELETE
                    showPromptDialog(
                        'Type DELETE to Confirm',
                        'Type "DELETE" in capital letters to confirm account deletion:',
                        (value) => {
                            if (value !== 'DELETE') {
                                showToast('Account deletion cancelled. Text did not match.', 'info');
                                return;
                            }
                            proceedWithDeletion(password);
                        }
                    );
                }
            );
        });
    }
    
    async function proceedWithDeletion(password) {
        try {
            const handle = localStorage.getItem('chatHandle');
            
            if (!handle) {
                showToast('Session expired. Please login again.', 'error');
                setTimeout(() => window.location.href = '/login.html', 1500);
                return;
            }
            
            const response = await fetch('/api/delete-account', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'x-user-handle': handle
                },
                body: JSON.stringify({ password, handle })
            });
            
            const data = await response.json();
            
            if (data.success) {
                showToast('Account deleted successfully. Logging out...', 'success');
                setTimeout(() => {
                    localStorage.clear();
                    window.location.href = '/login.html';
                }, 2000);
            } else {
                showToast(data.message || 'Failed to delete account. Please check your password.', 'error');
            }
        } catch (error) {
            console.error('Error deleting account:', error);
            showToast('An error occurred while deleting your account. Please try again.', 'error');
        }
    }
});
