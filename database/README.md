# PostgreSQL Payment Timeout System

## Overview

This is a pure PostgreSQL implementation of the payment timeout system that provides enterprise-grade reliability without any external dependencies. The system automatically handles abandoned payments by restoring inventory and marking orders as failed after 15 minutes.

## ✅ What's Working

- **Direct PostgreSQL connection** using `pg` library with connection pooling
- **Automatic timeout cleanup** every 5 minutes via pg_cron scheduled jobs  
- **Comprehensive logging** with detailed inventory restoration notices
- **Statistics tracking** for monitoring and analytics
- **Universal compatibility** with any PostgreSQL 12+ database
- **Admin API endpoints** for manual control and monitoring

## 🚀 Installation

### 1. Install Database Functions
```bash
# Run the setup script
psql $DATABASE_URL < database/postgresql_setup.sql
```

### 2. Set Environment Variable
```bash
# Point to your PostgreSQL database (required)
DATABASE_URL=postgresql://username:password@host:port/database
```

### 3. Restart Application
The timeout service initializes automatically on startup and connects to PostgreSQL.

## 📊 Current Status

```
🚀 Initializing PostgreSQL payment timeout service...
PostgreSQL timeout service connected successfully
✅ Payment timeout functions found in database
🕐 Automatic cleanup scheduled every 5 minutes via pg_cron
📊 Timeout system ready - 0 orders currently pending
✅ PostgreSQL payment timeout service ready
```

## 🔧 Database Functions

| Function | Purpose |
|----------|---------|
| `handle_payment_timeout_cleanup()` | Processes timeouts, restores inventory, marks orders as failed |
| `get_pending_payment_timeouts()` | Returns orders within 15-minute timeout window |
| `get_timeout_statistics()` | Provides analytics: counts, values, averages |

## 🌐 API Endpoints

All require admin authentication:

- **GET** `/api/admin/payment-timeouts` - Monitor pending payments
- **POST** `/api/admin/payment-timeouts/cleanup` - Force cleanup  
- **GET** `/api/admin/payment-timeouts/stats` - Get statistics

## 🎯 Key Benefits

- **No Supabase Required** - Pure PostgreSQL implementation
- **Enterprise Reliability** - Database-level scheduling survives restarts
- **Connection Pooling** - Efficient resource management with pg Pool
- **Automatic Initialization** - Detects and sets up required functions
- **Comprehensive Error Handling** - Graceful fallbacks and detailed logging
- **Universal Compatibility** - Works with any PostgreSQL 12+ instance

## 🔍 Testing

### Manual Database Testing
```sql
-- Force cleanup
SELECT handle_payment_timeout_cleanup();

-- Check pending orders  
SELECT * FROM get_pending_payment_timeouts();

-- View statistics
SELECT * FROM get_timeout_statistics();
```

### API Testing (requires auth)
```bash
# Check status
curl -X GET "http://localhost:5000/api/admin/payment-timeouts"

# Force cleanup
curl -X POST "http://localhost:5000/api/admin/payment-timeouts/cleanup"
```

## 📁 File Structure

```
database/
├── README.md                    # This file
├── postgresql_setup.sql         # Main installation script
└── setup_instructions.md        # Detailed setup guide

server/
├── lib/database.ts              # Database initialization
├── services/postgresTimeoutService.ts  # Core service class
└── api/stripe.ts                # API endpoints
```

## 🛠️ Architecture

```
Application Startup
       ↓
initializeTimeoutService() 
       ↓
PostgresTimeoutService.initialize()
       ↓
- Connect to PostgreSQL
- Check functions exist
- Setup pg_cron scheduling  
- Test statistics
       ↓
Service Ready ✅
```

This implementation provides the same reliability as the previous Supabase version but with direct PostgreSQL control and no external dependencies.