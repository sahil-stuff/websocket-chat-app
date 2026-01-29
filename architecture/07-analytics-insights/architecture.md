# Analytics & Insights - Technical Architecture

## System Overview

The Analytics & Insights platform provides comprehensive data collection, processing, and visualization capabilities. It tracks user behavior, engagement metrics, and business KPIs to enable data-driven decision making.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Layer                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Dashboards   │  │ Reports      │  │ A/B Tests    │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   API Gateway Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Analytics API│  │ Dashboard API│  │ Export API   │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Service Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Event        │  │ Analytics    │  │ Dashboard    │       │
│  │ Collector    │  │ Engine       │  │ Builder      │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Report       │  │ A/B Test     │  │ Export       │       │
│  │ Generator    │  │ Engine       │  │ Service      │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Data Layer                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ ClickHouse   │  │ Redis        │  │ MongoDB      │       │
│  │ (Events)     │  │ (Cache)      │  │ (Dashboards) │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Event Collector

**Responsibilities**:
- Collect events from clients
- Validate and enrich events
- Batch processing
- Queue management

**Key Methods**:
```javascript
class EventCollector {
  async trackEvent(userId, event, properties)
  async batchTrackEvents(events)
  async enrichEvent(event)
  async validateEvent(event)
  async flushQueue()
}
```

### 2. Analytics Engine

**Responsibilities**:
- Calculate metrics
- Aggregate data
- Generate insights
- Trend analysis

**Key Methods**:
```javascript
class AnalyticsEngine {
  async calculateMetric(metricName, filters, timeRange)
  async getEngagementMetrics(userId, timeRange)
  async getRetentionCohorts(startDate, endDate)
  async getFunnelAnalysis(steps, timeRange)
  async predictChurn(userId)
}
```

### 3. Dashboard Builder

**Responsibilities**:
- Create custom dashboards
- Widget management
- Real-time updates
- Template system

**Key Methods**:
```javascript
class DashboardBuilder {
  async createDashboard(userId, dashboardData)
  async addWidget(dashboardId, widgetConfig)
  async updateWidget(widgetId, config)
  async refreshDashboard(dashboardId)
  async shareDashboard(dashboardId, userIds)
}
```

### 4. Report Generator

**Responsibilities**:
- Generate scheduled reports
- Export to multiple formats
- Email delivery
- Report templates

**Key Methods**:
```javascript
class ReportGenerator {
  async generateReport(reportId)
  async scheduleReport(reportConfig, schedule)
  async exportReport(reportId, format)
  async emailReport(reportId, recipients)
  async createTemplate(templateData)
}
```

### 5. A/B Test Engine

**Responsibilities**:
- Experiment management
- Variant assignment
- Statistical analysis
- Result calculation

**Key Methods**:
```javascript
class ABTestEngine {
  async createExperiment(experimentData)
  async assignVariant(userId, experimentId)
  async trackConversion(userId, experimentId, metric)
  async calculateResults(experimentId)
  async determineWinner(experimentId)
}
```

## Data Flow

### Event Tracking Flow

```
1. Client triggers event (page view, click, etc.)
   ↓
2. SDK sends event to collector
   ↓
3. Event Collector validates & enriches
   ↓
4. Batch events (100 events or 5 seconds)
   ↓
5. Write to ClickHouse
   ↓
6. Update real-time aggregates in Redis
   ↓
7. Trigger dashboard updates via WebSocket
```

### Dashboard Rendering Flow

```
1. User opens dashboard
   ↓
2. Load dashboard configuration
   ↓
3. For each widget:
   - Check Redis cache
   - If miss: Query ClickHouse
   - Calculate metric
   - Cache result
   ↓
4. Render visualizations
   ↓
5. Subscribe to real-time updates
```

## Scalability Considerations

### 1. Event Collection at Scale

**Problem**: Handling millions of events per day

**Solution**:
- Use ClickHouse for time-series data
- Batch inserts (1000 events at a time)
- Async processing with queues
- Horizontal scaling of collectors

```javascript
// Batch event insertion
class EventBatcher {
  constructor() {
    this.batch = [];
    this.batchSize = 1000;
    this.flushInterval = 5000;
    this.startFlushTimer();
  }
  
  async add(event) {
    this.batch.push(event);
    
    if (this.batch.length >= this.batchSize) {
      await this.flush();
    }
  }
  
  async flush() {
    if (this.batch.length === 0) return;
    
    const events = this.batch.splice(0, this.batch.length);
    await clickhouse.insert('events', events);
  }
  
  startFlushTimer() {
    setInterval(() => this.flush(), this.flushInterval);
  }
}
```

### 2. Query Performance

**Problem**: Slow dashboard queries on large datasets

**Solution**:
- Pre-aggregate common metrics
- Use materialized views
- Cache query results
- Implement query timeouts

