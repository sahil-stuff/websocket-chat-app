document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const loginMsg = document.getElementById('loginMsg');
    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn) {
        loginBtn.disabled = true;
        loginBtn.innerHTML = 'Logging In... <span class="btn-spinner" aria-hidden="true"></span>';
    }
    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await res.json();
        
        if (res.ok && data.success) {
            loginMsg.textContent = 'Login successful! Redirecting to home...';
            loginMsg.style.color = '#28a745';
            // Store both token and handle
            localStorage.setItem('token', data.token);
            localStorage.setItem('chatHandle', data.handle);
            setTimeout(() => { window.location.href = 'home.html'; }, 1500);
        } else {
            // Show error message from server or default message
            loginMsg.textContent = data.message || 'Invalid email or password';
            loginMsg.style.color = '#dc3545';
            if (loginBtn) { 
                loginBtn.disabled = false; 
                loginBtn.innerHTML = 'Log In'; 
            }
        }
    } catch (err) {
        console.error('Login error:', err);
        loginMsg.textContent = 'Error logging in. Please check your connection.';
        loginMsg.style.color = '#dc3545';
        if (loginBtn) { 
            loginBtn.disabled = false; 
            loginBtn.innerHTML = 'Log In'; 
        }
    }
});

// Forgot Password Functionality
let resetCodeSent = false;
let resetEmail = '';

window.showForgotPassword = function() {
    document.getElementById('forgotPasswordModal').style.display = 'flex';
    resetCodeSent = false;
    document.getElementById('resetCodeSection').style.display = 'none';
    document.getElementById('resetSubmitBtn').textContent = 'Send Reset Code';
    document.getElementById('resetMsg').textContent = '';
};

