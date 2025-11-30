// Email validation function
async function validateEmail(email) {
    // Basic regex validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return { valid: false, message: 'Invalid email format' };
    }
    
    const domain = email.split('@')[1].toLowerCase();
    
    // Check for disposable/temporary email domains
    const disposableDomains = ['tempmail.com', 'guerrillamail.com', '10minutemail.com', 'throwaway.email', 'mailinator.com', 'maildrop.cc', 'temp-mail.org'];
    if (disposableDomains.includes(domain)) {
        return { valid: false, message: 'Disposable email addresses are not allowed' };
    }
    
    // Check for obviously fake domains
    const fakeDomains = ['test.com', 'example.com', 'fake.com', 'blah.com', 'test123.com'];
    if (fakeDomains.includes(domain)) {
        return { valid: false, message: 'Please use a real email address' };
    }
    
    // Additional validation: Check for common typos in popular domains
    const popularDomains = {
        'gmail.com': ['gmial.com', 'gmai.com', 'gmil.com', 'gmaill.com', 'gnail.com'],
        'yahoo.com': ['yaho.com', 'yahooo.com', 'yahu.com', 'yhoo.com'],
        'outlook.com': ['outlok.com', 'outloo.com', 'outlok.com'],
        'hotmail.com': ['hotmial.com', 'hotmial.com', 'hotmai.com']
    };
    
    for (const [correct, typos] of Object.entries(popularDomains)) {
        if (typos.includes(domain)) {
            return { 
                valid: false, 
                message: `Did you mean ${email.split('@')[0]}@${correct}?`,
                suggestion: `${email.split('@')[0]}@${correct}`
            };
        }
    }
    
    // Verify email with backend API
    try {
        const response = await fetch('/api/verify-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });
        const data = await response.json();
        
        if (!data.valid) {
            return { valid: false, message: data.message || 'Email validation failed' };
        }
        
        return { valid: true, message: 'Email is valid' };
    } catch (err) {
        console.error('Email verification error:', err);
        // If API fails, at least format is valid
        return { valid: true, message: 'Email format is valid' };
    }
}

document.getElementById('registerForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const regMsg = document.getElementById('regMsg');
    const form = document.getElementById('registerForm');
    const emailInput = document.getElementById('regEmail');
    const email = emailInput.value.trim();
    
    // Show loading message
    regMsg.textContent = 'Validating email...';
    regMsg.style.color = '#667eea';
    
    // Validate email
    const emailValidation = await validateEmail(email);
    if (!emailValidation.valid) {
        regMsg.textContent = emailValidation.message;
        regMsg.style.color = '#dc3545';
        
        // If there's a suggestion, offer to use it
        if (emailValidation.suggestion) {
            if (confirm(`Did you mean ${emailValidation.suggestion}?`)) {
                emailInput.value = emailValidation.suggestion;
            }
        }
        return;
    }
    
    regMsg.textContent = 'Creating account...';
    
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
            regMsg.style.color = '#28a745';
            setTimeout(() => { window.location.href = 'login.html'; }, 1500);
        } else {
            regMsg.textContent = data.message;
            regMsg.style.color = '#dc3545';
        }
    } catch (err) {
        regMsg.textContent = 'Error registering user.';
        regMsg.style.color = '#dc3545';
    }
});

// Real-time email validation
document.addEventListener('DOMContentLoaded', () => {
    const emailInput = document.getElementById('regEmail');
    if (emailInput) {
        let validationTimeout;
        
        emailInput.addEventListener('input', function() {
            // Clear previous timeout
            clearTimeout(validationTimeout);
            
            // Reset styling during typing
            this.style.borderColor = '';
            const existing = document.getElementById('emailError');
            if (existing) existing.remove();
            const loading = document.getElementById('emailLoading');
            if (loading) loading.remove();
        });
        
        emailInput.addEventListener('blur', async function() {
            const email = this.value.trim();
            if (!email) return;
            
            // Show loading indicator
            const loadingMsg = document.createElement('div');
            loadingMsg.id = 'emailLoading';
            loadingMsg.style.color = '#667eea';
            loadingMsg.style.fontSize = '0.85rem';
            loadingMsg.style.marginTop = '4px';
            loadingMsg.innerHTML = '🔄 Verifying email...';
            
            // Remove existing messages
            const existing = document.getElementById('emailError');
            if (existing) existing.remove();
            
            this.parentNode.appendChild(loadingMsg);
            
            const validation = await validateEmail(email);
            
            // Remove loading
            const loading = document.getElementById('emailLoading');
            if (loading) loading.remove();
            
            if (!validation.valid) {
                this.style.borderColor = '#dc3545';
                const errorMsg = document.createElement('div');
                errorMsg.id = 'emailError';
                errorMsg.style.color = '#dc3545';
                errorMsg.style.fontSize = '0.85rem';
                errorMsg.style.marginTop = '4px';
                errorMsg.style.fontWeight = '500';
                errorMsg.innerHTML = `❌ ${validation.message}`;
                
                this.parentNode.appendChild(errorMsg);
            } else {
                this.style.borderColor = '#28a745';
                const successMsg = document.createElement('div');
                successMsg.id = 'emailError';
                successMsg.style.color = '#28a745';
                successMsg.style.fontSize = '0.85rem';
                successMsg.style.marginTop = '4px';
                successMsg.style.fontWeight = '500';
                successMsg.innerHTML = '✅ Email is valid';
                
                this.parentNode.appendChild(successMsg);
            }
        });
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
