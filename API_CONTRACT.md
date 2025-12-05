# API Contract

This document describes the API contract expected by the frontend.

## Base URL
- Development: `http://localhost:8000/api`
- Production: `{RENDER_BACKEND_URL}/api`

## Authentication
All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <access_token>
```

## Endpoints

### Auth Endpoints

#### POST `/api/auth/register/`
Register a new user.

**Request (FormData):**
- `phone` (string, required)
- `full_name` (string, required)
- `email` (string, optional)
- `password` (string, required, min 6 chars)
- `confirm_password` (string, required, must match password)
- `profile_picture` (file, optional)

**Response (201):**
```json
{
  "user": {
    "id": 1,
    "phone": "+971501234567",
    "email": "user@example.com",
    "full_name": "John Doe",
    "profile_picture": "/uploads/profiles/profile-123.jpg",
    "role": "user"
  },
  "tokens": {
    "access": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### POST `/api/auth/login/`
Login with phone and password.

**Request (JSON):**
```json
{
  "phone": "+971501234567",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "user": {
    "id": 1,
    "phone": "+971501234567",
    "email": "user@example.com",
    "full_name": "John Doe",
    "profile_picture": "/uploads/profiles/profile-123.jpg",
    "role": "user"
  },
  "tokens": {
    "access": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### POST `/api/auth/token/refresh/`
Refresh access token.

**Request (JSON):**
```json
{
  "refresh": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200):**
```json
{
  "access": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### GET `/api/auth/profile/`
Get current user profile. **Requires authentication.**

**Response (200):**
```json
{
  "id": 1,
  "phone": "+971501234567",
  "email": "user@example.com",
  "full_name": "John Doe",
  "profile_picture": "/uploads/profiles/profile-123.jpg",
  "role": "user"
}
```

#### PATCH `/api/auth/profile/update/`
Update user profile. **Requires authentication.**

**Request (FormData):**
- `full_name` (string, optional)
- `email` (string, optional)
- `profile_picture` (file, optional)

**Response (200):** Same as GET `/api/auth/profile/`

---

### Listing Endpoints

#### GET `/api/listings/`
Get listings with optional filters.

**Query Parameters:**
- `type` (string, optional): `car` | `property`
- `purpose` (string, optional): `sale` | `rent`
- `minPrice` (number, optional)
- `maxPrice` (number, optional)
- `location` (string, optional)
- `make` (string, optional): Car make
- `minYear` (number, optional)
- `maxYear` (number, optional)
- `propertyType` (string, optional)
- `minBedrooms` (number, optional)
- `minBathrooms` (number, optional)
- `minArea` (number, optional)
- `ad_type` (string, optional): `star` | `simple`
- `page` (number, optional, default: 1)
- `limit` (number, optional, default: 10)

**Response (200):**
```json
{
  "results": [
    {
      "id": 1,
      "title": "2023 Mercedes-Benz S-Class",
      "description": "Luxury sedan...",
      "type": "car",
      "purpose": "sale",
      "price": 450000,
      "currency": "AED",
      "location": "Dubai Marina",
      "images": ["http://localhost:8000/uploads/listings/image1.jpg"],
      "user_id": 1,
      "user": {
        "id": 1,
        "phone": "+971501234567",
        "full_name": "John Doe",
        "email": "user@example.com",
        "profile_picture": "/uploads/profiles/profile-123.jpg"
      },
      "status": "approved",
      "ad_type": "star",
      "car_details": {
        "make": "Mercedes-Benz",
        "model": "S-Class",
        "year": 2023,
        "mileage": 12000,
        "fuel_type": "Petrol",
        "transmission": "Automatic",
        "color": "Black",
        "engine_size": "3.0L"
      },
      "created_at": "2024-11-01T00:00:00.000Z",
      "updated_at": "2024-11-01T00:00:00.000Z"
    }
  ],
  "count": 100,
  "next": "?page=2&limit=10",
  "previous": null
}
```

#### GET `/api/listings/:id/`
Get a single listing by ID.

**Response (200):** Same structure as single listing in GET `/api/listings/`

#### POST `/api/listings/`
Create a new listing. **Requires authentication.**

**Request (FormData):**
- `title` (string, required)
- `description` (string, required)
- `type` (string, required): `car` | `property`
- `purpose` (string, required): `sale` | `rent`
- `price` (number, required)
- `currency` (string, optional, default: "AED")
- `location` (string, required)
- `ad_type` (string, optional, default: "simple"): `star` | `simple`
- `images` (files, optional): Up to 10 images
- `car_details[make]` (string, required if type=car)
- `car_details[model]` (string, required if type=car)
- `car_details[year]` (number, required if type=car)
- `car_details[mileage]` (number, required if type=car)
- `car_details[fuel_type]` (string, required if type=car)
- `car_details[transmission]` (string, required if type=car)
- `car_details[color]` (string, required if type=car)
- `car_details[engine_size]` (string, optional if type=car)
- `property_details[property_type]` (string, required if type=property)
- `property_details[bedrooms]` (number, required if type=property)
- `property_details[bathrooms]` (number, required if type=property)
- `property_details[area]` (number, required if type=property)
- `property_details[floor]` (number, optional if type=property)
- `property_details[furnished]` (boolean, required if type=property)
- `property_details[amenities]` (JSON string array, optional if type=property)

**Response (201):** Same structure as single listing

#### PATCH `/api/listings/:id/`
Update a listing. **Requires authentication (owner only).**

**Request (FormData):** Same as POST, but all fields are optional

**Response (200):** Same structure as single listing

#### DELETE `/api/listings/:id/`
Delete a listing. **Requires authentication (owner only).**

**Response (204):** No content

#### GET `/api/listings/my_listings/`
Get current user's listings. **Requires authentication.**

**Response (200):**
```json
{
  "results": [/* listing objects */]
}
```

#### GET `/api/listings/admin/all/`
Get all listings (including pending). **Requires admin authentication.**

**Response (200):**
```json
{
  "results": [/* listing objects */],
  "count": 100
}
```

#### POST `/api/listings/:id/approve/`
Approve a listing. **Requires admin authentication.**

**Response (200):** Same structure as single listing

#### POST `/api/listings/:id/reject/`
Reject a listing. **Requires admin authentication.**

**Response (200):** Same structure as single listing

#### POST `/api/listings/:id/mark_sold/`
Mark a listing as sold. **Requires authentication.**

**Response (200):** Same structure as single listing

---

## Error Responses

All errors follow this format:

```json
{
  "status": "error" | "fail",
  "detail": "Error message here"
}
```

**Status Codes:**
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (authentication required)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

## Notes

- All timestamps are in ISO 8601 format
- Image URLs are absolute URLs (base URL + path)
- Pagination uses `page` and `limit` query parameters
- Only approved listings are returned by default (except admin endpoints)
- Listings are sorted by `ad_type` (star first) then `created_at` (newest first)

