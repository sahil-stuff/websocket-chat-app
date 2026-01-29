# Monetization & Billing - Technical Architecture

## System Overview

The Monetization & Billing system provides the infrastructure to charge users through subscription management, payment processing, usage tracking, and invoicing.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Layer                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Pricing Page │  │ Billing      │  │ Payment      │       │
│  │              │  │ Dashboard    │  │ Methods      │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   API Gateway Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Subscription │  │ Payment API  │  │ Invoice API  │       │
│  │ API          │  │              │  │              │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Service Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Subscription │  │ Payment      │  │ Usage        │       │
│  │ Manager      │  │ Gateway      │  │ Tracker      │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Billing      │  │ Dunning      │  │ Revenue      │       │
│  │ Engine       │  │ Manager      │  │ Analytics    │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Data Layer                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ MongoDB      │  │ Stripe       │  │ Redis        │       │
│  │ (Subs,       │  │ (Payments)   │  │ (Cache)      │       │
│  │  Invoices)   │  │              │  │              │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Subscription Manager

**Responsibilities**:
- Subscription CRUD
- Plan changes
- Cancellations
- Trial management

**Key Methods**:
```javascript
class SubscriptionManager {
  async createSubscription(userId, planId, paymentMethodId)
  async upgradePlan(subscriptionId, newPlanId)
  async downgradePlan(subscriptionId, newPlanId)
  async cancelSubscription(subscriptionId, cancelAt)
  async reactivateSubscription(subscriptionId)
  async startTrial(userId, planId, trialDays)
}
```

### 2. Payment Gateway

**Responsibilities**:
- Payment processing
- Payment method management
- Refunds
- Stripe integration

**Key Methods**:
```javascript
class PaymentGateway {
  async processPayment(amount, paymentMethodId, metadata)
  async addPaymentMethod(userId, stripePaymentMethodId)
  async setDefaultPaymentMethod(userId, paymentMethodId)
  async refundPayment(paymentId, amount, reason)
  async handleWebhook(event)
}
```

### 3. Usage Tracker

**Responsibilities**:
- Track feature usage
- Enforce limits
- Calculate overages
- Reset quotas

**Key Methods**:
```javascript
class UsageTracker {
  async trackUsage(userId, feature, amount)
  async checkLimit(userId, feature)
  async getCurrentUsage(userId)
  async calculateOverage(userId, period)
  async resetQuota(userId)
}
```

### 4. Billing Engine

**Responsibilities**:
- Invoice generation
- Proration calculation
- Tax calculation
- Payment collection

**Key Methods**:
```javascript
class BillingEngine {
  async generateInvoice(subscriptionId, period)
  async calculateProration(subscription, newPlan, changeDate)
  async calculateTax(amount, country, state)
  async collectPayment(invoiceId)
  async sendInvoiceEmail(invoiceId)
}
```

### 5. Dunning Manager

**Responsibilities**:
- Failed payment handling
- Retry logic
- Customer notifications
- Account suspension

**Key Methods**:
```javascript
class DunningManager {
  async handleFailedPayment(subscriptionId, invoiceId)
  async retryPayment(invoiceId)
  async sendPaymentFailureEmail(userId, invoiceId)
  async suspendAccount(userId, reason)
  async reactivateAccount(userId)
}
```

## Data Flow

### Subscription Creation Flow

```
1. User selects plan
   ↓
2. Add payment method (Stripe)
   ↓
3. Create subscription in Stripe
   ↓
4. Create subscription in MongoDB
   ↓
5. Set usage limits
   ↓
6. Send confirmation email
   ↓
7. Activate features
```

### Billing Cycle Flow

```
1. Subscription period ends
   ↓
2. Calculate usage & overages
   ↓
3. Generate invoice
   ↓
4. Calculate tax
   ↓
5. Attempt payment (Stripe)
   ↓
6. If success:
   - Mark invoice paid
   - Send receipt
   - Renew subscription
   ↓
7. If failure:
   - Start dunning process
   - Schedule retry
   - Notify user
```

