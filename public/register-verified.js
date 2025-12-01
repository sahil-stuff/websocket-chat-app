// Three-step verified registration flow
let verifiedEmail = '';
let verifiedHandle = '';
let otpToken = '';

// Step 1: Send verification code to email
const emailVerificationForm = document.getElementById('emailVerificationForm');
const emailVerifyMsg = document.getElementById('emailVerifyMsg');

emailVerificationForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const email = document.getElementById('verifyEmail').value.trim();
    const handle = document.getElementById('verifyHandle').value.trim();
    
    // Validate email format
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
        emailVerifyMsg.textContent = '❌ Please enter a valid email address';
        emailVerifyMsg.style.color = '#dc3545';
        return;
    }
    
    // Validate username
    if (handle.length < 3) {
        emailVerifyMsg.textContent = '❌ Username must be at least 3 characters';
        emailVerifyMsg.style.color = '#dc3545';
        return;
    }
    
    emailVerifyMsg.textContent = '📧 Sending verification code...';
    emailVerifyMsg.style.color = '#667eea';
    
    try {
        const response = await fetch('/api/register/send-verification', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, handle })
        });
        
        const data = await response.json();
        
        if (data.success) {
            verifiedEmail = email;
            verifiedHandle = handle;
            emailVerifyMsg.textContent = '✅ ' + data.message;
            emailVerifyMsg.style.color = '#28a745';
            
            // Move to step 2 after 1 second
            setTimeout(() => {
                document.getElementById('emailVerificationForm').style.display = 'none';
                document.getElementById('otpVerificationForm').style.display = 'block';
            }, 1000);
        } else {
            emailVerifyMsg.textContent = '❌ ' + data.message;
            emailVerifyMsg.style.color = '#dc3545';
        }
    } catch (error) {
        console.error('Error:', error);
        emailVerifyMsg.textContent = '❌ Network error. Please try again.';
        emailVerifyMsg.style.color = '#dc3545';
    }
});

// Step 2: Verify OTP code
const otpVerificationForm = document.getElementById('otpVerificationForm');
const otpVerifyMsg = document.getElementById('otpVerifyMsg');

otpVerificationForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const code = document.getElementById('otpCode').value.trim();
    
    if (code.length !== 6 || !/^\d+$/.test(code)) {
        otpVerifyMsg.textContent = '❌ Please enter a valid 6-digit code';
        otpVerifyMsg.style.color = '#dc3545';
        return;
    }
    
    otpVerifyMsg.textContent = '🔐 Verifying code...';
    otpVerifyMsg.style.color = '#667eea';
    
    try {
        const response = await fetch('/api/register/verify-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: verifiedEmail, code })
        });
        
        const data = await response.json();
        
        if (data.success) {
            otpToken = data.token;
            otpVerifyMsg.textContent = '✅ Email verified successfully!';
            otpVerifyMsg.style.color = '#28a745';
            
            // Move to step 3 after 1 second
            setTimeout(() => {
                document.getElementById('otpVerificationForm').style.display = 'none';
                document.getElementById('completeProfileForm').style.display = 'block';
            }, 1000);
        } else {
            otpVerifyMsg.textContent = '❌ ' + data.message;
            otpVerifyMsg.style.color = '#dc3545';
        }
    } catch (error) {
        console.error('Error:', error);
        otpVerifyMsg.textContent = '❌ Network error. Please try again.';
        otpVerifyMsg.style.color = '#dc3545';
    }
});

// Resend verification code
document.getElementById('resendCodeBtn').addEventListener('click', async function() {
    otpVerifyMsg.textContent = '📧 Resending code...';
    otpVerifyMsg.style.color = '#667eea';
    
    try {
        const response = await fetch('/api/register/send-verification', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: verifiedEmail, handle: verifiedHandle })
        });
        
        const data = await response.json();
        
        if (data.success) {
            otpVerifyMsg.textContent = '✅ New code sent! Check your email.';
            otpVerifyMsg.style.color = '#28a745';
        } else {
            otpVerifyMsg.textContent = '❌ ' + data.message;
            otpVerifyMsg.style.color = '#dc3545';
        }
    } catch (error) {
        console.error('Error:', error);
        otpVerifyMsg.textContent = '❌ Failed to resend code.';
        otpVerifyMsg.style.color = '#dc3545';
    }
});

// Step 3: Complete profile and create account
const completeProfileForm = document.getElementById('completeProfileForm');
const completeMsg = document.getElementById('completeMsg');

// Load avatar options
const avatarOptions = [
    '😀', '😎', '🤓', '🥳', '🤠', '🥷', '👨‍💻', '👩‍💻',
    '🧑‍🎨', '🧙', '🦸', '🐱', '🐶', '🦊', '🐼', '🦁'
];

const avatarContainer = document.getElementById('avatarOptions');
avatarOptions.forEach(emoji => {
    const avatarDiv = document.createElement('div');
    avatarDiv.textContent = emoji;
    avatarDiv.style.cssText = `
        font-size: 2rem;
        width: 50px;
        height: 50px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        border: 2px solid transparent;
        border-radius: 12px;
        transition: all 0.2s ease;
    `;
    
    avatarDiv.onclick = function() {
        document.querySelectorAll('#avatarOptions > div').forEach(d => {
            d.style.border = '2px solid transparent';
            d.style.background = 'transparent';
        });
        this.style.border = '2px solid var(--primary-color)';
        this.style.background = 'rgba(102, 126, 234, 0.1)';
        document.getElementById('regPhoto').value = '';
    };
    
    avatarContainer.appendChild(avatarDiv);
});

completeProfileForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const name = document.getElementById('regName').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    const dob = document.getElementById('regDOB').value;
    const gender = document.getElementById('regGender').value;
    const photoFile = document.getElementById('regPhoto').files[0];
    
    // Check password match
    if (password !== confirmPassword) {
        completeMsg.textContent = '❌ Passwords do not match';
        completeMsg.style.color = '#dc3545';
        return;
    }
    
    // Check password strength
    if (password.length < 6) {
        completeMsg.textContent = '❌ Password must be at least 6 characters';
        completeMsg.style.color = '#dc3545';
        return;
    }
    
    // Get selected avatar if no photo uploaded
    let selectedAvatar = '';
    if (!photoFile) {
        const selectedAvatarDiv = document.querySelector('#avatarOptions > div[style*="primary-color"]');
        if (selectedAvatarDiv) {
            selectedAvatar = selectedAvatarDiv.textContent;
        } else {
            completeMsg.textContent = '❌ Please select an avatar or upload a photo';
            completeMsg.style.color = '#dc3545';
            return;
        }
    }
    
    completeMsg.textContent = '✨ Creating your account...';
    completeMsg.style.color = '#667eea';
    
    const formData = new FormData();
    formData.append('name', name);
    formData.append('email', verifiedEmail);
    formData.append('handle', verifiedHandle);
    formData.append('password', password);
    formData.append('dob', dob);
    formData.append('gender', gender);
    formData.append('token', otpToken);
    
    if (photoFile) {
        formData.append('photo', photoFile);
    } else {
        formData.append('avatar', selectedAvatar);
    }
    
    try {
        const response = await fetch('/api/register/complete', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            completeMsg.textContent = '✅ Account created successfully! Redirecting...';
            completeMsg.style.color = '#28a745';
            
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1500);
        } else {
            completeMsg.textContent = '❌ ' + data.message;
            completeMsg.style.color = '#dc3545';
        }
    } catch (error) {
        console.error('Error:', error);
        completeMsg.textContent = '❌ Network error. Please try again.';
        completeMsg.style.color = '#dc3545';
    }
});
