# DBA Business Bank - Design Guidelines

## Design Approach
**System**: Stripe-inspired fintech design with Material Design components for data-heavy interfaces
**Rationale**: Banking applications require trust, clarity, and efficient data presentation. Stripe's approach to fintech UI provides the perfect balance of professionalism and modern aesthetics.

## Typography
- **Primary Font**: Inter (Google Fonts)
- **Secondary/Accent**: JetBrains Mono (for numbers, account balances, transaction IDs)
- **Hierarchy**:
  - Hero/Page Titles: text-4xl/text-5xl, font-bold
  - Section Headers: text-2xl/text-3xl, font-semibold
  - Card Titles: text-lg, font-semibold
  - Body Text: text-base, font-normal
  - Financial Data: text-xl/text-2xl, font-mono, font-medium
  - Small Labels: text-sm, font-medium

## Layout System
**Spacing Units**: Consistent use of p-4, p-6, p-8, gap-4, gap-6, gap-8
**Container**: max-w-7xl for main content, max-w-md for forms/auth flows

## Core Components

### Authentication Flow
**Two-Step Registration**:
1. **MGS Payment Gate**: Centered card (max-w-md), clean form with payment amount prominently displayed in financial typography, trust indicators (secure payment badge)
2. **DBA Account Creation**: Similar card layout, progress indicator showing "Step 2 of 2", input fields with clear validation states

**Login Page**: Centered card with bank logo, streamlined single-screen login, "Register" secondary action

### Dashboard Layout
**Structure**: Fixed sidebar navigation (w-64) with main content area
- **Sidebar**: Dark, minimal with icon + label navigation items
- **Top Bar**: Account balance summary, profile dropdown, quick transfer button
- **Main Content**: Grid-based dashboard cards (grid-cols-1 md:grid-cols-2 lg:grid-cols-3)

### Key Dashboard Cards
1. **Balance Overview**: Large financial display with MGS currency, trend indicator
2. **Quick Actions**: Transfer, Invest, View Stores - icon buttons with labels
3. **Recent Transactions**: Table with alternating row backgrounds, monospace amounts
4. **Investment Portfolio**: Bar chart visualization with percentage gains/losses
5. **Business Assets**: List of owned stores with revenue metrics
6. **Income Summary**: Monthly/yearly breakdown with simple line chart

### Transaction & Transfer Interfaces
**Transfer Form**: Two-column layout (from account | to account), amount input with large numeric display, confirmation step with review summary
**Transaction History**: Filterable table with pagination, search functionality, export option

### Investment/Business Management
**Store Listings**: Card grid showing available stores to purchase, includes preview image placeholders, price in MGS, expected ROI
**My Stores**: Table view with store name, purchase date, revenue, management actions

## Navigation Structure
- Dashboard (home icon)
- Transfers (swap icon)
- Investments (trending icon)
- My Stores (building icon)
- Transactions (list icon)
- Settings (gear icon)

## Visual Elements
**Cards**: Subtle border, rounded corners (rounded-lg), shadow-sm on hover
**Buttons**: 
- Primary: Solid, rounded-md, font-medium
- Secondary: Bordered with transparent background
- Icon buttons: Circle or square with hover state
**Tables**: Striped rows, sticky headers, hover highlight
**Charts**: Use Chart.js or similar via CDN, muted palette

## Trust & Security Indicators
- SSL badge in footer
- "Secure Transaction" labels on payment flows
- Two-factor authentication toggle in settings
- Transaction confirmation modals with explicit amounts

## Responsive Behavior
- Mobile: Sidebar collapses to bottom navigation bar, cards stack to single column
- Tablet: Two-column card grid, condensed sidebar
- Desktop: Full three-column dashboard grid, expanded sidebar

## Images
**Logo Placeholder**: Simple geometric icon representing DBA (rectangle with "DBA" text)
**Store Previews**: Rectangular placeholders (16:9) with gradient overlays and store names
**No large hero images** - this is a functional banking dashboard

## Animations
Minimal: Smooth transitions on card hovers (150ms), loading spinners for transactions, success checkmarks on completed actions