# Header Scroll & Announcement Scroll Implementation

## Task Summary
- Header should hide when user scrolls down and show when user scrolls up (hide-on-scroll)
- Announcement bar should horizontally scroll on both mobile and desktop

## Current State
- Header: Has fixed position, changes background on scroll but no hide/show behavior
- Announcement: Has scroll animation but needs horizontal scrolling for overflow content

## Changes Required

### 1. home.html - Header Scroll Behavior
- Add hide-on-scroll JavaScript: detect scroll direction, hide header on scroll down, show on scroll up
- Keep header visible at top when shown
- Smooth transition animations

### 2. home.html - Announcement Bar Horizontal Scroll  
- Ensure announcement content can scroll horizontally when it overflows
- Add horizontal scroll container for mobile and desktop
- Keep the existing scroll animation

### 3. assets/css/home.css - Announcement Styles
- Add horizontal scroll styles for announcement content
- Ensure no wrapping on desktop, scrollable on overflow
