document.getElementById('registerForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const regMsg = document.getElementById('regMsg');
    const form = document.getElementById('registerForm');
    const formData = new FormData(form);
    // Add selected avatar if any
    if (window.selectedAvatar) {
        formData.append('avatar', window.selectedAvatar);
    }
    try {
        const res = await fetch('/api/register', {
            method: 'POST',
            body: formData
        });
        const data = await res.json();
        if (data.success) {
            regMsg.textContent = 'Registration successful! Redirecting to login...';
            setTimeout(() => { window.location.href = 'login.html'; }, 1500);
        } else {
            regMsg.textContent = data.message;
        }
    } catch (err) {
        regMsg.textContent = 'Error registering user.';
    }
});

// Show avatar options for registration
window.addEventListener('DOMContentLoaded', () => {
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
    if (!avatarDiv) return;
    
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
            window.selectedAvatar = avatarList[idx];
            
            // Clear file input if avatar is selected
            const fileInput = document.getElementById('regPhoto');
            if (fileInput) fileInput.value = '';
        };
    });
});
