/**
 * AURISTRA'26 3D Animations
 * OPTIMIZED VERSION - Reduced animations for better performance
 */

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', function() {
    // Add loaded class to body to make it visible
    document.body.classList.add('loaded');

    // OPTIMIZED: Disabled floating shapes and parallax for better performance
    initParticleSystem();
    init3DTiltEffects();
    // initFloatingShapes(); - Removed: causes performance issues
    initScrollAnimations();
    // initParallax3D(); - Removed: causes scroll jank
});

/**
 * Three.js Particle System for Hero Section
 * OPTIMIZED: Reduced particle count, removed connections, simplified animations
 */
function initParticleSystem() {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ 
        canvas: canvas, 
        alpha: true, 
        antialias: true 
    });

    renderer.setSize(window.innerWidth, window.innerHeight);
    // OPTIMIZED: Reduced pixel ratio to 1 for better performance
    renderer.setPixelRatio(1);

    // Particle geometry
    const particlesGeometry = new THREE.BufferGeometry();
    // OPTIMIZED: Reduced from 100 to 50 particles for better scroll performance
    const particlesCount = 50;
    const posArray = new Float32Array(particlesCount * 3);
    const colorArray = new Float32Array(particlesCount * 3);

    // Neon color palette - simplified
    const neonColors = [
        new THREE.Color(0x00d4ff), // Cyan
        new THREE.Color(0x00b4a0), // Teal
    ];

    for (let i = 0; i < particlesCount; i++) {
        const i3 = i * 3;

        // Position - smaller area for better performance
        posArray[i3] = (Math.random() - 0.5) * 10;
        posArray[i3 + 1] = (Math.random() - 0.5) * 10;
        posArray[i3 + 2] = (Math.random() - 0.5) * 10;

        // Color - assign random neon color
        const color = neonColors[Math.floor(Math.random() * neonColors.length)];
        colorArray[i3] = color.r;
        colorArray[i3 + 1] = color.g;
        colorArray[i3 + 2] = color.b;
    }

    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));

    // Particle material with neon glow
    const particlesMaterial = new THREE.PointsMaterial({
        size: 0.05,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        sizeAttenuation: true
    });

    // Create particle system
    const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
    scene.add(particlesMesh);

    // OPTIMIZED: Removed particle connections (lines) - was causing performance issues

    camera.position.z = 3;

    // Mouse interaction - OPTIMIZED: Throttled for better performance
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;
    let mouseTicking = false;

    document.addEventListener('mousemove', (event) => {
        if (!mouseTicking) {
            requestAnimationFrame(() => {
                mouseX = (event.clientX / window.innerWidth) * 2 - 1;
                mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
                mouseTicking = false;
            });
            mouseTicking = true;
        }
    }, { passive: true });

    // Animation loop - OPTIMIZED: Frame skipping, visibility check, and IntersectionObserver
    let frameCount = 0;
    let isVisible = true;
    let isInViewport = true;
    let animationId;

    // Pause animation when tab is hidden
    document.addEventListener('visibilitychange', () => {
        isVisible = !document.hidden;
    });

    // OPTIMIZED: Use IntersectionObserver to pause when hero section not visible
    const heroObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            isInViewport = entry.isIntersecting;
        });
    }, { threshold: 0.1 });

    const heroSection = document.querySelector('.hero');
    if (heroSection) {
        heroObserver.observe(heroSection);
    }

    function animate() {
        // OPTIMIZED: Pause when not visible or not in viewport
        if (!isVisible || !isInViewport) {
            animationId = requestAnimationFrame(animate);
            return;
        }

        // Frame skipping: render every 2nd frame for better performance
        frameCount++;
        if (frameCount % 2 !== 0) {
            animationId = requestAnimationFrame(animate);
            return;
        }

        // Smooth mouse follow - OPTIMIZED: Reduced update frequency
        targetX += (mouseX - targetX) * 0.005;
        targetY += (mouseY - targetY) * 0.005;

        // Rotate particle system based on mouse - OPTIMIZED: Reduced rotation
        particlesMesh.rotation.y = targetX * 0.1;
        particlesMesh.rotation.x = targetY * 0.1;

        // Auto rotation - OPTIMIZED: Slower rotation
        particlesMesh.rotation.y += 0.0003;
        particlesMesh.rotation.x += 0.0001;

        renderer.render(scene, camera);
        animationId = requestAnimationFrame(animate);
    }

    animate();

    // Handle resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

