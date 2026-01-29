# Monetization & Billing - API Specification

## Base URL

```
Production: https://websocket-chat-app-x7xr.onrender.com/api
Development: http://localhost:5000/api
```

## Authentication

All endpoints require JWT authentication via Bearer token.

## Subscription Endpoints

### Get Current Subscription

```http
GET /api/billing/subscription
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "plan": "pro",
    "billingCycle": "monthly",
    "amount": 2900,
    "currency": "USD",
    "status": "active",
    "currentPeriodStart": "2025-01-01T00:00:00.000Z",
    "currentPeriodEnd": "2025-02-01T00:00:00.000Z",
    "usageLimits": {
      "messages": 100000,
      "storage": 107374182400,
      "apiCalls": 10000
    },
    "currentUsage": {
      "messages": 45000,
      "storage": 52428800,
      "apiCalls": 5000
    }
  }
}
```

### Create Subscription

```http
POST /api/billing/subscription
```

**Request Body:**
```json
{
  "plan": "pro",
  "billingCycle": "monthly",
  "paymentMethodId": "65a1b2c3d4e5f6g7h8i9j0k2"
}
```

**Response:** `201 Created`

### Upgrade Plan

```http
POST /api/billing/subscription/upgrade
```

**Request Body:**
```json
{
  "plan": "business",
  "billingCycle": "annual"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Plan upgraded successfully",
  "data": {
    "subscription": {...},
    "proration": {
      "credit": 1450,
      "newAmount": 9900,
      "effectiveAmount": 8450
    }
  }
}
```

### Downgrade Plan

```http
POST /api/billing/subscription/downgrade
```

**Request Body:**
```json
{
  "plan": "pro"
}
```

**Response:** `200 OK`

### Cancel Subscription

```http
POST /api/billing/subscription/cancel
```

**Request Body:**
```json
{
  "reason": "Too expensive",
  "cancelAt": "period_end"
}
```

**Response:** `200 OK`

### Reactivate Subscription

```http
POST /api/billing/subscription/reactivate
```

**Response:** `200 OK`

---

## Payment Method Endpoints

### List Payment Methods

```http
GET /api/billing/payment-methods
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "type": "card",
      "brand": "visa",
      "last4": "4242",
      "expiryMonth": 12,
      "expiryYear": 2025,
      "isDefault": true,
      "createdAt": "2025-01-29T10:00:00.000Z"
    }
  ]
}
```

### Add Payment Method

```http
POST /api/billing/payment-methods
```

**Request Body:**
```json
{
  "stripePaymentMethodId": "pm_1234567890abcdef",
  "setAsDefault": true
}
```

**Response:** `201 Created`

### Update Payment Method

```http
PATCH /api/billing/payment-methods/:id
```

**Request Body:**
```json
{
  "billingAddress": {
    "line1": "123 Main St",
    "city": "San Francisco",
    "state": "CA",
    "postalCode": "94102",
    "country": "US"
  }
}
```

**Response:** `200 OK`

### Delete Payment Method

```http
DELETE /api/billing/payment-methods/:id
```

**Response:** `200 OK`

### Set Default Payment Method

```http
POST /api/billing/payment-methods/:id/default
```

**Response:** `200 OK`

---

## Invoice Endpoints

### List Invoices

```http
GET /api/billing/invoices
```

