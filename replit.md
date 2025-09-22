# LAD Transport Management System

## Overview
This is a comprehensive transportation management system built with a modern full-stack architecture. The application provides fleet management, order tracking, route optimization, and customer relationship management for transportation companies. It features a React frontend with TypeScript, Express.js backend, PostgreSQL database with Drizzle ORM, and integrated Replit authentication.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **Styling**: Tailwind CSS with shadcn/ui component library
- **Router**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query for server state management
- **Form Handling**: React Hook Form with Zod validation
- **UI Components**: Radix UI primitives with custom styling

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Neon serverless driver
- **ORM**: Drizzle ORM for type-safe database operations
- **Authentication**: Replit Auth with OpenID Connect
- **Session Management**: PostgreSQL-backed sessions with connect-pg-simple
- **File Processing**: Multer for file uploads, ExcelJS for Excel parsing

### Database Schema
The system manages six core entities:
- **Users**: Authentication and role-based access (admin, operator, viewer)
- **Customers**: Client information with contact details and addresses
- **Drivers**: Driver profiles with license information
- **Vehicles**: Fleet management with capacity and fuel type tracking
- **Orders**: Transportation requests with status tracking
- **Routes**: Predefined routes with cost calculations
- **Tracking Events**: Real-time location and status updates

## Key Components

### Authentication System
- Replit OAuth integration for secure user authentication
- Role-based access control with four user levels (viewer, operator, admin, super_admin)
- Session persistence using PostgreSQL storage
- Automatic session refresh and unauthorized request handling
- Configurable master password system for administrative operations
- Comprehensive user management interface with permission controls

### Order Management
- Complete order lifecycle management from creation to delivery
- Status tracking (pending, in transit, delivered, cancelled)
- Customer, driver, and vehicle assignment
- Real-time tracking capabilities

### Fleet Management
- Vehicle registration and capacity management
- Driver profile management with license validation
- Route planning with cost estimation
- Performance tracking and reporting

### Data Import System
- Excel and CSV file processing for bulk data imports
- Template generation for standardized data entry
- Validation and error handling for imported data
- Support for customers, drivers, vehicles, and orders

### Dashboard and Analytics
- Key performance indicators (KPIs) overview
- Performance charts and metrics
- Real-time order status monitoring
- Financial reporting capabilities

## Data Flow

### Request Processing
1. Client requests authenticated through Replit Auth middleware
2. Route handlers validate user permissions and input data
3. Database operations performed through Drizzle ORM
4. Responses formatted and returned with error handling

### File Upload Processing
1. Files uploaded via Multer to memory storage
2. ExcelJS or CSV parser processes file content
3. Data validation against schema definitions
4. Batch insertion into database with transaction support

### Real-time Updates
- Query invalidation triggers automatic UI updates
- Optimistic updates for immediate user feedback
- Error boundaries handle failed operations gracefully

## External Dependencies

### Core Framework Dependencies
- React ecosystem (React, React DOM, React Hook Form)
- Express.js with middleware (session, multer, CORS)
- Database (Drizzle ORM, Neon PostgreSQL driver)
- Authentication (Passport.js, OpenID Client)

### UI and Styling
- Tailwind CSS for utility-first styling
- Radix UI for accessible component primitives
- Lucide React for consistent iconography
- shadcn/ui for pre-built component patterns

### Development Tools
- TypeScript for type safety
- Vite for development server and building
- ESBuild for server-side bundling
- Replit-specific development plugins

## Deployment Strategy

### Development Environment
- Vite development server with hot module replacement
- Express server with automatic restart on changes
- Database migrations through Drizzle Kit
- Replit integration for seamless development experience

### Production Build Process
1. Frontend built with Vite to optimized static assets
2. Backend bundled with ESBuild for Node.js deployment
3. Database schema deployed via Drizzle migrations
4. Environment variables configured for production services

### Database Management
- Schema versioning through Drizzle Kit migrations
- Connection pooling for scalable database access
- Backup and restore procedures for data protection
- Performance monitoring and optimization

