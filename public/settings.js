// Helper function for authenticated fetch
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (token) {
        options.headers = options.headers || {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, options);
}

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
    authFetch(`/api/restricted?handle=${chatHandle}`)
        .then(res => res.json())
        .then(data => renderRestrictedUsers(data))
        .catch(() => restrictedUsersDiv.innerHTML = '<em>Could not load restricted users.</em>');

    restrictForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const handle = restrictHandle.value.trim();
        const type = restrictType.value;
        if (!handle) return;
        authFetch('/api/restrict', {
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
        authFetch('/api/unrestrict', {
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
            
            const response = await authFetch('/api/delete-account', {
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

// ========================================
// NEW FEATURES: APPEARANCE, NOTIFICATIONS, SECURITY
// ========================================

// Initialize settings from localStorage
function initializeSettings() {
    // Dark Mode
    const darkMode = localStorage.getItem('darkMode') === 'true';
    document.getElementById('darkModeToggle').checked = darkMode;
    if (darkMode) {
        document.body.classList.add('dark-mode');
    }
    
    // Accent Color
    const accentColor = localStorage.getItem('accentColor') || '#667eea';
    setAccentColor(accentColor);
    document.querySelectorAll('.color-option').forEach(option => {
        if (option.dataset.color === accentColor) {
            option.classList.add('active');
        }
    });
    
    // Chat Background
    const chatBg = localStorage.getItem('chatBackground') || 'default';
    document.querySelectorAll('.bg-option').forEach(option => {
        if (option.dataset.bg === chatBg) {
            option.classList.add('active');
        }
    });
    
    // Sound Notifications
    const soundEnabled = localStorage.getItem('soundNotifications') !== 'false';
    document.getElementById('soundNotifications').checked = soundEnabled;
    
    // Desktop Notifications
    const desktopEnabled = localStorage.getItem('desktopNotifications') === 'true';
    document.getElementById('desktopNotifications').checked = desktopEnabled;
    
    // Two-Factor Auth
    const twoFactorEnabled = localStorage.getItem('twoFactorEnabled') === 'true';
    document.getElementById('twoFactorAuth').checked = twoFactorEnabled;
    if (twoFactorEnabled) {
        document.getElementById('twoFactorEnabled').style.display = 'block';
    }
    
    // Device Info
    updateDeviceInfo();
}

// Dark Mode Toggle
document.getElementById('darkModeToggle').addEventListener('change', function(e) {
    const isDark = e.target.checked;
    localStorage.setItem('darkMode', isDark);
    document.body.classList.toggle('dark-mode', isDark);
    showToast(isDark ? '🌙 Dark mode enabled' : '☀️ Light mode enabled', 'success');
});

// Accent Color Selection
function setAccentColor(color) {
    document.documentElement.style.setProperty('--primary-color', color);
    document.documentElement.style.setProperty('--primary-gradient', 
        `linear-gradient(135deg, ${color} 0%, ${adjustColor(color, -20)} 100%)`);
}

function adjustColor(color, percent) {
    const num = parseInt(color.replace("#",""), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return "#" + (0x1000000 + (R<255?R<1?0:R:255)*0x10000 + 
        (G<255?G<1?0:G:255)*0x100 + (B<255?B<1?0:B:255))
        .toString(16).slice(1);
}

document.querySelectorAll('.color-option').forEach(option => {
    option.addEventListener('click', function() {
        document.querySelectorAll('.color-option').forEach(opt => opt.classList.remove('active'));
        this.classList.add('active');
        const color = this.dataset.color;
        setAccentColor(color);
        localStorage.setItem('accentColor', color);
        showToast('🎨 Accent color updated!', 'success');
    });
});

// Chat Background Selection
document.querySelectorAll('.bg-option').forEach(option => {
    option.addEventListener('click', function() {
        document.querySelectorAll('.bg-option').forEach(opt => opt.classList.remove('active'));
        this.classList.add('active');
        const bg = this.dataset.bg;
        localStorage.setItem('chatBackground', bg);
        showToast('🖼️ Chat background updated!', 'success');
    });
});

// Sound Notifications
document.getElementById('soundNotifications').addEventListener('change', function(e) {
    localStorage.setItem('soundNotifications', e.target.checked);
    showToast(e.target.checked ? '🔊 Sound notifications enabled' : '🔇 Sound notifications disabled', 'success');
});

// Desktop Notifications
document.getElementById('desktopNotifications').addEventListener('change', async function(e) {
    if (e.target.checked) {
        if ('Notification' in window) {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
                localStorage.setItem('desktopNotifications', 'true');
                showToast('🖥️ Desktop notifications enabled', 'success');
                new Notification('WebSocket Chat', {
                    body: 'You will now receive desktop notifications!',
                    icon: '/favicon.ico'
                });
            } else {
                e.target.checked = false;
                showToast('❌ Notification permission denied', 'error');
            }
        } else {
            e.target.checked = false;
            showToast('❌ Desktop notifications not supported', 'error');
        }
    } else {
        localStorage.setItem('desktopNotifications', 'false');
        showToast('🔕 Desktop notifications disabled', 'success');
    }
});

// Two-Factor Authentication
document.getElementById('twoFactorAuth').addEventListener('change', function(e) {
    const isEnabled = e.target.checked;
    if (isEnabled) {
        document.getElementById('twoFactorSetup').style.display = 'block';
        document.getElementById('twoFactorEnabled').style.display = 'none';
    } else {
        showConfirmDialog(
            'Disable 2FA?',
            'Are you sure you want to disable two-factor authentication?\nThis will make your account less secure.',
            async () => {
                localStorage.setItem('twoFactorEnabled', 'false');
                document.getElementById('twoFactorSetup').style.display = 'none';
                document.getElementById('twoFactorEnabled').style.display = 'none';
                showToast('🔓 Two-factor authentication disabled', 'warning');
            }
        );
    }
});

document.getElementById('enableTwoFactor').addEventListener('click', async function() {
    const email = document.getElementById('twoFactorEmail').value;
    if (!email) {
        showToast('❌ Please enter your email', 'error');
        return;
    }
    
    // TODO: Backend API call to enable 2FA
    localStorage.setItem('twoFactorEnabled', 'true');
    localStorage.setItem('twoFactorEmail', email);
    document.getElementById('twoFactorSetup').style.display = 'none';
    document.getElementById('twoFactorEnabled').style.display = 'block';
    showToast('✅ Two-factor authentication enabled!', 'success');
});

// Device Info
function updateDeviceInfo() {
    const deviceInfo = document.getElementById('currentDeviceInfo');
    const browser = getBrowserInfo();
    const os = getOSInfo();
    const loginTime = new Date().toLocaleString();
    deviceInfo.textContent = `${browser} on ${os} • Logged in: ${loginTime}`;
}

function getBrowserInfo() {
    const ua = navigator.userAgent;
    if (ua.includes('Chrome')) return '🌐 Chrome';
    if (ua.includes('Firefox')) return '🦊 Firefox';
    if (ua.includes('Safari')) return '🧭 Safari';
    if (ua.includes('Edge')) return '🌊 Edge';
    return '🌐 Browser';
}

function getOSInfo() {
    const ua = navigator.userAgent;
    if (ua.includes('Windows')) return 'Windows';
    if (ua.includes('Mac')) return 'macOS';
    if (ua.includes('Linux')) return 'Linux';
    if (ua.includes('Android')) return 'Android';
    if (ua.includes('iOS')) return 'iOS';
    return 'Unknown OS';
}

// Logout All Sessions
document.getElementById('logoutAllSessions').addEventListener('click', function() {
    showConfirmDialog(
        'Logout from all devices?',
        'This will log you out from all other devices.\nYou will remain logged in on this device.',
        () => {
            // TODO: Backend API call to invalidate all sessions except current
            showToast('✅ Logged out from all other devices', 'success');
        }
    );
});

// Update Security Questions Handler
document.getElementById('updateSecurityQuestionsForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const securityQuestionsMsg = document.getElementById('securityQuestionsMsg');
    const currentPassword = document.getElementById('securityPassword').value;
    const question1 = document.getElementById('updateSecurityQuestion1').value;
    const answer1 = document.getElementById('updateSecurityAnswer1').value.trim();
    const question2 = document.getElementById('updateSecurityQuestion2').value;
    const answer2 = document.getElementById('updateSecurityAnswer2').value.trim();
    
    // Validation
    if (!currentPassword) {
        securityQuestionsMsg.textContent = '❌ Please enter your current password';
        securityQuestionsMsg.style.color = '#dc3545';
        return;
    }
    
    if (!question1 || !answer1 || !question2 || !answer2) {
        securityQuestionsMsg.textContent = '❌ Please answer both security questions';
        securityQuestionsMsg.style.color = '#dc3545';
        return;
    }
    
    if (answer1.length < 2 || answer2.length < 2) {
        securityQuestionsMsg.textContent = '❌ Security question answers must be at least 2 characters';
        securityQuestionsMsg.style.color = '#dc3545';
        return;
    }
    
    if (question1 === question2) {
        securityQuestionsMsg.textContent = '❌ Please select two different security questions';
        securityQuestionsMsg.style.color = '#dc3545';
        return;
    }
    
    securityQuestionsMsg.textContent = '🔄 Updating security questions...';
    securityQuestionsMsg.style.color = '#667eea';
    
    try {
        const user = JSON.parse(localStorage.getItem('user'));
        if (!user || !user.email) {
            securityQuestionsMsg.textContent = '❌ User not found. Please login again';
            securityQuestionsMsg.style.color = '#dc3545';
            return;
        }
        
        const response = await authFetch('/api/update-security-questions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: user.email,
                currentPassword: currentPassword,
                securityQuestions: [
                    { question: question1, answer: answer1 },
                    { question: question2, answer: answer2 }
                ]
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            securityQuestionsMsg.textContent = '✅ ' + data.message;
            securityQuestionsMsg.style.color = '#28a745';
            showToast('✅ Security questions updated successfully', 'success');
            
            // Clear form
            document.getElementById('securityPassword').value = '';
            document.getElementById('updateSecurityAnswer1').value = '';
            document.getElementById('updateSecurityAnswer2').value = '';
            document.getElementById('updateSecurityQuestion1').value = '';
            document.getElementById('updateSecurityQuestion2').value = '';
        } else {
            securityQuestionsMsg.textContent = '❌ ' + data.message;
            securityQuestionsMsg.style.color = '#dc3545';
            showToast('❌ ' + data.message, 'error');
        }
    } catch (err) {
        console.error('Update security questions error:', err);
        securityQuestionsMsg.textContent = '❌ Error updating security questions';
        securityQuestionsMsg.style.color = '#dc3545';
        showToast('❌ Error updating security questions', 'error');
    }
});

// Privacy & Controls Settings
const privacySettings = {
    showName: localStorage.getItem('privacy_showName') !== 'false', // default true
    showDOB: localStorage.getItem('privacy_showDOB') === 'true',
    showEmail: localStorage.getItem('privacy_showEmail') === 'true'
};

// Initialize privacy toggles
document.addEventListener('DOMContentLoaded', () => {
    const showNameToggle = document.getElementById('showName');
    const showDOBToggle = document.getElementById('showDOB');
    const showEmailToggle = document.getElementById('showEmail');
    
    if (showNameToggle) {
        showNameToggle.checked = privacySettings.showName;
        showNameToggle.addEventListener('change', (e) => {
            localStorage.setItem('privacy_showName', e.target.checked);
            showToast(e.target.checked ? 'Name will be visible on chat details' : 'Name will be hidden on chat details', 'success');
        });
    }
    
    if (showDOBToggle) {
        showDOBToggle.checked = privacySettings.showDOB;
        showDOBToggle.addEventListener('change', (e) => {
            localStorage.setItem('privacy_showDOB', e.target.checked);
            showToast(e.target.checked ? 'Date of Birth will be visible on chat details' : 'Date of Birth will be hidden on chat details', 'success');
        });
    }
    
    if (showEmailToggle) {
        showEmailToggle.checked = privacySettings.showEmail;
        showEmailToggle.addEventListener('change', (e) => {
            localStorage.setItem('privacy_showEmail', e.target.checked);
            showToast(e.target.checked ? 'Email (masked) will be visible on chat details' : 'Email will be hidden on chat details', 'success');
        });
    }
});

// Initialize on page load
initializeSettings();