window.closeForgotPassword = function() {
    document.getElementById('forgotPasswordModal').style.display = 'none';
    document.getElementById('forgotPasswordForm').reset();
    resetCodeSent = false;
    window.otpVerified = false;
    // Reset UI state
    document.getElementById('resetCodeSection').style.display = 'none';
    document.getElementById('resetEmail').disabled = false;
    document.getElementById('resetCode').disabled = false;
    document.getElementById('resetCode').style.borderColor = '';
    document.getElementById('newPassword').style.display = 'none';
    document.getElementById('confirmPassword').style.display = 'none';
    document.getElementById('resetSubmitBtn').textContent = 'Send Reset Code';
    document.getElementById('resetMsg').textContent = '';
};

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', function() {
    const forgotForm = document.getElementById('forgotPasswordForm');
    if (!forgotForm) {
        console.error('Forgot password form not found!');
        return;
    }
    
    forgotForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        console.log('Forgot password form submitted');
        const resetMsg = document.getElementById('resetMsg');
        
        if (!resetCodeSent && !window.otpVerified) {
        // Step 1: Send reset code
        resetEmail = document.getElementById('resetEmail').value.trim();
        
        // Validate email format first with stricter regex
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(resetEmail)) {
            resetMsg.textContent = '❌ Please enter a valid email address';
            resetMsg.style.color = '#dc3545';
            return;
        }
        
        resetMsg.textContent = 'Validating email...';
        resetMsg.style.color = '#667eea';
        
        // Validate email with backend
        try {
            const validateRes = await fetch('/api/verify-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: resetEmail })
            });
            const validateData = await validateRes.json();
            
            if (!validateData.valid) {
                resetMsg.textContent = '❌ ' + validateData.message;
                resetMsg.style.color = '#dc3545';
                return;
            }
        } catch (err) {
            console.error('Email validation error:', err);
        }
        
        resetMsg.textContent = 'Sending reset code...';
        resetMsg.style.color = '#667eea';
        
        try {
            console.log('Sending reset code to:', resetEmail);
            const res = await fetch('/api/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: resetEmail })
            });
            console.log('Response status:', res.status);
            const data = await res.json();
            console.log('Response data:', data);
            
            if (data.success) {
                resetCodeSent = true;
                // Show only OTP field, hide password fields
                document.getElementById('resetCodeSection').style.display = 'block';
                document.getElementById('newPassword').style.display = 'none';
                document.getElementById('confirmPassword').style.display = 'none';
                document.getElementById('resetSubmitBtn').textContent = 'Verify Code';
                resetMsg.innerHTML = `✅ 6-digit code sent to <strong>${resetEmail}</strong><br><small style="color:#666;">Check your inbox and spam folder. If not received, check spam/junk folder.</small>`;
                resetMsg.style.color = '#28a745';
                document.getElementById('resetEmail').disabled = true;
            } else {
                resetMsg.textContent = data.message || 'Failed to send reset code';
                resetMsg.style.color = '#dc3545';
            }
        } catch (err) {
            console.error('Error sending reset code:', err);
            resetMsg.textContent = 'Error sending reset code: ' + err.message;
            resetMsg.style.color = '#dc3545';
        }
    } else if (resetCodeSent && !window.otpVerified) {
        // Step 2: Verify OTP
        const code = document.getElementById('resetCode').value.trim();
        
        if (!code || code.length !== 6) {
            resetMsg.textContent = '❌ Please enter the 6-digit code';
            resetMsg.style.color = '#dc3545';
            return;
        }
        
        resetMsg.textContent = 'Verifying code...';
        resetMsg.style.color = '#667eea';
        
        try {
            const res = await fetch('/api/verify-reset-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: resetEmail, code: code })
            });
            const data = await res.json();
            
            if (data.success) {
                window.otpVerified = true;
                // Hide OTP field, show password fields
                document.getElementById('resetCode').disabled = true;
                document.getElementById('resetCode').style.borderColor = '#28a745';
                document.getElementById('newPassword').style.display = 'block';
                document.getElementById('confirmPassword').style.display = 'block';
                document.getElementById('resetSubmitBtn').textContent = 'Reset Password';
                resetMsg.textContent = '✅ Code verified! Now set your new password';
                resetMsg.style.color = '#28a745';
            } else {
                resetMsg.textContent = data.message || 'Invalid code';
                resetMsg.style.color = '#dc3545';
            }
        } catch (err) {
            console.error('Error verifying code:', err);
            resetMsg.textContent = 'Error verifying code';
            resetMsg.style.color = '#dc3545';
        }
    } else {
        // Step 3: Reset password (after OTP verified)
        const code = document.getElementById('resetCode').value.trim();
        const newPassword = document.getElementById('newPassword').value.trim();
        const confirmPassword = document.getElementById('confirmPassword').value.trim();
        
        if (!newPassword || !confirmPassword) {
            resetMsg.textContent = '❌ Please enter new password';
            resetMsg.style.color = '#dc3545';
            return;
        }
        
        if (newPassword !== confirmPassword) {
            resetMsg.textContent = '❌ Passwords do not match!';
            resetMsg.style.color = '#dc3545';
            return;
        }
        
        if (newPassword.length < 6) {
            resetMsg.textContent = '❌ Password must be at least 6 characters';
            resetMsg.style.color = '#dc3545';
            return;
        }
        
        resetMsg.textContent = 'Resetting password...';
        resetMsg.style.color = '#667eea';
        
        try {
            const res = await fetch('/api/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    email: resetEmail, 
                    code: code,
                    newPassword: newPassword
                })
            });
            const data = await res.json();
            
            if (data.success) {
                resetMsg.textContent = 'Password reset successfully! You can now login.';
                resetMsg.style.color = '#28a745';
                setTimeout(() => {
                    closeForgotPassword();
                }, 2000);
            } else {
                resetMsg.textContent = data.message || 'Failed to reset password';
                resetMsg.style.color = '#dc3545';
            }
        } catch (err) {
            resetMsg.textContent = 'Error resetting password';
            resetMsg.style.color = '#dc3545';
        }
    }
    });
});