/**
 * 3D Tilt Effect for Cards - OPTIMIZED: Disabled on touch devices, throttled
 */
function init3DTiltEffects() {
    // Check if touch device - skip tilt effects on mobile
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    if (isTouchDevice) return;

    const tiltCards = document.querySelectorAll('.highlight-card, .workshop-card, .hackathon-card, .sponsor-logo');

    tiltCards.forEach(card => {
        card.classList.add('tilt-card');
        // Add will-change only on hover for performance
        card.addEventListener('mouseenter', () => {
            card.style.willChange = 'transform';
        });
        card.addEventListener('mouseleave', () => {
            card.style.willChange = 'auto';
        });
    });

    // Add tilt event listeners with throttling
    let tiltTicking = false;
    document.querySelectorAll('.tilt-card').forEach(card => {
        card.addEventListener('mousemove', (e) => {
            if (!tiltTicking) {
                requestAnimationFrame(() => {
                    handleTilt(e);
                    tiltTicking = false;
                });
                tiltTicking = true;
            }
        }, { passive: true });
        card.addEventListener('mouseleave', resetTilt, { passive: true });
    });
}

function handleTilt(e) {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // OPTIMIZED: Reduced rotation sensitivity
    const rotateX = ((y - centerY) / centerY) * -5;
    const rotateY = ((x - centerX) / centerX) * 5;

    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.01, 1.01, 1.01)`;
}

function resetTilt(e) {
    const card = e.currentTarget;
    card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale3d(1, 1, 1)';
}

// Floating shapes removed for performance - was causing scroll jank

/**
 * Scroll-triggered 3D Reveal Animations - OPTIMIZED: Faster, simpler
 */
function initScrollAnimations() {
    const revealElements = document.querySelectorAll(
        '.highlight-card, .workshop-card, .section-header, .hackathon-card, .sponsor-logo'
    );

    // OPTIMIZED: Faster animation, no stagger delay for better scroll performance
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('reveal-3d-active');
                // Stop observing after animation
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.05,
        rootMargin: '0px 0px -20px 0px'
    });

    revealElements.forEach((el) => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        // OPTIMIZED: Faster transition, no stagger delay
        el.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
        el.style.willChange = 'opacity, transform';
        observer.observe(el);
    });

    // Add CSS for reveal animation
    const style = document.createElement('style');
    style.textContent = `
        .reveal-3d-active {
            opacity: 1 !important;
            transform: translateY(0) !important;
            will-change: auto;
        }
    `;
    document.head.appendChild(style);
}

/**
 * 3D Section Divider Animation
 */
function create3DDivider() {
    const sections = document.querySelectorAll('.section');
    sections.forEach((section, index) => {
        if (index > 0) {
            const divider = document.createElement('div');
            divider.className = 'section-divider-3d';
            divider.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100px;
                transform: translateY(-50%) rotateX(60deg);
                background: linear-gradient(180deg, transparent, rgba(0, 212, 255, 0.05), transparent);
                pointer-events: none;
                transform-style: preserve-3d;
            `;
            section.style.position = 'relative';
            section.insertBefore(divider, section.firstChild);
        }
    });
}

/**
 * Enhanced 3D Button Hover Effect - OPTIMIZED: Simpler transforms
 */
function init3DButtonEffects() {
    // Skip on touch devices
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    if (isTouchDevice) return;

    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(button => {
        button.addEventListener('mouseenter', function(e) {
            // OPTIMIZED: Simpler transform, no perspective
            this.style.transform = 'translateY(-3px)';
            this.style.boxShadow = '0 10px 20px rgba(0, 212, 255, 0.2)';
        }, { passive: true });
        
        button.addEventListener('mouseleave', function(e) {
            this.style.transform = '';
            this.style.boxShadow = '';
        }, { passive: true });
    });
}

// Initialize button effects
document.addEventListener('DOMContentLoaded', init3DButtonEffects);

/**
 * Countdown 3D Flip Animation - OPTIMIZED: Disabled for performance
 */
function initCountdown3D() {
    // OPTIMIZED: Skip flip animation - causes scroll jank
    // const countdownItems = document.querySelectorAll('.countdown-item');
    // Animation disabled for better scroll performance
}

// Add countdown 3D styles
const countdownStyle = document.createElement('style');
countdownStyle.textContent = `
    .countdown-3d {
        transform-style: preserve-3d;
        transition: transform 0.3s ease;
    }

    .countdown-3d.flipping {
        transform: rotateY(180deg);
    }
`;
document.head.appendChild(countdownStyle);

