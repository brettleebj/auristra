# Animation Optimization TODO

## Files to Optimize:

### 1. assets/js/3d-animations.js ✅ COMPLETED
- [x] Reduce particle count from 100 to 50
- [x] Add frame skipping (render every 2nd frame)
- [x] Pause particle animation when tab is not visible
- [x] Disable 3D tilt effects on mobile/touch devices
- [x] Reduce mouse tracking sensitivity
- [x] Add will-change: transform only during active animations

### 2. assets/css/cybernetic-bloom.css ✅ COMPLETED
- [x] Reduce animation durations (8s → 4s for bloomFloat, 3s → 2s for others)
- [x] Add CSS contain: layout style paint for animated elements
- [x] Disable heavy animations on mobile (display: none)
- [x] Faster title animations (2s → 1.5s)

### 3. assets/css/home.css ✅ COMPLETED
- [x] Add will-change: transform to animated cards
- [x] Reduce transition durations (0.3s → 0.2s, 0.2s → 0.15s)
- [x] Disable parallax-float animation on mobile
- [x] Reduced hover transform distances (-8px → -5px, -5px → -3px)
- [x] Faster stagger delays (0.1s → 0.05s increments)

### 4. home.html ✅ COMPLETED
- [x] Add passive event listeners for scroll
- [x] Reduce 3D card tilt sensitivity (10deg → 5deg rotation)
- [x] Disable complex hover effects on mobile (touch device detection)
- [x] Add will-change optimization for card animations
- [x] Stop IntersectionObserver after animation completes