**Query Parameters:**
- `status` - Filter by status
- `page`, `limit` - Pagination

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "invoices": [
      {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
        "invoiceNumber": "INV-2025-001",
        "status": "paid",
        "total": 2900,
        "currency": "USD",
        "issueDate": "2025-01-01T00:00:00.000Z",
        "paidAt": "2025-01-01T10:00:00.000Z",
        "pdfUrl": "https://example.com/invoices/INV-2025-001.pdf"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 12,
      "pages": 1
    }
  }
}
```

### Get Invoice

```http
GET /api/billing/invoices/:id
```

**Response:** `200 OK`

### Download Invoice PDF

```http
GET /api/billing/invoices/:id/pdf
```

**Response:** `200 OK` (PDF file)

### Pay Invoice

```http
POST /api/billing/invoices/:id/pay
```

**Request Body:**
```json
{
  "paymentMethodId": "65a1b2c3d4e5f6g7h8i9j0k2"
}
```

**Response:** `200 OK`

---

## Usage Endpoints

### Get Current Usage

```http
GET /api/billing/usage
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "period": {
      "start": "2025-01-01T00:00:00.000Z",
      "end": "2025-02-01T00:00:00.000Z"
    },
    "usage": {
      "messages": {
        "used": 45000,
        "limit": 100000,
        "percentage": 45.0
      },
      "storage": {
        "used": 52428800,
        "limit": 107374182400,
        "percentage": 0.05
      },
      "apiCalls": {
        "used": 5000,
        "limit": 10000,
        "percentage": 50.0
      }
    },
    "overage": {
      "messages": 0,
      "storage": 0,
      "apiCalls": 0
    }
  }
}
```

### Get Usage History

```http
GET /api/billing/usage/history
```

**Query Parameters:**
- `timeRange` - `7d`, `30d`, `90d`, `all`

**Response:** `200 OK`

---

## Plan Endpoints

### List Available Plans

```http
GET /api/billing/plans
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "id": "free",
      "name": "Free",
      "price": {
        "monthly": 0,
        "annual": 0
      },
      "features": [
        "1 GB storage",
        "10 MB file size",
        "Basic support"
      ],
      "limits": {
        "messages": 10000,
        "storage": 1073741824,
        "apiCalls": 1000
      }
    },
    {
      "id": "pro",
      "name": "Pro",
      "price": {
        "monthly": 2900,
        "annual": 29000
      },
      "features": [
        "100 GB storage",
        "100 MB file size",
        "Email support",
        "Advanced analytics"
      ],
      "limits": {
        "messages": 100000,
        "storage": 107374182400,
        "apiCalls": 10000
      }
    }
  ]
}
```

### Get Plan Details

```http
GET /api/billing/plans/:planId
```

**Response:** `200 OK`

---

## Webhook Endpoints (Stripe)

### Stripe Webhook Handler

```http
POST /api/webhooks/stripe
```

**Headers:**
```
Stripe-Signature: t=1234567890,v1=abc123...
```

**Handled Events:**
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_succeeded`
- `invoice.payment_failed`
- `payment_method.attached`
- `payment_method.detached`

**Response:** `200 OK`

---

## Promo Code Endpoints

### Apply Promo Code

```http
POST /api/billing/promo-codes/apply
```

**Request Body:**
```json
{
  "code": "SAVE20"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "code": "SAVE20",
    "discount": {
      "type": "percentage",
      "value": 20
    },
    "validUntil": "2025-12-31T23:59:59.000Z"
  }
}
```

---

## Revenue Analytics Endpoints (Admin Only)

### Get Revenue Metrics

```http
GET /api/billing/analytics/revenue
```

**Query Parameters:**
- `timeRange` - `7d`, `30d`, `90d`, `all`

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "mrr": 145000,
    "arr": 1740000,
    "arpu": 29,
    "churnRate": 2.5,
    "ltv": 1160,
    "newSubscriptions": 50,
    "canceledSubscriptions": 5,
    "revenueByPlan": {
      "pro": 87000,
      "business": 58000
    }
  }
}
```

### Get Subscription Analytics

```http
GET /api/billing/analytics/subscriptions
```

**Response:** `200 OK`

---

## Rate Limits

All billing endpoints have standard rate limits:
- 100 requests per minute per user
- 1000 requests per hour per user

## Error Responses

```json
{
  "success": false,
  "error": {
    "code": "PAYMENT_FAILED",
    "message": "Payment could not be processed",
    "details": {
      "reason": "insufficient_funds",
      "declineCode": "insufficient_funds"
    }
  }
}
```

### Error Codes

- `SUBSCRIPTION_NOT_FOUND` - No active subscription
- `PAYMENT_METHOD_REQUIRED` - Payment method needed
- `PAYMENT_FAILED` - Payment processing failed
- `PLAN_NOT_FOUND` - Invalid plan ID
- `USAGE_LIMIT_EXCEEDED` - Feature limit reached
- `PROMO_CODE_INVALID` - Invalid or expired promo code
- `DOWNGRADE_NOT_ALLOWED` - Cannot downgrade with current usage

---

**Next Steps**: Review [Stripe Integration Guide](./stripe-integration.md) for implementation details
