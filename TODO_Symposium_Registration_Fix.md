# Symposium Registration Fix Plan

## Problem
- Symposium registration not storing data in database after clicking submit
- Success message not showing properly
- Admin panel not showing symposium registrations

## Root Causes
1. Firebase submission might be failing silently
2. Success message display logic may have issues
3. Form data collection may be incomplete

## Fix Plan

### Step 1: Improve Firebase Registration Handler
- [ ] Add more detailed logging for debugging
- [ ] Add console.log to trace form submission flow
- [ ] Ensure all required Firebase imports are available
- [ ] Add fallback if Firebase fails to initialize

### Step 2: Fix Success Message Display
- [ ] Ensure symposium success message shows after form submission
- [ ] Hide all form steps before showing success
- [ ] Add proper element finding as fallback

### Step 3: Verify Data Storage
- [ ] Test that data is actually saved to Firestore
- [ ] Check that all form fields are captured
- [ ] Ensure symposium_registrations collection gets the data

### Step 4: Admin Dashboard Verification
- [ ] Ensure admin panel loads symposium data
- [ ] Add debug info to show data loading status
- [ ] Test filtering and search functionality

## Files to Modify
1. `assets/js/firebase-registration.js` - Main registration handler
2. `assets/js/admin-dashboard.js` - Admin panel data loading (if needed)

## Testing Steps
1. Fill out symposium registration form completely
2. Submit and check console for any errors
3. Verify success message appears
4. Check admin panel for new registration
5. Check Firestore console for stored data
