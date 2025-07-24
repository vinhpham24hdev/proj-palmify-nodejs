# Continue Selling When Out of Stock Feature

## Overview

The "Continue selling when out of stock" feature allows products to continue accepting orders even when available inventory reaches zero or goes negative. This is essential for businesses that:

- Can quickly restock items
- Accept backorders for popular products  
- Use drop-shipping or just-in-time inventory models
- Want to maintain sales momentum for high-demand items

## Technical Implementation

### Database Schema

The feature is controlled by the `continue_selling` boolean field in the products table:

```sql
continue_selling: boolean("continue_selling").notNull().default(false)
```

### Backend Logic

#### Inventory Service Enhancements

**File**: `server/services/inventoryService.ts`

1. **Standard Inventory Reservation** (`processInventoryChange`):
   - Checks `continueSelling` flag before throwing insufficient inventory errors
   - Allows negative available stock when `continueSelling = true`
   - Logs appropriate warning messages for overselling scenarios

2. **Integration Payment Processing** (`decreaseAvailableIncreaseReserved`):
   - Validates `continueSelling` setting before processing orders
   - Prevents order rejection when stock is low but overselling is allowed
   - Provides detailed logging for business intelligence

#### Business Logic Flow

```
Order Placement → Check Available Stock → continueSelling Setting
                                       ↓
                               false: Reject if insufficient
                                       ↓
                               true: Allow negative stock
                                       ↓
                               Process Order → Log Overselling
```

### Frontend Implementation

#### Product Management

**File**: `client/src/pages/products/index.tsx`

- Checkbox control in product edit form
- Only enabled when "Track quantity" is enabled
- Clear labeling: "Continue selling when out of stock"

#### Inventory Management

**File**: `client/src/pages/products/inventory.tsx`

Visual indicators in inventory table:

1. **Product Level Badges**:
   - Blue "Continue Selling" badge for products with overselling enabled
   - Shows alongside "Inactive" badges when applicable

2. **Stock Level Indicators**:
   - Red text for negative available quantities
   - Orange "Overselling" badge when stock is negative but continue selling is enabled
   - Red "Out of Stock" badge when stock is zero/negative and continue selling is disabled

## Business Scenarios

### Scenario 1: Standard Inventory Control
```
Product: Premium Face Cream
Available Stock: 5 units
Continue Selling: FALSE
Customer Orders: 7 units
Result: Order REJECTED - "Insufficient inventory"
```

### Scenario 2: Overselling Enabled
```
Product: Popular Serum
Available Stock: 2 units  
Continue Selling: TRUE
Customer Orders: 5 units
Result: Order ACCEPTED
New Available Stock: -3 units (backorder)
```

### Scenario 3: Integration Payment Flow
```
Customer initiates Stripe payment for 10 units
Available Stock: 3 units
Continue Selling: TRUE

Flow:
1. Order created successfully
2. Available: 3 → -7 (reserved: 0 → 10)
3. Payment processes normally
4. Upon success: Reserved → Sold (available stays -7)
```

## Admin Interface Features

### Inventory Dashboard

**Visual Indicators**:
- **Blue Badge**: "Continue Selling" - Shows products with overselling enabled
- **Orange Badge**: "Overselling" - Products currently in negative stock
- **Red Badge**: "Out of Stock" - Products at zero with no overselling
- **Red Text**: Negative quantities displayed prominently

### Inventory Tracking

**Audit Trail**:
- All overselling events logged in `inventory_changes` table
- Reason field indicates "overselling allowed" vs standard operations
- Complete before/after stock levels recorded
- Order ID linking for full traceability

## Implementation Benefits

### Business Benefits
1. **Revenue Protection**: Never lose sales due to temporary stock shortages
2. **Customer Satisfaction**: Customers can order popular items even when temporarily out of stock
3. **Operational Flexibility**: Supports various business models (dropship, JIT, etc.)
4. **Competitive Advantage**: Keep selling while competitors show "out of stock"

### Technical Benefits
1. **Controlled Overselling**: Feature is opt-in per product with clear admin controls
2. **Full Audit Trail**: Complete logging of all overselling events
3. **Visual Feedback**: Clear indicators for admin staff to monitor overselling
4. **Integration Compatible**: Works seamlessly with Stripe and other payment processors

## Configuration

### Enabling for a Product

1. Navigate to Products → [Product Name] → Edit
2. Enable "Track quantity" 
3. Check "Continue selling when out of stock"
4. Save changes

### Monitoring Overselling

1. Navigate to Products → Inventory
2. Look for products with:
   - Blue "Continue Selling" badges
   - Orange "Overselling" badges 
   - Red negative stock numbers

### Restocking Process

When restocking oversold products:

1. Navigate to Products → Inventory
2. Find products with negative available stock
3. Use bulk actions or individual adjustments to add stock
4. System will automatically move from negative to positive available inventory

## API Integration

### Mobile App Support

The continue selling logic works transparently with mobile apps:

- Order creation APIs respect the `continueSelling` setting
- Mobile apps receive standard success/failure responses
- No special handling required in mobile client code

### Webhook Processing

Stripe webhooks handle overselling scenarios:

- Payment success processes normally regardless of negative stock
- Payment failure restores inventory (may result in less negative stock)
- All webhook events logged with appropriate overselling context

## Best Practices

### When to Enable
- **High-turnover products**: Items that restock frequently
- **Digital products**: No physical inventory constraints
- **Pre-order campaigns**: Accept orders before stock arrives
- **Drop-shipped items**: Supplier handles fulfillment

### When to Disable  
- **Limited edition items**: Finite quantities
- **Custom products**: Made-to-order with long lead times
- **Perishable goods**: Cannot be backordered
- **High-value items**: Require careful inventory control

### Monitoring Guidelines
- Review overselling products daily
- Set up alerts for products with severely negative stock
- Coordinate with purchasing team for restocking priorities
- Communicate backorder status to customers proactively

## Error Handling

The system provides comprehensive error messages:

- **Overselling Disabled**: "Insufficient inventory for product X. Available: Y, Required: Z. Continue selling is disabled."
- **Overselling Allowed**: Warning logs only, order processes successfully
- **Configuration Issues**: Clear admin interface validation

This feature provides enterprise-grade inventory flexibility while maintaining data integrity and providing complete audit trails for business intelligence and customer service teams.