/**
 * AURISTRA'26 Splash Screen Loader
 * Enhanced with particle effects and animations
 */

document.addEventListener('DOMContentLoaded', function() {
    // Create particles
    createParticles();
    
    // Create arc animation
    createArc();
    
    // Auto redirect after animation
    setTimeout(function() {
        // Add fade out effect
        const body = document.body;
        body.style.animation = 'fadeOut 1s ease-in-out forwards';
        
        // Redirect after fade out
        setTimeout(function() {
            window.location.href = 'home.html';
        }, 1000);
    }, 3500);
    
    // Add fade out keyframe
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeOut {
            from { opacity: 1; }
            to { opacity: 0; }
        }
    `;
    document.head.appendChild(style);
});

/**
 * Create floating particles - OPTIMIZED: Reduced count for better performance
 */
function createParticles() {
    const container = document.getElementById('particles');
    if (!container) return;
    
    // OPTIMIZED: Reduced from 50 to 25 particles for better performance
    const particleCount = 25;
    
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 15 + 's';
        particle.style.animationDuration = (15 + Math.random() * 10) + 's';
        // OPTIMIZED: Use CSS custom property for parallax instead of direct style manipulation
        particle.style.setProperty('--parallax-x', '0px');
        particle.style.setProperty('--parallax-y', '0px');
        container.appendChild(particle);
    }
}

/**
 * Create arc animation around logo
 */
function createArc() {
    const container = document.querySelector('.splash-container');
    if (!container) return;
    
    // Create arc container
    const arcContainer = document.createElement('div');
    arcContainer.className = 'arc-container';
    arcContainer.style.cssText = 'position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 300px; height: 300px; pointer-events: none; z-index: -1;';
    
    // Create three arcs
    for (let i = 0; i < 3; i++) {
        const arc = document.createElement('div');
        arc.className = 'arc';
        const size = 100 - (i * 20);
        const duration = 10 - (i * 2);
        arc.style.cssText = `
            position: absolute;
            width: ${size}%;
            height: ${size}%;
            top: ${(100 - size) / 2}%;
            left: ${(100 - size) / 2}%;
            border: 2px solid transparent;
            border-top: 2px solid #00d4ff;
            border-radius: 50%;
            animation: rotateArc ${duration}s linear infinite;
            opacity: ${0.6 - (i * 0.15)};
        `;
        arcContainer.appendChild(arc);
    }
    
    // Insert before the first child of splash container
    const firstChild = container.firstElementChild;
    if (firstChild) {
        container.insertBefore(arcContainer, firstChild);
    } else {
        container.appendChild(arcContainer);
    }
    
    // Add rotate animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes rotateArc {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
    `;
    document.head.appendChild(style);
}

/**
 * Glow animation for logo - OPTIMIZED: Uses CSS animation instead of JS setInterval
 */
function animateLogoGlow() {
    const logo = document.querySelector('.splash-logo svg');
    if (!logo) return;
    
    // OPTIMIZED: Use CSS animation instead of setInterval for better performance
    logo.style.animation = 'logoGlow 2s ease-in-out infinite';
    
    // Add keyframes if not already present
    if (!document.getElementById('logo-glow-style')) {
        const style = document.createElement('style');
        style.id = 'logo-glow-style';
        style.textContent = `
            @keyframes logoGlow {
                0%, 100% { filter: drop-shadow(0 0 10px rgba(0, 212, 255, 0.4)); }
                50% { filter: drop-shadow(0 0 20px rgba(0, 212, 255, 0.8)); }
            }
        `;
        document.head.appendChild(style);
    }
}

// Initialize logo glow
animateLogoGlow();

/**
 * Loading progress bar animation
 */
function animateProgressBar() {
    const progress = document.querySelector('.loading-progress');
    if (!progress) return;
    
    progress.style.width = '0%';
    progress.style.transition = 'width 3s ease-in-out';
    
    // Trigger animation
    setTimeout(() => {
        progress.style.width = '100%';
    }, 100);
}

// Call after DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', animateProgressBar);
} else {
    animateProgressBar();
}

/**
 * Typing effect for loading text
 */
function animateLoadingText() {
    const loadingText = document.querySelector('.loading-text');
    if (!loadingText) return;
    
    const text = loadingText.textContent;
    loadingText.textContent = '';
    loadingText.style.borderRight = '2px solid #00d4ff';
    
    let i = 0;
    const typeWriter = () => {
        if (i < text.length) {
            loadingText.textContent += text.charAt(i);
            i++;
            setTimeout(typeWriter, 100);
        }
    };
    
    setTimeout(typeWriter, 500);
}

// Initialize typing effect
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', animateLoadingText);
} else {
    animateLoadingText();
}