/**
 * Matrix Code Rain Animation
 */
function initMatrixRain() {
    const matrixContainer = document.getElementById('matrix-rain');
    if (!matrixContainer) return;

    const characters = '01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン';
    const columnCount = Math.floor(window.innerWidth / 20);

    for (let i = 0; i < columnCount; i++) {
        const column = document.createElement('div');
        column.className = 'matrix-column';
        column.style.left = (i * 20) + 'px';
        column.style.animationDuration = (Math.random() * 3 + 2) + 's';
        column.style.animationDelay = Math.random() * 2 + 's';

        // Generate random characters
        let text = '';
        for (let j = 0; j < Math.floor(Math.random() * 30 + 20); j++) {
            text += characters.charAt(Math.floor(Math.random() * characters.length));
        }
        column.textContent = text;

        matrixContainer.appendChild(column);
    }
}

/**
 * Glitch Effect for Text Elements
 */
function initGlitchEffects() {
    const glitchElements = document.querySelectorAll('.glitch-text');

    glitchElements.forEach(element => {
        // Random glitch triggers
        setInterval(() => {
            if (Math.random() < 0.1) { // 10% chance every interval
                element.classList.add('glitch-active');
                setTimeout(() => {
                    element.classList.remove('glitch-active');
                }, 200);
            }
        }, 3000);
    });
}

/**
 * Typing Effect Animation
 */
function initTypingEffect() {
    const typingElements = document.querySelectorAll('.typing-effect');

    typingElements.forEach(element => {
        const text = element.textContent;
        element.textContent = '';
        element.style.width = '0';

        let i = 0;
        const typeWriter = () => {
            if (i < text.length) {
                element.textContent += text.charAt(i);
                i++;
                setTimeout(typeWriter, 100);
            } else {
                // Remove cursor after typing
                element.style.borderRight = 'none';
            }
        };

        // Start typing after a delay
        setTimeout(typeWriter, 1000);
    });
}

/**
 * Terminal Loading Animation for Sections
 */
function initTerminalLoading() {
    const sections = document.querySelectorAll('.section');

    sections.forEach((section, index) => {
        const terminalDiv = document.createElement('div');
        terminalDiv.className = 'terminal-loading';
        terminalDiv.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 3px;
            opacity: 0;
            transition: opacity 0.3s ease;
            z-index: 10;
        `;

        section.style.position = 'relative';
        section.insertBefore(terminalDiv, section.firstChild);

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    terminalDiv.style.opacity = '1';
                    setTimeout(() => {
                        terminalDiv.style.opacity = '0';
                    }, 2000);
                }
            });
        }, { threshold: 0.1 });

        observer.observe(section);
    });
}

/**
 * Flickering Neon Glow Effects
 */
function initNeonFlicker() {
    const neonElements = document.querySelectorAll('.highlight-icon, .stat-value, .countdown-value');

    neonElements.forEach(element => {
        if (Math.random() < 0.3) { // 30% chance to have flicker
            element.classList.add('neon-flicker');
        }
    });
}

/**
 * Code Compilation Animation for Cards
 */
function initCodeCompilation() {
    const cards = document.querySelectorAll('.highlight-card, .hackathon-card');

    cards.forEach(card => {
        card.classList.add('code-compilation');
    });
}

// Initialize hacker-themed animations
// OPTIMIZED: Disabled heavy animations for better performance
document.addEventListener('DOMContentLoaded', function() {
    // initMatrixRain(); - Disabled: creates too many DOM elements
    // initGlitchEffects(); - Disabled: unnecessary overhead
    // initTypingEffect(); - Disabled: not critical
    // initTerminalLoading(); - Disabled: not critical
    // initNeonFlicker(); - Disabled: not critical
    // initCodeCompilation(); - Disabled: not critical
});

/**
 * Logo 3D Glow Effect - OPTIMIZED: Simpler hover effect
 */
function initLogo3DGlow() {
    const logo = document.querySelector('.header-logo');
    if (!logo) return;

    // Skip on touch devices
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    if (isTouchDevice) return;

    logo.classList.add('logo-3d-glow');
    
    const style = document.createElement('style');
    style.textContent = `
        .logo-3d-glow {
            position: relative;
            transition: transform 0.2s ease;
        }
        
        .logo-3d-glow:hover {
            transform: scale(1.05);
        }
    `;
    document.head.appendChild(style);
}

document.addEventListener('DOMContentLoaded', initLogo3DGlow);

// Parallax removed for performance - was causing major scroll jank
