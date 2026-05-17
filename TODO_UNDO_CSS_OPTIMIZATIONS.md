# Undo CSS Optimizations - Task List

## assets/css/cybernetic-bloom.css
- [ ] 1. Restore bloomFloat animation from 4s to 8s (line 55-56)
- [ ] 2. Remove `contain: layout style paint` from bloom-particle (line 57-58)
- [ ] 3. Restore bloomPulse animation from 2s to 3s (line 161-162)
- [ ] 4. Remove `contain: layout style paint` from bloom-center (line 163)
- [ ] 5. Restore ringExpand animation durations (3 instances, lines 178-193)
- [ ] 6. Remove `contain: layout style paint` from bloom-rings (3 instances)
- [ ] 7. Restore branchGrow animation from 2s to 3s (line 220-221)
- [ ] 8. Remove `contain: layout style paint` from bloom-branch (line 222)
- [ ] 9. Restore nodeBloom animation from 2s to 3s (line 248-249)
- [ ] 10. Remove `contain: layout style paint` from bloom-nodes (line 250)
- [ ] 11. Remove mobile media query that disables animations (lines 380-408)

## assets/css/home.css
- [ ] 1. Fix corrupted transition variable names (lines 36-38)
- [ ] 2. Remove `content-visibility: auto` from sections (line 304-305)
- [ ] 3. Remove `contain-intrinsic-size` from sections (line 305)
- [ ] 4. Restore will-change to highlight-card (remove comment, add property)
- [ ] 5. Restore will-change to event-poster (remove comment, add property)
- [ ] 6. Restore will-change to workshop-card (remove comment, add property)
- [ ] 7. Restore will-change to sponsor-logo (remove comment, add property)
- [ ] 8. Remove mobile media query disabling parallax (lines 783-785)
- [ ] 9. Restore original stagger animation delays (lines 1137-1144)
- [ ] 10. Restore original reveal animation (lines 1150-1159)
- [ ] 11. Remove duplicate stagger classes (lines 1165-1174)
