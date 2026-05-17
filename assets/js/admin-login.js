// Admin Login Handler for AURISTRA Admin Panel
// Simple password protection with Firebase readiness check

document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const loginOverlay = document.getElementById('loginOverlay');
    const loginError = document.getElementById('loginError');
    const adminPassword = document.getElementById('adminPassword');
    const adminContent = document.querySelector('.admin-content') || document.body;

    if (!loginForm) {
        console.error('Login form not found');
        return;
    }

    const ADMIN_PASSWORD = 'auristra26'; // Change this password

    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const password = adminPassword.value.trim();
        loginError.textContent = '';

        if (password === ADMIN_PASSWORD) {
            // Hide login overlay
            loginOverlay.classList.add('hidden');
            
            // Wait for Firebase to be ready, then init dashboard
            await waitForFirebase();
            if (typeof window.initDashboard === 'function') {
                window.initDashboard();
            } else {
                console.error('initDashboard not found');
            }
        } else {
            loginError.textContent = '❌ Incorrect password';
            adminPassword.value = '';
            adminPassword.focus();
        }
    });

    function waitForFirebase(maxWait = 10000) {
        return new Promise((resolve) => {
            if (window.firebaseReady) {
                resolve();
                return;
            }

            const start = Date.now();
            const checkInterval = setInterval(() => {
                if (window.firebaseReady || Date.now() - start > maxWait) {
                    clearInterval(checkInterval);
                    resolve();
                }
            }, 100);
        });
    }

    // Allow ESC to cancel (optional)
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && loginOverlay.classList.contains('login-overlay')) {
            adminPassword.value = '';
            loginError.textContent = '';
        }
    });
});
