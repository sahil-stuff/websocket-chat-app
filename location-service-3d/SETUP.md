# 🚀 Setup Guide

## Prerequisites

- Node.js 18+ and npm
- MongoDB 6+
- Redis 7+
- Modern browser with WebGL support

## Installation

### 1. Clone and Install Dependencies

```bash
# Backend
cd location-service-3d/backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

```bash
# Backend
cd backend
cp .env.example .env
# Edit .env with your configuration

# Frontend
cd ../frontend
cp .env.example .env
# Edit .env with your configuration
```

### 3. Start Services

**Option A: Manual Start**

```bash
# Terminal 1 - MongoDB
mongod

# Terminal 2 - Redis
redis-server

# Terminal 3 - Backend
cd backend
npm run dev

# Terminal 4 - Frontend
cd frontend
npm run dev
```

**Option B: Docker**

```bash
docker-compose up
```

### 4. Seed Database (Optional)

```bash
cd backend
npm run seed
```

## Access

- Frontend: http://localhost:5173
- Backend API: http://localhost:4000/api/v1
- Health Check: http://localhost:4000/health

## Development

### Backend Development
```bash
cd backend
npm run dev  # Auto-reload with nodemon
```

### Frontend Development
```bash
cd frontend
npm run dev  # Hot reload with Vite
```

### Build for Production
```bash
cd frontend
npm run build
```

## Troubleshooting

### MongoDB Connection Failed
- Ensure MongoDB is running: `mongod`
- Check connection string in `.env`

### Redis Connection Failed
- Ensure Redis is running: `redis-server`
- Check Redis config in `.env`

### Port Already in Use
- Backend: Change `PORT` in backend/.env
- Frontend: Change port in frontend/vite.config.js

### WebGL Not Supported
- Use modern browser (Chrome, Firefox, Edge)
- Update graphics drivers
- Enable hardware acceleration

## Next Steps

See `docs/ARCHITECTURE.md` for system overview
See `docs/API.md` for API documentation
See `QUICKSTART.md` for feature guide
