# Performance Testing

## Overview
Performance tests for WebSocket Chat application using Artillery and custom benchmarks.

## Tools
- **Artillery**: Load testing and stress testing
- **Apache Bench (ab)**: HTTP benchmarking
- **Custom scripts**: WebSocket connection testing

## Running Tests

### Artillery Load Tests
```bash
cd performance
npm install -g artillery
artillery run artillery.config.js
```

### Quick HTTP Benchmark
```bash
ab -n 1000 -c 100 http://localhost:3000/api/users/search?q=test
```

### WebSocket Connection Test
```bash
node websocket-perf.js
```

## Test Scenarios

### 1. Authentication Load
- **Warm up**: 10 requests/sec for 60s
- **Sustained**: 50 requests/sec for 120s
- **Stress**: 100 requests/sec for 60s

### 2. Chat Messaging
- Concurrent user messaging
- Message delivery latency
- Database write performance

### 3. User Search
- Search query performance
- Index utilization
- Response time under load

### 4. WebSocket Connections
- Maximum concurrent connections
- Message throughput
- Connection stability

## Performance Targets

| Metric | Target | Current |
|--------|--------|---------|
| API Response Time (p95) | < 200ms | TBD |
| WebSocket Latency | < 50ms | TBD |
| Concurrent Users | 10,000+ | TBD |
| Messages/sec | 1,000+ | TBD |
| Database Queries | < 100ms | TBD |

## Optimization Areas
- Database indexing
- Redis caching
- Connection pooling
- Query optimization
- CDN for static assets

## Monitoring
- Use PM2 for process monitoring
- NewRelic/DataDog for APM
- Custom metrics in logs
