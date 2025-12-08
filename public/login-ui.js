document.addEventListener('DOMContentLoaded', function(){
  const pwToggle = document.getElementById('pwToggle');
  const pwInput = document.getElementById('loginPassword');
  const loginBtn = document.getElementById('loginBtn');

  if (pwToggle && pwInput) {
    pwToggle.addEventListener('click', () => {
      if (pwInput.type === 'password') {
        pwInput.type = 'text';
        pwToggle.textContent = '🙈';
      } else {
        pwInput.type = 'password';
        pwToggle.textContent = '👁️';
      }
    });
  }

  // Add loading state on form submit (visual only)
  const form = document.getElementById('loginForm');
  if (form && loginBtn) {
    form.addEventListener('submit', () => {
      loginBtn.disabled = true;
      loginBtn.innerHTML = 'Logging In... <span class="btn-spinner" aria-hidden="true"></span>';
    });
  }
});
