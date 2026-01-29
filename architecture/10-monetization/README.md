# Monetization & Billing

## 🎯 Business Model Overview

**Revenue Potential**: Foundation for ALL revenue  
**Implementation Time**: 2-3 months  
**Market Fit**: Critical - Required to charge for features  
**Priority**: High (required for revenue)

### What Is Monetization?

The infrastructure to charge users for your app - subscription management, payment processing, usage tracking, billing, and invoicing. This is the foundation that enables all other revenue-generating features.

### Key Components

1. **Subscription Management** - Plans, upgrades, downgrades
2. **Payment Processing** - Credit cards, invoices, wire transfers
3. **Usage Tracking** - Monitor feature usage, enforce limits
4. **Billing Dashboard** - Invoices, payment history, receipts
5. **Dunning Management** - Handle failed payments
6. **Revenue Analytics** - MRR, churn, LTV
7. **Tax Calculation** - VAT, sales tax
8. **Proration** - Fair billing for mid-cycle changes

### Why It's Critical

Without monetization infrastructure, you can't:
- Charge for premium features
- Enforce tier limits
- Generate revenue
- Scale the business
- Attract investors

## 💰 Revenue Model

### Subscription Tiers

**Free Tier** ($0/month)
- Basic features
- Limited usage
- Community support

**Pro Tier** ($29/month or $290/year)
- Advanced features
- Higher limits
- Email support
- 17% discount on annual

**Business Tier** ($99/month or $990/year)
- All features
- Highest limits
- Priority support
- 17% discount on annual

**Enterprise** (Custom pricing)
- Custom features
- Unlimited usage
- Dedicated support
- Custom contracts

### Payment Methods

1. **Credit/Debit Cards** - Stripe (primary)
2. **PayPal** - Alternative payment
3. **Bank Transfer** - Enterprise customers
4. **Invoicing** - Net 30 terms for large customers
5. **Crypto** - Optional (Coinbase Commerce)

### Pricing Strategy

**Monthly vs Annual**:
- Monthly: Full price, cancel anytime
- Annual: 17% discount, paid upfront

**Add-ons** (à la carte):
- Extra storage: $10/100GB/month
- Extra users: $5/user/month
- API calls: $0.01/1000 calls
- Premium support: $50/month

## 🏗️ Technical Architecture

### Core Components

```
/monetization
├── Subscription Service
├── Payment Gateway (Stripe)
├── Usage Tracker
├── Billing Engine
├── Invoice Generator
├── Dunning Manager
└── Revenue Analytics
```

### Key Features

#### 1. Subscription Management

**Subscription Model**:
```javascript
Subscription {
  _id: ObjectId
  user: ObjectId (ref: User)
  tenant: ObjectId (ref: Tenant)
  
  // Plan
  plan: String (free, pro, business, enterprise)
  billingCycle: String (monthly, annual)
  
  // Pricing
  amount: Number
  currency: String (default: USD)
  
  // Status
  status: String (active, past_due, canceled, trialing)
  trialEndsAt: Date
  currentPeriodStart: Date
  currentPeriodEnd: Date
  cancelAt: Date
  canceledAt: Date
  
  // Payment
  paymentMethod: ObjectId (ref: PaymentMethod)
  stripeSubscriptionId: String
  
  // Usage
  usageLimits: Object
  currentUsage: Object
  
  timestamps: true
}

PaymentMethod {
  _id: ObjectId
  user: ObjectId
  
  type: String (card, paypal, bank_transfer)
  
  // Card details (tokenized)
  stripePaymentMethodId: String
  last4: String
  brand: String (visa, mastercard, amex)
  expiryMonth: Number
  expiryYear: Number
  
  // Billing address
  billingAddress: {
    line1: String,
    line2: String,
    city: String,
    state: String,
    postalCode: String,
    country: String
  }
  
  isDefault: Boolean
  
  timestamps: true
}
```

#### 2. Usage Tracking