## Recent Changes
- **Real Data Dashboard**: Completely synchronized dashboard with authentic data from orders and freights
- **KPI Calculation Fix**: Dashboard now shows real deliveries (orders + approved freights today), real in-transit count, real pending count, and real monthly revenue
- **Removed Mock Data**: Eliminated all fake percentages (+12% vs ontem, +8% vs mês anterior) and static numbers (12 rotas ativas, 5 atrasados)
- **Freight Reports Fix**: Fixed date parameter issue in freight reports API - dates now properly passed from frontend to backend
- **Enhanced Dashboard Metrics**: Entregas Hoje includes both delivered orders and approved freights from today, updating in real-time when freights are approved
- **Authentic Revenue**: Monthly revenue combines delivered orders and approved freights for accurate financial tracking
- **Clean UI Labels**: Replaced misleading comparison texts with descriptive subtitles (e.g., "Entregas concluídas", "Total do mês atual")
- **Report Page Cleanup**: Removed all fake metrics from reports page, showing only real data or "Dados em desenvolvimento" for features not yet implemented
- **Farm Display Enhancement**: Customer address (farm name) now appears in parentheses next to client names in freight listings and PDF reports for better route identification
- **Auto-Date Assignment**: New freights automatically default to current date to prevent date discrepancies
- **LAD Sequential Numbering**: Approved freights receive sequential LAD numbers (LAD-01, LAD-02, etc.) with automatic gap filling when freights are deleted
- **Freight Edit Preservation**: Editing freights now preserves existing expense data instead of resetting to zero, improving workflow efficiency
- **PDF Layout Optimization**: Driver settlement reports redesigned with proper spacing and multi-line layout to prevent text overlap and improve readability
- **Dark/Light Theme System**: Complete dual theme implementation with orange primary color and context provider for theme management
- **New Login Design**: Modern LAD TRANSPORTE branded login page with dark theme and orange accents
- **User Management System**: Three-tier permission system (viewer, operator, admin) with admin panel for user creation and management
- **Admin Authentication**: Secure admin login system with Bearer token authentication for user management operations
- **Persistent User Storage**: In-memory storage system for administrative users with full CRUD operations (create, read, update, delete)
- **Multi-Level Login System**: Support for built-in admin (admin/admin123) and created users with role-based authentication
- **Expense Report Export**: Fixed and implemented complete Excel export functionality for expenses with proper Portuguese formatting and all data fields
- **Production Build System**: Complete build system configured with optimized frontend (1.1MB) and backend (112KB) for deployment
- **VPS Deployment Guide**: Comprehensive deployment documentation created specifically for Hostinger VPS hosting with Node.js, PostgreSQL, PM2, and Nginx configuration
- **VPS Hosting Focus**: Returning to web-based version for VPS deployment after desktop exploration
- **Integrated Expense System**: Complete expense tracking integrated into freight creation form with dedicated fields for fuel, toll, mechanic, transportation, tire shop, car wash, and other expenses
- **Freight Type Differentiation**: Automatic calculation for JBS freight type vs manual entry for Gado Magro freight type with conditional form fields
- **Enhanced PDF Reports**: Completely rewritten PDF service using Puppeteer with professional formatting, real database data integration, and comprehensive financial summaries
- **Real-time Expense Processing**: Backend processes and stores expenses during freight creation, linking them automatically to freight records
- **Conditional UI Logic**: Smart form fields that show/hide based on freight type selection, providing appropriate input methods for each freight category
- **Advanced User Permission System**: Upgraded to four-tier permission system (Viewer, Operator, Admin, Super Admin) with comprehensive role-based access control
- **Configurable Master Password**: Implemented system-wide configurable master password with secure storage in system_settings table and change audit trail
- **Complete Settings Interface**: Created comprehensive Settings page with three functional tabs (Segurança, Usuários, Geral) for complete system administration
- **Router Architecture Redesign**: Implemented PrivateRoute wrapper system for proper authentication handling and eliminated 404 errors on protected routes
- **Enhanced User Management**: Full CRUD operations for user permissions with real-time role changes, master password validation, and detailed permission descriptions
- **Advanced Settings APIs**: Complete backend implementation with GET/PUT endpoints for system settings, user management, and permission controls with proper validation
- **Security Validation Framework**: Multi-layer security with master password requirements for critical operations and comprehensive permission checking

## Changelog
- June 27, 2025. Initial setup
- June 27, 2025. Added freight management system with automatic price calculation
- July 22, 2025. Explored Windows desktop version but returned to VPS web hosting approach

## User Preferences
Preferred communication style: Simple, everyday language.
Deployment preference: Hostinger VPS with complete Node.js/PostgreSQL setup.
Focus: Web-based application for VPS hosting, not desktop conversion.