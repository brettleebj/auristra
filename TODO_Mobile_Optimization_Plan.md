# Mobile Optimization & Gap Reduction Plan

## Task Overview
Optimize all pages for mobile view and reduce gaps between sections (specifically between "Explore Our Competitions", "Register Now", and "View Schedule" sections).

## Information Gathered

### Files Analyzed:
1. **assets/css/home.css** - Main CSS file with all styling
2. **home.html** - Homepage with hero section and multiple content sections
3. **events.html** - Events page with competition cards
4. **registration.html** - Registration form page
5. **schedule.html** - Schedule timeline page
6. **TODO_Mobile_Optimization.md** - Previous work notes

### Current Issues Identified:
1. **Gap between hero and content sections**: Currently uses `--spacing-lg: 2rem` which is too large on mobile
2. **Section padding**: `.section` has `padding: var(--spacing-md) var(--spacing-md)` which is 1.5rem - needs reduction
3. **Hero padding**: Large padding on hero section creates unnecessary gaps
4. **CTA button spacing**: The hero-cta buttons need better mobile stacking
5. **Grid layouts**: Need adjustment for smaller screens

### CSS Variables for Spacing:
- `--spacing-xs: 0.5rem;`
- `--spacing-sm: 1rem;`
- `--spacing-md: 1.5rem;`
- `--spacing-lg: 2rem;`
- `--spacing-xl: 2.5rem;`
- `--spacing-2xl: 3rem;`

## Plan

### Step 1: Reduce Section Padding in CSS
- Reduce `.hero` padding from `calc(80px + var(--spacing-lg))` to `calc(60px + var(--spacing-sm))` on mobile
- Reduce `.section` padding from `var(--spacing-md)` to `var(--spacing-sm)` on mobile
- Reduce gap between sections by adjusting margins

### Step 2: Mobile Responsive Improvements
- Enhance 768px breakpoint styles
- Enhance 480px breakpoint styles
- Ensure buttons stack properly with reduced gaps

### Step 3: Test and Verify
- Verify changes work across all pages

## Files to Edit:
- assets/css/home.css - Main CSS with mobile optimizations

## Implementation Steps:
1. Edit CSS to reduce gaps between sections
2. Optimize hero section for mobile
3. Ensure CTA buttons have proper spacing
4. Verify all pages load correctly
