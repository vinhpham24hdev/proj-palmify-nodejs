# E-commerce Platform

## Overview
This project is a comprehensive e-commerce platform featuring a React frontend and an Express.js backend, leveraging Supabase for authentication and PostgreSQL for data storage. It includes both an administrative portal for business management and a customer-facing shop interface. The platform aims to provide a robust, scalable solution for online retail, supporting various e-commerce functionalities from product and order management to customer relations and marketing. The business vision is to deliver a seamless shopping experience and efficient management tools, catering to a wide market and ambitious growth.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: React with TypeScript.
- **UI/UX**: Tailwind CSS and shadcn/ui components for a modern, responsive design.
- **State Management**: TanStack Query for efficient server state handling.
- **Routing**: Wouter for client-side navigation.
- **Build**: Vite for optimized development and production builds.

### Backend
- **Framework**: Express.js with TypeScript.
- **API Design**: RESTful API supporting comprehensive CRUD operations.
- **ORM**: Drizzle ORM for type-safe database interactions.

### Database
- **Type**: PostgreSQL (provider-agnostic, e.g., Supabase, Railway, Neon).
- **Schema Management**: Drizzle migrations for incremental updates.
- **Security**: Strict Row Level Security (RLS) policies on all tables, ensuring API-only access and blocking direct connections.
- **Design Patterns**: Hybrid approach using `user_metadata` for authentication basics, `profiles` for extended user data, and `customers` for commerce-specific features. Includes over 35 tables for products, orders, users, etc.

### Key Features
- **Authentication**: Supabase Auth with JWT token validation, role-based access (admin, staff, customer), and PostgreSQL-based session management.
- **Product Management**: Cataloging with categories, brands, collections; inventory tracking; Supabase Storage for images; flexible pricing.
- **Order Management**: Persistent cart; multi-step checkout; comprehensive order status tracking; Stripe integration readiness.
- **Customer Management**: Account creation; tiered membership levels; customer behavior analytics.
- **File Upload**: Supabase Storage for secure image uploads with local storage fallback.
- **Apple Wallet Integration**: Generation of `.pkpass` files for membership passes, leveraging `passkit-generator` and production certificates.
- **Payment Processing**: Stripe integration with secure webhooks, automatic payment timeout handling, and transactional database operations for data consistency.
- **Discount System**: Comprehensive discount management (amount-off products/orders, buy-X-get-Y, free shipping) with advanced validation, combination rules, usage tracking, and birthday coupon functionality with configurable validity periods.
- **Reward Points**: Automatic point awarding based on spending, redemption, and expiry management.
- **Modular Architecture**: Services and APIs are organized into distinct modules (e.g., Orders, Products, Customers, Payments), promoting maintainability and separation of concerns.
- **TypeScript Strict Typing**: Extensive use of TypeScript across frontend and backend for type safety, IntelliSense support, and compile-time error detection.
- **Comprehensive API Sorting**: All product endpoints (`/api/shop/products`, `/api/shop/sale-products`, `/api/shop/new-products`, `/api/brands/{id}/products`) support consistent sorting options including `new`, `price_low_to_high`, `price_high_to_low` for mobile app compatibility.
- **CRM-Eat365 Integration**: Dedicated API module at `/api/crm-eat365/` for Eat365 Point of Sale system integration, including member management, query functionality, coupon management with redemption/rollback, and point conversion system with transaction tracking for accurate rollbacks.
- **Birthday Coupon System**: Advanced birthday-based discount management with configurable validity periods (days before and after birthday) across all discount types, providing personalized customer engagement through targeted promotional campaigns.
- **Customer Discounts API**: Secure authenticated endpoint (`/api/customer-discounts`) that intelligently filters and returns customer-eligible discounts based on registration status, birthday coupons, date validity, and customer-specific eligibility rules. Uses JWT authentication from shop login tokens for enhanced security, supporting mobile app integration with comprehensive discount filtering and mobile-friendly response fields.

## External Dependencies
- **Database**: PostgreSQL (any compatible provider).
- **Authentication & Storage**: Supabase.
- **Payment Gateway**: Stripe (integrated for payment processing).
- **Mobile Wallet Integration**: Apple Wallet (via `passkit-generator` library).
- **Email Service**: Configurable for SendGrid or similar providers.
- **Development Tools**: Drizzle Kit, TypeScript, ESBuild, Tailwind CSS.
- **Containerization**: Docker (multi-stage builds, Alpine Linux base).