/**
 * Parallax effect for particles on mouse move - OPTIMIZED: Throttled and uses CSS transforms
 */
(function initParallax() {
    let ticking = false;
    let mouseX = 0;
    let mouseY = 0;
    
    document.addEventListener('mousemove', function(e) {
        mouseX = (e.clientX / window.innerWidth - 0.5) * 20;
        mouseY = (e.clientY / window.innerHeight - 0.5) * 20;
        
        if (!ticking) {
            requestAnimationFrame(function() {
                const particles = document.querySelectorAll('.particle');
                particles.forEach((particle, index) => {
                    const speed = (index + 1) * 0.5;
                    // OPTIMIZED: Use CSS custom properties for GPU-accelerated transforms
                    particle.style.setProperty('--parallax-x', `${mouseX * speed}px`);
                    particle.style.setProperty('--parallax-y', `${mouseY * speed}px`);
                    particle.style.transform = 'translate(var(--parallax-x), var(--parallax-y))';
                });
                ticking = false;
            });
            ticking = true;
        }
    }, { passive: true });
    
    // OPTIMIZED: Pause animations when tab is not visible
    document.addEventListener('visibilitychange', function() {
        const particles = document.querySelectorAll('.particle');
        if (document.hidden) {
            particles.forEach(p => p.style.animationPlayState = 'paused');
        } else {
            particles.forEach(p => p.style.animationPlayState = 'running');
        }
    });
})();

/**
 * Countdown timer for splash screen
 */
function initSplashCountdown() {
    // Add countdown display to splash screen
    const splashContainer = document.querySelector('.splash-container');
    if (!splashContainer) return;
    
    const countdownHTML = `
        <div class="splash-countdown" style="margin-top: 20px; opacity: 0.8;">
            <p style="color: #78909c; font-size: 0.8rem; margin-bottom: 10px;">Event starts in</p>
            <div style="display: flex; justify-content: center; gap: 15px;">
                <div style="text-align: center;">
                    <div id="splash-days" style="font-size: 1.5rem; font-weight: bold; color: #00d4ff;">00</div>
                    <div style="font-size: 0.7rem; color: #78909c;">Days</div>
                </div>
                <div style="text-align: center;">
                    <div id="splash-hours" style="font-size: 1.5rem; font-weight: bold; color: #00d4ff;">00</div>
                    <div style="font-size: 0.7rem; color: #78909c;">Hours</div>
                </div>
                <div style="text-align: center;">
                    <div id="splash-minutes" style="font-size: 1.5rem; font-weight: bold; color: #00d4ff;">00</div>
                    <div style="font-size: 0.7rem; color: #78909c;">Minutes</div>
                </div>
                <div style="text-align: center;">
                    <div id="splash-seconds" style="font-size: 1.5rem; font-weight: bold; color: #00d4ff;">00</div>
                    <div style="font-size: 0.7rem; color: #78909c;">Seconds</div>
                </div>
            </div>
        </div>
    `;
    
    // Insert countdown before footer
    const footer = document.querySelector('.footer-text');
    if (footer) {
        footer.insertAdjacentHTML('beforebegin', countdownHTML);
        
        // Update countdown - OPTIMIZED: Store interval ID for cleanup
        const eventDate = new Date('March 13, 2026 10:00:00').getTime();
        let countdownInterval;
        
        function updateSplashCountdown() {
            const now = new Date().getTime();
            const distance = eventDate - now;
            
            if (distance < 0) {
                clearInterval(countdownInterval);
                return;
            }
            
            const days = Math.floor(distance / (1000 * 60 * 60 * 24));
            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);
            
            const daysEl = document.getElementById('splash-days');
            const hoursEl = document.getElementById('splash-hours');
            const minutesEl = document.getElementById('splash-minutes');
            const secondsEl = document.getElementById('splash-seconds');
            
            if (daysEl) daysEl.textContent = days.toString().padStart(2, '0');
            if (hoursEl) hoursEl.textContent = hours.toString().padStart(2, '0');
            if (minutesEl) minutesEl.textContent = minutes.toString().padStart(2, '0');
            if (secondsEl) secondsEl.textContent = seconds.toString().padStart(2, '0');
        }
        
        // OPTIMIZED: Pause countdown when tab is hidden
        document.addEventListener('visibilitychange', function() {
            if (document.hidden) {
                clearInterval(countdownInterval);
            } else {
                updateSplashCountdown();
                countdownInterval = setInterval(updateSplashCountdown, 1000);
            }
        });
        
        countdownInterval = setInterval(updateSplashCountdown, 1000);
        updateSplashCountdown();
    }
}

// Initialize splash countdown
initSplashCountdown();
