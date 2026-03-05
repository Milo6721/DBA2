# DBA Business Bank

## Overview

DBA Business Bank is a fintech banking application built for business users to manage finances using MGS (in-game/virtual) currency. The platform enables users to view account balances, make transfers, invest in virtual assets, purchase and manage virtual stores, and track transaction history. It features a Stripe-inspired professional design with comprehensive two-factor authentication options.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode support)
- **Build Tool**: Vite with custom plugins for Replit integration

The frontend follows a page-based structure with shared components:
- Pages located in `client/src/pages/` (dashboard, transfers, investments, stores, transactions, settings, admin)
- Reusable UI components in `client/src/components/ui/`
- Authentication context provider in `client/src/lib/auth.tsx`
- API communication through `client/src/lib/queryClient.ts`

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **API Pattern**: RESTful JSON API endpoints under `/api/`
- **Authentication**: Custom session-based auth with localStorage token storage
- **2FA Support**: TOTP (authenticator apps) and picture-based verification using `otplib`

Key backend files:
- `server/index.ts` - Express app setup and middleware
- `server/routes.ts` - API route definitions
- `server/storage.ts` - Database access layer implementing IStorage interface
- `server/db.ts` - Drizzle database connection

### Data Model
Defined in `shared/schema.ts` using Drizzle ORM:
- **Users**: Account info, credentials, balance, 2FA settings
- **Transactions**: Financial transaction records (deposits, withdrawals, transfers, investments, store income)
- **Stores**: Virtual business assets users can purchase
- **Investments**: Investment records with different risk/return profiles

### Design System
Following `design_guidelines.md`:
- Stripe-inspired fintech aesthetic
- Typography: Inter (primary), JetBrains Mono (financial data)
- Consistent spacing using Tailwind's p-4, p-6, p-8 scale
- Fixed sidebar navigation (w-64) with main content area
- Card-based dashboard layout with grid system

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, configured via `DATABASE_URL` environment variable
- **Drizzle ORM**: Type-safe database queries with automatic schema inference
- **connect-pg-simple**: PostgreSQL session storage for Express

### Authentication & Security
- **otplib**: TOTP code generation and verification for 2FA
- **qrcode**: QR code generation for authenticator app setup

### UI Framework
- **Radix UI**: Accessible component primitives (dialogs, dropdowns, tooltips, etc.)
- **shadcn/ui**: Pre-styled component implementations
- **Tailwind CSS**: Utility-first styling
- **Lucide React**: Icon library

### Build & Development
- **Vite**: Frontend build tool with HMR
- **esbuild**: Server bundling for production
- **tsx**: TypeScript execution for development

### Data Validation
- **Zod**: Runtime schema validation
- **drizzle-zod**: Automatic Zod schema generation from Drizzle tables