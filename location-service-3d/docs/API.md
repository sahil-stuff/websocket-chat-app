# API Documentation

## Base URL

```
http://localhost:4000/api/v1
```

## Endpoints

### Get Nearby Locations

Find locations within a radius of a point.

```http
GET /locations/nearby?lng={longitude}&lat={latitude}&radius={km}
```

**Query Parameters:**
- `lng` (required): Longitude (-180 to 180)
- `lat` (required): Latitude (-90 to 90)
- `radius` (optional): Search radius in kilometers (default: 5)
- `category` (optional): Filter by category
- `limit` (optional): Max results (default: 100)
- `skip` (optional): Pagination offset (default: 0)

**Response:**
```json
{
  "success": true,
  "count": 10,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Central Park",
      "description": "Large public park",
      "location": {
        "type": "Point",
        "coordinates": [-73.9654, 40.7829]
      },
      "category": "attraction",
      "metadata": {},
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### Get Locations Within Bounds

Find all locations within a bounding box.

```http
GET /locations/bounds?minLng={minLng}&minLat={minLat}&maxLng={maxLng}&maxLat={maxLat}
```

**Query Parameters:**
- `minLng` (required): Minimum longitude
- `minLat` (required): Minimum latitude
- `maxLng` (required): Maximum longitude
- `maxLat` (required): Maximum latitude
- `category` (optional): Filter by category
- `limit` (optional): Max results (default: 1000)

**Response:**
```json
{
  "success": true,
  "count": 50,
  "data": [...]
}
```

### Get Location by ID

```http
GET /locations/:id
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Central Park",
    ...
  }
}
```

### Create Location

```http
POST /locations
Content-Type: application/json

{
  "name": "New Location",
  "description": "Description here",
  "location": {
    "type": "Point",
    "coordinates": [-73.9654, 40.7829]
  },
  "category": "restaurant",
  "metadata": {
    "rating": 4.5,
    "phone": "+1234567890"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    ...
  }
}
```

### Update Location

```http
PUT /locations/:id
Content-Type: application/json

{
  "name": "Updated Name",
  "description": "Updated description"
}
```

### Delete Location

```http
DELETE /locations/:id
```

**Response:**
```json
{
  "success": true,
  "message": "Location deleted"
}
```

## WebSocket Events

### Connect

```javascript
const socket = io('http://localhost:4000');
```

### Join Location Room

```javascript
socket.emit('location:join', {
  bounds: {
    minLng: -74,
    minLat: 40,
    maxLng: -73,
    maxLat: 41
  }
});
```

### Update Location

```javascript
socket.emit('location:update', {
  userId: 'user123',
  location: {
    type: 'Point',
    coordinates: [-73.9654, 40.7829]
  }
});
```

### Listen for Updates

```javascript
socket.on('location:user-moved', (data) => {
  console.log('User moved:', data.userId, data.location);
});
```

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": "Error message here",
  "stack": "Stack trace (development only)"
}
```

**Common Status Codes:**
- `400` - Bad Request (invalid parameters)
- `404` - Not Found
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error

## Rate Limiting

- Window: 15 minutes
- Max requests: 100 per window
- Applies to: `/locations/nearby`, `/locations/bounds`

## Authentication

Currently not implemented. Add JWT token to headers:

```http
Authorization: Bearer {token}
```
