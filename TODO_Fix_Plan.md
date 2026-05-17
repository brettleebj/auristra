# Fix Plan for Registration Issues

## Issues to Fix:

### 1. X-Frame-Options Meta Tag Warning
- Location: registration.html
- Problem: Cannot set X-Frame-Options in meta tag
- Fix: Remove or keep as-is (it's just a warning, not an error)

### 2. SVG Path Error (d attribute)
- Location: registration.html WhatsApp icon
- Problem: Malformed SVG path in WhatsApp SVG icon
- Fix: Replace with correct SVG path

### 3. addEventListener Null Error (Line 340)
- Location: registration.html 
- Problem: Trying to add event listener to element that doesn't exist
- Fix: Add null checks before adding event listeners

### 4. CSP Violation - Google Tag Manager
- Location: helpers.ts or registration.html
- Problem: CSP blocks googletagmanager.com
- Fix: Add googletagmanager.com to script-src in CSP

### 5. Working - Hackathon Registration Not Page Refresh
- Location: firebase-registration.js and registration.html
- Problem: Form submitting and refreshing instead of showing success
- Fix: 
  1. Ensure e.preventDefault() is called at the very start
  2. Fix the success message display flow
  3. Ensure form doesn't submit traditionally

## Files to Edit:
1. registration.html - Fix CSP, SVG, and add null checks
2. assets/js/firebase-registration.js - Ensure proper form submission handling
