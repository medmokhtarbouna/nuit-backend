# Marketplace Backend API

A production-ready Node.js + Express + Prisma backend for the marketplace application.

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT (access + refresh tokens)
- **Validation**: Zod
- **Security**: Helmet, CORS, Rate Limiting
- **File Upload**: Multer

## Project Structure

```
backend/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── config/
│   │   ├── env.ts             # Environment configuration
│   │   └── db.ts              # Prisma client
│   ├── middleware/
│   │   ├── authMiddleware.ts  # JWT authentication
│   │   ├── errorHandler.ts   # Error handling
│   │   ├── notFound.ts        # 404 handler
│   │   ├── rateLimiter.ts     # Rate limiting
│   │   └── validateRequest.ts # Request validation
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── controller.ts  # Auth controllers
│   │   │   ├── dto.ts         # Validation schemas
│   │   │   ├── routes.ts      # Auth routes
│   │   │   └── service.ts     # Auth business logic
│   │   └── listings/
│   │       ├── controller.ts  # Listing controllers
│   │       ├── dto.ts         # Validation schemas
│   │       ├── routes.ts      # Listing routes
│   │       └── service.ts     # Listing business logic
│   ├── utils/
│   │   ├── jwt.ts             # JWT utilities
│   │   └── password.ts        # Password hashing
│   ├── app.ts                 # Express app setup
│   └── index.ts               # Server entry point
├── uploads/                   # Uploaded files (gitignored)
├── .env.example              # Environment variables template
├── package.json
└── tsconfig.json
```

## Setup

### Prerequisites

- Node.js 18+ 
- PostgreSQL 12+
- npm or yarn

### Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and fill in:
   - `DATABASE_URL` - PostgreSQL connection string
   - `JWT_SECRET` - Secret key for JWT tokens (use a strong random string)
   - `JWT_REFRESH_SECRET` - Secret key for refresh tokens
   - `PORT` - Server port (default: 8000)

3. **Set up database:**
   ```bash
   # Generate Prisma client
   npm run prisma:generate
   
   # Run migrations
   npx prisma migrate dev --name init
   ```

4. **Start development server:**
   ```bash
   npm run dev
   ```

   The server will start on `http://localhost:8000`

### Production Build

```bash
# Build TypeScript
npm run build

# Start server
npm start
```

## Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Yes | - |
| `JWT_SECRET` | Secret for access tokens | Yes | - |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens | Yes | - |
| `JWT_EXPIRES_IN` | Access token expiration | No | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token expiration | No | `7d` |
| `PORT` | Server port | No | `8000` |
| `NODE_ENV` | Environment (development/production) | No | `development` |
| `CORS_ORIGIN` | CORS allowed origin | No | `*` |

## API Documentation

See [API_CONTRACT.md](./API_CONTRACT.md) for detailed API documentation.

## Database Schema

The database includes the following models:

- **User**: Users with phone-based authentication
- **Listing**: Car and property listings
- **ListingImage**: Images associated with listings
- **CarDetails**: Car-specific details
- **PropertyDetails**: Property-specific details

Run `npx prisma studio` to view and edit data in a GUI.

## Deployment on Render

### 1. Create PostgreSQL Database

1. Go to Render Dashboard
2. Create a new PostgreSQL database
3. Copy the **Internal Database URL** (you'll use this for `DATABASE_URL`)

### 2. Create Web Service

1. In Render Dashboard, click "New" → "Web Service"
2. Connect your Git repository
3. Configure:
   - **Name**: `marketplace-backend` (or your choice)
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run prisma:generate && npm run build`
   - **Start Command**: `npm run prisma:migrate && npm start`

### 3. Set Environment Variables

In the Render service settings, add:

```
DATABASE_URL=<your-postgres-internal-url>
JWT_SECRET=<generate-a-strong-random-string>
JWT_REFRESH_SECRET=<generate-another-strong-random-string>
NODE_ENV=production
CORS_ORIGIN=*
PORT=10000
```

**Note**: Render automatically sets `PORT`, but you can override it. The internal database URL is typically something like:
```
postgresql://user:password@dpg-xxxxx-a/marketplace
```

### 4. Deploy

Render will automatically deploy when you push to your repository. Check the logs to ensure:
- Prisma migrations run successfully
- Server starts without errors
- Database connection is established

### 5. Update Frontend

Update the frontend's API base URL to point to your Render backend URL:
```
VITE_API_URL=https://your-backend.onrender.com/api
```

## Security Features

- ✅ JWT-based authentication with refresh tokens
- ✅ Password hashing with bcrypt (10 rounds)
- ✅ Input validation with Zod
- ✅ Rate limiting (5 requests/15min for auth, 100/15min for API)
- ✅ Helmet for security headers
- ✅ CORS configuration
- ✅ Error handling (no sensitive info in production)
- ✅ File upload validation (type and size)

## Development

### Database Migrations

```bash
# Create a new migration
npx prisma migrate dev --name migration_name

# Apply migrations (production)
npm run prisma:migrate
```

### Generate Prisma Client

After schema changes:
```bash
npm run prisma:generate
```

### View Database

```bash
npx prisma studio
```

## Troubleshooting

### Database Connection Issues

- Verify `DATABASE_URL` is correct
- Ensure PostgreSQL is running
- Check firewall/network settings

### Migration Errors

- Ensure database exists
- Check Prisma schema syntax
- Try resetting: `npx prisma migrate reset` (⚠️ deletes all data)

### Port Already in Use

Change `PORT` in `.env` or kill the process using the port.

## License

ISC
