# CSP and Security Headers Fix - Progress Tracker

## Tasks:
- [ ] Update firebase.json with proper HTTP headers
- [ ] Fix index.html - Remove X-Frame-Options, update CSP
- [ ] Fix home.html - Remove X-Frame-Options, update CSP
- [ ] Fix about.html - Remove X-Frame-Options, update CSP
- [ ] Fix contact.html - Remove X-Frame-Options, update CSP
- [ ] Fix events.html - Remove X-Frame-Options, update CSP
- [ ] Fix schedule.html - Remove X-Frame-Options, update CSP
- [ ] Fix hackathon.html - Remove X-Frame-Options, update CSP
- [ ] Fix prizes.html - Remove X-Frame-Options, update CSP
- [ ] Fix facilities.html - Remove X-Frame-Options, update CSP
- [ ] Fix workshops.html - Remove X-Frame-Options, update CSP
- [ ] Fix registration.html - Remove X-Frame-Options, update CSP
- [ ] Fix admin.html - Remove X-Frame-Options, update CSP
- [ ] Fix hackathon-submit.html - Remove X-Frame-Options, update CSP
- [ ] Fix test-data.html - Remove X-Frame-Options, update CSP
- [ ] Fix splash.html - Remove X-Frame-Options, update CSP

## Changes Summary:
1. Remove: `<meta http-equiv="X-Frame-Options" content="DENY">` (invalid in meta tags)
2. Update CSP to include:
   - `https://www.googletagmanager.com` in script-src
   - `https://www.gstatic.com` in connect-src
3. Add HTTP headers in firebase.json for X-Frame-Options and other security headers
