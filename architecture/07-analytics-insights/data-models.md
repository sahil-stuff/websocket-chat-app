# Analytics & Insights - Data Models

## Overview

This document defines the data models for Analytics & Insights, including event tracking, dashboards, reports, and A/B testing.

## AnalyticsEvent Model (ClickHouse)

```sql
CREATE TABLE events (
    id UUID DEFAULT generateUUIDv4(),
    tenant_id String,
    user_id String,
    session_id String,
    
    -- Event details
    event String,
    category String,
    properties String, -- JSON
    
    -- Context
    device_type String,
    platform String,
    app_version String,
    browser String,
    os String,
    
    -- Location
    country String,
    city String,
    timezone String,
    ip String,
    
    -- Timing
    timestamp DateTime,
    date Date DEFAULT toDate(timestamp),
    hour UInt8 DEFAULT toHour(timestamp),
    
    INDEX idx_user_id user_id TYPE bloom_filter GRANULARITY 1,
    INDEX idx_event event TYPE bloom_filter GRANULARITY 1
) ENGINE = MergeTree()
PARTITION BY toYYYYMM(date)
ORDER BY (tenant_id, date, user_id, timestamp);
```

## Dashboard Model (MongoDB)

```javascript
const mongoose = require('mongoose');

const dashboardSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    name: {
        type: String,
        required: [true, 'Dashboard name is required'],
        trim: true,
        maxlength: [100, 'Name too long']
    },
    
    description: {
        type: String,
        maxlength: [500, 'Description too long'],
        default: ''
    },
    
    // Widgets
    widgets: [{
        type: {
            type: String,
            enum: ['chart', 'table', 'metric', 'map', 'funnel'],
            required: true
        },
        title: String,
        metric: String,
        visualization: {
            type: String,
            enum: ['line', 'bar', 'pie', 'area', 'number']
        },
        filters: mongoose.Schema.Types.Mixed,
        timeRange: {
            type: String,
            enum: ['1h', '24h', '7d', '30d', '90d', 'custom']
        },
        position: {
            x: Number,
            y: Number,
            w: Number,
            h: Number
        },
        config: mongoose.Schema.Types.Mixed
    }],
    
    // Sharing
    isPublic: {
        type: Boolean,
        default: false
    },
    
    sharedWith: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        permission: {
            type: String,
            enum: ['view', 'edit'],
            default: 'view'
        }
    }],
    
    // Settings
    refreshInterval: {
        type: Number,
        default: 60000, // 1 minute
        min: 10000
    },
    
    isActive: {
        type: Boolean,
        default: true,
        index: true
    }
}, {
    timestamps: true
});

dashboardSchema.index({ user: 1, isActive: 1 });
dashboardSchema.index({ tenant: 1, isActive: 1 });

const Dashboard = mongoose.model('Dashboard', dashboardSchema);

module.exports = Dashboard;
```

## Report Model

```javascript
const reportSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    name: {
        type: String,
        required: true,
        trim: true
    },
    
    type: {
        type: String,
        enum: ['daily', 'weekly', 'monthly', 'custom'],
        default: 'weekly'
    },
    
    // Content
    metrics: [{
        type: String,
        required: true
    }],
    
    filters: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    
    dateRange: {
        start: Date,
        end: Date
    },
    
    // Delivery
    recipients: [{
        type: String,
        match: [/^\S+@\S+\.\S+$/, 'Invalid email']
    }],
    
    schedule: {
        type: String, // cron expression
        default: null
    },
    
    format: {
        type: String,
        enum: ['pdf', 'excel', 'csv'],
        default: 'pdf'
    },
    
    // Status
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    lastRunAt: {
        type: Date,
        default: null
    },
    
    nextRunAt: {
        type: Date,
        default: null,
        index: true
    },
    
    runCount: {
        type: Number,
        default: 0,
        min: 0
    }
}, {
    timestamps: true
});

reportSchema.index({ tenant: 1, isActive: 1 });
reportSchema.index({ nextRunAt: 1, isActive: 1 });

const Report = mongoose.model('Report', reportSchema);

module.exports = Report;
```

## ABTest Model

```javascript
const abTestSchema = new mongoose.Schema({
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    name: {
        type: String,
        required: true,
        trim: true
    },
    
    description: {
        type: String,
        maxlength: [1000, 'Description too long']
    },
    
    feature: {
        type: String,
        required: true
    },
    
    // Variants
    variants: [{
        name: {
            type: String,
            required: true
        },
        weight: {
            type: Number,
            required: true,
            min: 0,
            max: 100
        },
        config: mongoose.Schema.Types.Mixed
    }],
    
    // Targeting
    targetUsers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    targetPercentage: {
        type: Number,
        default: 100,
        min: 0,
        max: 100
    },
    
    targetFilters: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    
    // Metrics
    successMetric: {
        type: String,
        required: true
    },
    
    secondaryMetrics: [{
        type: String
    }],
    
    // Status
    status: {
        type: String,
        enum: ['draft', 'running', 'paused', 'completed'],
        default: 'draft',
        index: true
    },
    
    startedAt: {
        type: Date,
        default: null
    },
    
    endedAt: {
        type: Date,
        default: null
    },
    
    // Results
    results: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    
    winner: {
        type: String,
        default: null
    },
    
    confidence: {
        type: Number,
        min: 0,
        max: 100,
        default: null
    }
}, {
    timestamps: true
});

abTestSchema.index({ tenant: 1, status: 1 });
abTestSchema.index({ feature: 1, status: 1 });

const ABTest = mongoose.model('ABTest', abTestSchema);

module.exports = ABTest;
```

## Metric Model

```javascript
const metricSchema = new mongoose.Schema({
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    name: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    
    displayName: {
        type: String,
        required: true
    },
    
    description: {
        type: String,
        maxlength: [500, 'Description too long']
    },
    
    category: {
        type: String,
        enum: ['engagement', 'retention', 'revenue', 'performance', 'custom'],
        default: 'custom'
    },
    
    // Calculation
    query: {
        type: String,
        required: true
    },
    
    aggregation: {
        type: String,
        enum: ['sum', 'count', 'avg', 'min', 'max', 'unique'],
        default: 'count'
    },
    
    // Display
    format: {
        type: String,
        enum: ['number', 'percentage', 'currency', 'duration'],
        default: 'number'
    },
    
    unit: {
        type: String,
        default: null
    },
    
    // Caching
    cacheTTL: {
        type: Number,
        default: 300, // 5 minutes
        min: 0
    },
    
    isActive: {
        type: Boolean,
        default: true,
        index: true
    }
}, {
    timestamps: true
});

metricSchema.index({ tenant: 1, category: 1 });

const Metric = mongoose.model('Metric', metricSchema);

module.exports = Metric;
```

## Relationships

```
User ──< creates >── Dashboard
User ──< creates >── Report
User ──< creates >── ABTest
Tenant ──< has >── AnalyticsEvent
Tenant ──< has >── Dashboard
Tenant ──< has >── Report
Tenant ──< has >── ABTest
```

## Migration Strategy

```javascript
// Add to User model
analytics: {
    dashboards: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Dashboard'
    }],
    reports: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Report'
    }]
}
```

---

**Next Steps**: Review [API Specification](./api-spec.md) for endpoint definitions