```javascript
// Materialized view for daily metrics
CREATE MATERIALIZED VIEW daily_metrics
ENGINE = SummingMergeTree()
ORDER BY (date, user_id)
AS SELECT
  toDate(timestamp) as date,
  user_id,
  count() as event_count,
  countIf(event = 'message_sent') as messages_sent,
  countIf(event = 'call_started') as calls_started
FROM events
GROUP BY date, user_id;
```

### 3. Real-time Updates

**Problem**: Updating dashboards in real-time

**Solution**:
- WebSocket connections
- Redis Pub/Sub
- Incremental updates
- Throttling

```javascript
// Real-time dashboard updates
class DashboardUpdater {
  constructor() {
    this.redis = new Redis();
    this.io = socketIO();
  }
  
  async subscribeToUpdates(dashboardId, socket) {
    const channel = `dashboard:${dashboardId}:updates`;
    
    this.redis.subscribe(channel);
    this.redis.on('message', (ch, message) => {
      if (ch === channel) {
        socket.emit('dashboard:update', JSON.parse(message));
      }
    });
  }
  
  async publishUpdate(dashboardId, data) {
    const channel = `dashboard:${dashboardId}:updates`;
    await this.redis.publish(channel, JSON.stringify(data));
  }
}
```

## Security Considerations

### 1. Data Access Control

```javascript
// Check dashboard access
async function canAccessDashboard(userId, dashboardId) {
  const dashboard = await Dashboard.findById(dashboardId);
  
  // Owner can access
  if (dashboard.user.equals(userId)) return true;
  
  // Check if shared
  const shared = dashboard.sharedWith.some(s => s.user.equals(userId));
  if (shared) return true;
  
  // Check tenant access
  const user = await User.findById(userId);
  if (dashboard.tenant.equals(user.tenant)) {
    return user.role === 'admin';
  }
  
  return false;
}
```

### 2. Data Privacy

```javascript
// Anonymize sensitive data
function anonymizeEvent(event) {
  if (event.properties.email) {
    event.properties.email = hashEmail(event.properties.email);
  }
  
  if (event.properties.ip) {
    event.properties.ip = anonymizeIP(event.properties.ip);
  }
  
  return event;
}
```

## Performance Optimization

### 1. Query Caching

```javascript
// Cache expensive queries
async function getMetric(metricName, filters, timeRange) {
  const cacheKey = `metric:${metricName}:${JSON.stringify(filters)}:${timeRange}`;
  
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }
  
  const result = await calculateMetric(metricName, filters, timeRange);
  
  // Cache for 5 minutes
  await redis.setex(cacheKey, 300, JSON.stringify(result));
  
  return result;
}
```

### 2. Aggregation Tables

```javascript
// Pre-aggregate hourly metrics
async function aggregateHourlyMetrics() {
  const query = `
    INSERT INTO hourly_metrics
    SELECT
      toStartOfHour(timestamp) as hour,
      user_id,
      count() as events,
      uniq(session_id) as sessions,
      avg(duration) as avg_duration
    FROM events
    WHERE timestamp >= now() - INTERVAL 1 HOUR
    GROUP BY hour, user_id
  `;
  
  await clickhouse.query(query);
}

// Run every hour
cron.schedule('0 * * * *', aggregateHourlyMetrics);
```

## Monitoring & Observability

### Key Metrics

```javascript
// Track analytics system health
metrics.gauge('analytics.events.queued', queueSize);
metrics.counter('analytics.events.processed', 1);
metrics.histogram('analytics.query.duration', durationMs);
metrics.gauge('analytics.dashboards.active', activeDashboards);
```

### Logging

```javascript
logger.info('Event tracked', {
  userId,
  event: eventName,
  properties: eventProperties
});

logger.warn('Query slow', {
  query,
  duration: durationMs,
  threshold: 1000
});
```

## Deployment Considerations

### Environment Variables

```bash
# ClickHouse
CLICKHOUSE_HOST=localhost
CLICKHOUSE_PORT=8123
CLICKHOUSE_DATABASE=analytics

# Redis
REDIS_URL=redis://localhost:6379

# Processing
EVENT_BATCH_SIZE=1000
EVENT_FLUSH_INTERVAL=5000
QUERY_TIMEOUT=30000

# Caching
CACHE_TTL_METRICS=300
CACHE_TTL_DASHBOARDS=60
```

### Infrastructure Requirements

**Minimum**:
- ClickHouse cluster (3 nodes)
- Redis cluster (3 nodes)
- 2 API servers
- 2 event processors

**Recommended**:
- ClickHouse cluster (6+ nodes)
- Redis cluster (6 nodes)
- 4+ API servers
- 4+ event processors
- Load balancer
- CDN for static assets

---

**Next Steps**: Review [Data Models](./data-models.md) for detailed schema definitions