**What to Track**:
- Messages sent
- Storage used
- API calls made
- Users added
- Channels created
- Voice minutes used

**Usage Model**:
```javascript
Usage {
  _id: ObjectId
  subscription: ObjectId
  
  period: {
    start: Date,
    end: Date
  }
  
  metrics: {
    messages: Number,
    storage: Number, // bytes
    apiCalls: Number,
    users: Number,
    channels: Number,
    voiceMinutes: Number
  }
  
  // Limits
  limits: Object,
  
  // Overage
  overage: Object,
  overageCharges: Number,
  
  timestamp: Date
}
```

**Enforcement**:
```javascript
async function checkLimit(userId, feature) {
  const subscription = await getSubscription(userId);
  const usage = await getCurrentUsage(userId);
  
  const limit = subscription.usageLimits[feature];
  const current = usage.metrics[feature];
  
  if (current >= limit) {
    throw new Error(`${feature} limit reached. Upgrade to continue.`);
  }
  
  return true;
}
```

#### 3. Billing & Invoicing

**Invoice Model**:
```javascript
Invoice {
  _id: ObjectId
  subscription: ObjectId
  user: ObjectId
  
  // Invoice details
  invoiceNumber: String (unique)
  status: String (draft, open, paid, void, uncollectible)
  
  // Amounts
  subtotal: Number
  tax: Number
  total: Number
  amountPaid: Number
  amountDue: Number
  
  // Line items
  items: [{
    description: String,
    quantity: Number,
    unitPrice: Number,
    amount: Number
  }],
  
  // Dates
  issueDate: Date,
  dueDate: Date,
  paidAt: Date,
  
  // Payment
  stripeInvoiceId: String,
  paymentMethod: ObjectId,
  
  // PDF
  pdfUrl: String,
  
  timestamps: true
}
```

**Invoice Generation**:
```javascript
async function generateInvoice(subscription) {
  const usage = await getUsage(subscription);
  const plan = await getPlan(subscription.plan);
  
  const items = [
    {
      description: `${plan.name} - ${subscription.billingCycle}`,
      quantity: 1,
      unitPrice: plan.price,
      amount: plan.price
    }
  ];
  
  // Add overage charges
  if (usage.overage.storage > 0) {
    items.push({
      description: 'Extra storage',
      quantity: usage.overage.storage,
      unitPrice: 0.10,
      amount: usage.overage.storage * 0.10
    });
  }
  
  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const tax = calculateTax(subtotal, subscription.user.country);
  const total = subtotal + tax;
  
  return await Invoice.create({
    subscription: subscription._id,
    user: subscription.user,
    items,
    subtotal,
    tax,
    total,
    issueDate: new Date(),
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  });
}
```

#### 4. Dunning Management

**Failed Payment Handling**:
1. **Day 0** - Payment fails, retry immediately
2. **Day 3** - Retry payment, send email
3. **Day 7** - Retry payment, send warning
4. **Day 14** - Final retry, account suspended
5. **Day 30** - Cancel subscription

**Dunning Model**:
```javascript
DunningAttempt {
  _id: ObjectId
  subscription: ObjectId
  invoice: ObjectId
  
  attemptNumber: Number,
  status: String (pending, success, failed),
  
  failureReason: String,
  nextAttemptAt: Date,
  
  // Notifications
  emailSent: Boolean,
  emailSentAt: Date,
  
  timestamp: Date
}
```

#### 5. Revenue Analytics

**Key Metrics**:
- **MRR** (Monthly Recurring Revenue)
- **ARR** (Annual Recurring Revenue)
- **ARPU** (Average Revenue Per User)
- **LTV** (Lifetime Value)
- **CAC** (Customer Acquisition Cost)
- **Churn Rate**
- **Expansion Revenue**

