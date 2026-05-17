# Performance Optimization TODO

## Phase 1: Fix Scroll Performance (home.html) ✅ COMPLETED
- [x] Replace setTimeout throttling with requestAnimationFrame
- [x] Add passive event listeners properly
- [x] Optimize header scroll effect

## Phase 2: Optimize Loader (assets/js/loader.js) ✅ COMPLETED
- [x] Reduce particle count from 50 to 25
- [x] Optimize mousemove parallax with CSS transforms
- [x] Pause animations when tab not visible

## Phase 3: Clean up CSS (assets/css/home.css) ✅ COMPLETED
- [x] Remove will-change from static elements
- [x] Add content-visibility: auto to sections
- [x] Optimize animation delays

## Phase 4: Optimize 3D Animations (assets/js/3d-animations.js) ✅ COMPLETED
- [x] Add IntersectionObserver to pause Three.js when hero not visible
- [x] Throttle mouse events
- [x] Optimize particle system

## Phase 5: Testing
- [ ] Test scroll smoothness
- [ ] Verify animations still work
- [ ] Check mobile performance
