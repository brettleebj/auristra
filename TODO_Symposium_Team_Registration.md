# Symposium Team Registration Implementation - COMPLETED

## Plan
Enable symposium registration as team-based only (3 members per team - Team Leader + 2 Members)

## Steps Completed:
1. [x] registration.html - Already had Step 2 for Team Details (Team Leader + 2 Members)
2. [x] registration.html - Already had payment as Step 3
3. [x] Update firebase-registration.js - Handle team data for symposium
   - collectFormData now collects team data from symposiumForm
   - validateForm now validates both payment and team forms

## Changes Made:
- Updated `collectFormData` function in firebase-registration.js:
  - Collects team data from symposiumForm (team details)
  - Collects payment data from symposiumFormPayment
  - Includes all team member details: teamName, leaderName, leaderEmail, leaderPhone, member2Name, member2Email, member2Phone, member3Name, member3Email, member3Phone, college
  - Collects selected events (technical and non-technical)
  - Sets amountPaid to 750

- Updated `validateForm` function in firebase-registration.js:
  - For symposium payment form submission, validates fields from both the payment form and team details form
  - Ensures all required team fields are filled before submission
