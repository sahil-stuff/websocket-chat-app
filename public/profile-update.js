// Helper function for authenticated fetch
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (token) {
        options.headers = options.headers || {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, options);
}

// Profile update logic with avatar selection
// This script will allow users to update their profile photo by uploading or choosing from avatars

document.addEventListener('DOMContentLoaded', async function() {
    const form = document.getElementById('updateProfileForm');
    const updMsg = document.getElementById('updMsg');
    const chatHandle = localStorage.getItem('chatHandle');
    if (!chatHandle) return;

    // Fetch user profile and fill form
    const res = await authFetch('/api/profile/' + chatHandle);
    const data = await res.json();
    if (data.success && data.user) {
        const user = data.user;
        form.name.value = user.name;
        form.email.value = user.email;
        form.handle.value = user.handle;
        form.dob.value = user.dob;
        form.gender.value = user.gender;
    }

    // Show avatar options
    const avatarList = [
        'avatars/man1.png',
        'avatars/man2.png',
        'avatars/man3.png',
        'avatars/man4.png',
        'avatars/woman1.png',
        'avatars/woman2.png',
        'avatars/woman3.png',
        'avatars/woman4.png',
        'avatars/woman5.png'
    ];
    
    const avatarDiv = document.getElementById('avatarOptions');
    if (avatarDiv) {
        avatarDiv.innerHTML = avatarList.map(a => `
            <img src='${a}' 
                 class='avatar-option' 
                 style='width: 60px; 
                        height: 60px; 
                        border-radius: 50%; 
                        border: 3px solid #e0e0e0; 
                        cursor: pointer; 
                        transition: all 0.2s;
                        object-fit: cover;'
                 onmouseover="this.style.transform='scale(1.1)'; this.style.borderColor='#667eea';"
                 onmouseout="if(!this.classList.contains('selected')) { this.style.transform='scale(1)'; this.style.borderColor='#e0e0e0'; }"
            >
        `).join('');
        
        let selectedAvatar = null;
        avatarDiv.querySelectorAll('img').forEach((img, idx) => {
            img.onclick = function() {
                // Remove selection from all avatars
                avatarDiv.querySelectorAll('img').forEach(i => {
                    i.style.border = '3px solid #e0e0e0';
                    i.classList.remove('selected');
                });
                // Select this avatar
                img.style.border = '3px solid #667eea';
                img.style.transform = 'scale(1.1)';
                img.classList.add('selected');
                selectedAvatar = avatarList[idx];
                window.selectedAvatar = selectedAvatar;
                
                // Clear file input if avatar is selected
                const fileInput = document.getElementById('updPhoto');
                if (fileInput) fileInput.value = '';
            };
        });
    }

    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        const formData = new FormData(form);
        if (window.selectedAvatar) {
            formData.append('avatar', window.selectedAvatar);
        }
        try {
            const res = await authFetch('/api/profile-update', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            if (data.success) {
                updMsg.textContent = 'Profile updated!';
            } else {
                updMsg.textContent = data.message;
            }
        } catch (err) {
            updMsg.textContent = 'Error updating profile.';
        }
    });
});
