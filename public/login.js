document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const loginMsg = document.getElementById('loginMsg');
    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (data.success) {
            loginMsg.textContent = 'Login successful! Redirecting to home...';
            localStorage.setItem('chatHandle', data.handle);
            setTimeout(() => { window.location.href = 'home.html'; }, 1500);
        } else {
            loginMsg.textContent = data.message;
        }
    } catch (err) {
        loginMsg.textContent = 'Error logging in.';
    }
});
