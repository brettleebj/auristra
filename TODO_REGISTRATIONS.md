# TODO: Fix Symposium Registrations Table to Show Phone Numbers

## Task: Add phone number column to symposium registrations table in admin dashboard

### Steps:
1. [x] Modify admin.html to add "Phone" column header in symposium table
2. [x] Modify assets/js/admin-dashboard.js to add phone data in symposium table rows

### Details:
- The symposium registration data includes phone numbers (collected in firebase-registration.js)
- Currently the symposium table in admin.html does NOT display phone numbers
- Need to add phone column between Email and College columns

### Files to Edit:
1. admin.html - Add phone column header in symposium table
2. assets/js/admin-dashboard.js - Add phone data in displaySymposiumTable function

### Changes Made:
1. Added `<th>Phone</th>` after Email column header in symposium table
2. Added `<td>${registration.phone || 'N/A'}</td>` after email data in symposium table rows
