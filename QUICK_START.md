# Quick Start Guide (Hackathon)

## 5-Minute Setup

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Set Up Environment
```bash
# Copy example env file
cp .env.example .env

# Edit .env and set:
# - DATABASE_URL (your PostgreSQL connection string)
# - JWT_SECRET (any random string, e.g., "my-super-secret-key-123")
# - JWT_REFRESH_SECRET (another random string)
```

### 3. Database Setup
```bash
# Generate Prisma client
npm run prisma:generate

# Create and run migrations
npx prisma migrate dev --name init
```

### 4. Start Server
```bash
# Development mode (with hot reload)
npm run dev

# OR production mode
npm run build
npm start
```

Server runs on `http://localhost:8000`

## Testing the API

### Health Check
```bash
curl http://localhost:8000/health
```

### Register User
```bash
curl -X POST http://localhost:8000/api/auth/register/ \
  -F "phone=+971501234567" \
  -F "full_name=Test User" \
  -F "email=test@example.com" \
  -F "password=password123" \
  -F "confirm_password=password123"
```

### Login
```bash
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"phone":"+971501234567","password":"password123"}'
```

Save the `access` token from the response.

### Get Listings
```bash
curl http://localhost:8000/api/listings/
```

### Create Listing (with auth token)
```bash
curl -X POST http://localhost:8000/api/listings/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -F "title=Test Car" \
  -F "description=Test description" \
  -F "type=car" \
  -F "purpose=sale" \
  -F "price=100000" \
  -F "currency=AED" \
  -F "location=Dubai" \
  -F "car_details[make]=Toyota" \
  -F "car_details[model]=Camry" \
  -F "car_details[year]=2023" \
  -F "car_details[mileage]=10000" \
  -F "car_details[fuel_type]=Petrol" \
  -F "car_details[transmission]=Automatic" \
  -F "car_details[color]=Black"
```

## Common Issues

### "Cannot find module '@prisma/client'"
```bash
npm run prisma:generate
```

### "Database connection failed"
- Check `DATABASE_URL` in `.env`
- Ensure PostgreSQL is running
- Verify connection string format: `postgresql://user:password@host:port/database`

### "Port 8000 already in use"
Change `PORT` in `.env` to a different port (e.g., 8001)

## Render Deployment Checklist

1. ✅ Create PostgreSQL database on Render
2. ✅ Create Web Service from Git repo
3. ✅ Set Root Directory to `backend`
4. ✅ Set Build Command: `npm install && npm run prisma:generate && npm run build`
5. ✅ Set Start Command: `npm run prisma:migrate && npm start`
6. ✅ Add Environment Variables:
   - `DATABASE_URL` (from Render PostgreSQL)
   - `JWT_SECRET` (random string)
   - `JWT_REFRESH_SECRET` (random string)
   - `NODE_ENV=production`
   - `CORS_ORIGIN=*` (or your frontend URL)
7. ✅ Deploy and check logs

## Frontend Integration

Update frontend `.env` or config:
```
VITE_API_URL=https://your-backend.onrender.com/api
```

Or for local development:
```
VITE_API_URL=http://localhost:8000/api
```
