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
        
        // Redirect to password reset page that uses security questions
        resetMsg.textContent = 'Redirecting to password reset...';
        resetMsg.style.color = '#667eea';
        window.location.href = 'reset-password.html';
    }
    });
});