## Scalability Considerations

### 1. Webhook Processing

```javascript
// Queue webhook processing
async function handleStripeWebhook(event) {
  await webhookQueue.add('process', {
    eventId: event.id,
    type: event.type,
    data: event.data
  }, {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 2000
    }
  });
  
  return { received: true };
}
```

### 2. Usage Tracking

```javascript
// Batch usage updates
class UsageBatcher {
  constructor() {
    this.batch = new Map();
    this.flushInterval = 5000;
    this.startFlushTimer();
  }
  
  async track(userId, feature, amount) {
    const key = `${userId}:${feature}`;
    const current = this.batch.get(key) || 0;
    this.batch.set(key, current + amount);
  }
  
  async flush() {
    const updates = Array.from(this.batch.entries());
    this.batch.clear();
    
    await Promise.all(
      updates.map(([key, amount]) => {
        const [userId, feature] = key.split(':');
        return Usage.findOneAndUpdate(
          { user: userId, feature },
          { $inc: { amount } },
          { upsert: true }
        );
      })
    );
  }
}
```

## Security Considerations

### 1. Payment Method Security

```javascript
// Never store raw card details
async function addPaymentMethod(userId, stripePaymentMethodId) {
  // Attach to Stripe customer
  await stripe.paymentMethods.attach(stripePaymentMethodId, {
    customer: user.stripeCustomerId
  });
  
  // Store only reference
  await PaymentMethod.create({
    user: userId,
    stripePaymentMethodId,
    last4: paymentMethod.card.last4,
    brand: paymentMethod.card.brand
  });
}
```

### 2. Webhook Verification

```javascript
// Verify Stripe webhook signature
function verifyWebhook(payload, signature) {
  try {
    const event = stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
    return event;
  } catch (err) {
    throw new Error('Invalid webhook signature');
  }
}
```

## Performance Optimization

### 1. Subscription Caching

```javascript
// Cache active subscriptions
async function getSubscription(userId) {
  const cacheKey = `subscription:${userId}`;
  
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }
  
  const subscription = await Subscription.findOne({
    user: userId,
    status: 'active'
  }).lean();
  
  if (subscription) {
    await redis.setex(cacheKey, 3600, JSON.stringify(subscription));
  }
  
  return subscription;
}
```

### 2. Usage Limit Checks

```javascript
// Fast limit checking with Redis
async function checkLimit(userId, feature) {
  const key = `usage:${userId}:${feature}`;
  const current = await redis.get(key) || 0;
  
  const subscription = await getSubscription(userId);
  const limit = subscription.usageLimits[feature];
  
  if (current >= limit) {
    throw new LimitExceededError(feature, limit);
  }
  
  return true;
}
```

## Monitoring & Observability

### Key Metrics

```javascript
// Business metrics
metrics.gauge('revenue.mrr', monthlyRecurringRevenue);
metrics.gauge('revenue.arr', annualRecurringRevenue);
metrics.counter('subscriptions.created', 1, { plan });
metrics.counter('subscriptions.canceled', 1, { reason });
metrics.counter('payments.failed', 1);
metrics.histogram('invoice.amount', amount);
```

### Logging

```javascript
logger.info('Subscription created', {
  userId,
  subscriptionId,
  plan,
  amount
});

logger.warn('Payment failed', {
  userId,
  invoiceId,
  amount,
  reason: error.message
});
```

## Deployment Considerations

### Environment Variables

```bash
# Stripe
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Plans
PLAN_FREE_PRICE=0
PLAN_PRO_PRICE=2900
PLAN_BUSINESS_PRICE=9900

# Trials
TRIAL_PERIOD_DAYS=14

# Dunning
PAYMENT_RETRY_ATTEMPTS=3
PAYMENT_RETRY_DELAY=3
ACCOUNT_SUSPENSION_DAYS=14
```

---

**Next Steps**: Review [Data Models](./data-models.md) for detailed schema definitions