**Calculation Examples**:
```javascript
// MRR
const mrr = await Subscription.aggregate([
  { $match: { status: 'active' } },
  { $group: {
    _id: null,
    total: { $sum: {
      $cond: [
        { $eq: ['$billingCycle', 'monthly'] },
        '$amount',
        { $divide: ['$amount', 12] }
      ]
    }}
  }}
]);

// Churn Rate
const churnRate = canceledThisMonth / activeStartOfMonth * 100;

// LTV
const ltv = arpu / churnRate;
```

### API Endpoints

```
// Subscriptions
GET    /api/billing/subscription        - Get current subscription
POST   /api/billing/subscription/upgrade - Upgrade plan
POST   /api/billing/subscription/downgrade - Downgrade plan
POST   /api/billing/subscription/cancel  - Cancel subscription
POST   /api/billing/subscription/reactivate - Reactivate

// Payment Methods
GET    /api/billing/payment-methods     - List payment methods
POST   /api/billing/payment-methods     - Add payment method
PATCH  /api/billing/payment-methods/:id - Update payment method
DELETE /api/billing/payment-methods/:id - Remove payment method
POST   /api/billing/payment-methods/:id/default - Set as default

// Invoices
GET    /api/billing/invoices            - List invoices
GET    /api/billing/invoices/:id        - Get invoice
GET    /api/billing/invoices/:id/pdf    - Download PDF
POST   /api/billing/invoices/:id/pay    - Pay invoice

// Usage
GET    /api/billing/usage               - Current usage
GET    /api/billing/usage/history       - Usage history

// Plans
GET    /api/billing/plans               - List available plans

// Webhooks (from Stripe)
POST   /api/webhooks/stripe             - Stripe webhook handler
```

## 📋 Implementation Roadmap

### Phase 1: Stripe Integration (Week 1-3)
- [ ] Set up Stripe account
- [ ] Integrate Stripe SDK
- [ ] Implement payment methods
- [ ] Add subscription creation
- [ ] Test payment flow

### Phase 2: Subscription Management (Week 4-6)
- [ ] Create subscription model
- [ ] Implement plan changes
- [ ] Add cancellation flow
- [ ] Handle proration
- [ ] Build billing UI

### Phase 3: Usage Tracking (Week 7-8)
- [ ] Implement usage tracking
- [ ] Add limit enforcement
- [ ] Create usage dashboard
- [ ] Add overage billing
- [ ] Test limits

### Phase 4: Invoicing (Week 9-10)
- [ ] Generate invoices
- [ ] Create PDF templates
- [ ] Add tax calculation
- [ ] Implement email delivery
- [ ] Build invoice history

### Phase 5: Dunning & Analytics (Week 11-12)
- [ ] Implement dunning logic
- [ ] Add retry mechanism
- [ ] Create revenue analytics
- [ ] Build admin dashboard
- [ ] Test end-to-end

## 🎓 Best Practices

### Pricing

1. **Keep It Simple** - 3-4 tiers maximum
2. **Show Value** - Highlight what's included
3. **Annual Discount** - 15-20% off
4. **Free Trial** - 14-30 days
5. **Transparent Pricing** - No hidden fees

### Payment Processing

1. **PCI Compliance** - Never store card details
2. **Use Stripe** - Industry standard, reliable
3. **Handle Failures** - Graceful error messages
4. **Retry Logic** - Auto-retry failed payments
5. **Receipts** - Email after every payment

### User Experience

1. **Easy Upgrades** - One-click upgrade
2. **No Surprises** - Show charges before billing
3. **Flexible Cancellation** - Cancel anytime
4. **Prorated Refunds** - Fair refund policy
5. **Clear Communication** - Email notifications

## 🔗 Related Documentation

- [Stripe Integration Guide](./stripe-integration.md)
- [Tax Compliance](./tax-compliance.md)
- [Pricing Strategy](./pricing-strategy.md)
- [Revenue Analytics](./revenue-analytics.md)

---

**Status**: Critical - Required for Revenue  
**Dependencies**: None (foundational)  
**Key Partner**: Stripe
