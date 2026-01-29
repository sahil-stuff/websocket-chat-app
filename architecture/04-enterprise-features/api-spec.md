# Enterprise Features - API Specification

## Base URL

```
Production: https://websocket-chat-app-x7xr.onrender.com/api
Development: http://localhost:5000/api
```

## Authentication

All endpoints require JWT authentication with admin privileges for tenant management.

```
Authorization: Bearer <jwt_token>
```

## Tenant Endpoints

### Create Tenant

```http
POST /api/enterprise/tenants
```

**Request Body:**
```json
{
  "name": "Acme Corporation",
  "slug": "acme-corp",
  "domain": "chat.acme.com",
  "plan": "enterprise",
  "billingEmail": "billing@acme.com",
  "maxUsers": 500
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "Acme Corporation",
    "slug": "acme-corp",
    "domain": "chat.acme.com",
    "plan": "enterprise",
    "status": "trial",
    "trialEndsAt": "2025-02-12T10:00:00.000Z",
    "url": "chat.acme.com",
    "createdAt": "2025-01-29T10:00:00.000Z"
  }
}
```

### Get Tenant

```http
GET /api/enterprise/tenants/:id
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "Acme Corporation",
    "slug": "acme-corp",
    "domain": "chat.acme.com",
    "plan": "enterprise",
    "status": "active",
    "ssoEnabled": true,
    "ssoProvider": "saml",
    "features": ["channels", "voice", "video", "sso", "audit-logs"],
    "limits": {
      "storage": 1099511627776,
      "apiCalls": 1000000,
      "channels": 999999,
      "voiceMinutes": 999999
    },
    "branding": {
      "logo": "https://cdn.acme.com/logo.png",
      "primaryColor": "#FF6B35",
      "secondaryColor": "#004E89"
    }
  }
}
```

### Update Tenant

```http
PATCH /api/enterprise/tenants/:id
```

**Request Body:**
```json
{
  "name": "Acme Corporation Inc.",
  "maxUsers": 1000,
  "features": ["channels", "voice", "video", "sso", "audit-logs", "white-label"]
}
```

**Response:** `200 OK`

### Delete Tenant

```http
DELETE /api/enterprise/tenants/:id
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Tenant deleted successfully"
}
```

### List Tenants

```http
GET /api/enterprise/tenants
```

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20)
- `status` - Filter by status
- `plan` - Filter by plan

**Response:** `200 OK`

## SSO Endpoints

### Configure SSO

```http
POST /api/enterprise/sso/configure
```

**Request Body (SAML):**
```json
{
  "provider": "saml",
  "saml": {
    "entityId": "https://yourapp.com",
    "ssoUrl": "https://idp.acme.com/sso",
    "certificate": "-----BEGIN CERTIFICATE-----...",
    "attributeMapping": {
      "email": "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress",
      "firstName": "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname",
      "lastName": "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname"
    }
  },
  "autoProvision": true,
  "defaultRole": "user"
}
```

**Response:** `201 Created`

### Get SAML Metadata

```http
GET /api/enterprise/sso/metadata
```

**Response:** `200 OK` (XML)
```xml
<?xml version="1.0"?>
<EntityDescriptor xmlns="urn:oasis:names:tc:SAML:2.0:metadata"
                  entityID="https://yourapp.com">
  <SPSSODescriptor>
    ...
  </SPSSODescriptor>
</EntityDescriptor>
```

### Test SSO Connection

```http
POST /api/enterprise/sso/test
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "SSO configuration is valid",
  "details": {
    "provider": "saml",
    "connectionSuccessful": true,
    "testedAt": "2025-01-29T12:00:00.000Z"
  }
}
```

### SSO Login

```http
POST /api/enterprise/sso/login
```

**Request Body:**
```json
{
  "SAMLResponse": "base64_encoded_saml_response",
  "RelayState": "optional_relay_state"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "token": "jwt_token_here",
  "user": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k2",
    "email": "john@acme.com",
    "name": "John Doe",
    "tenant": "65a1b2c3d4e5f6g7h8i9j0k1"
  }
}
```

## User Management Endpoints

### List Tenant Users

```http
GET /api/enterprise/users
```

**Query Parameters:**
- `page` - Page number
- `limit` - Items per page
- `role` - Filter by role
- `status` - Filter by status

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k2",
        "name": "John Doe",
        "email": "john@acme.com",
        "role": "admin",
        "status": "active",
        "lastLoginAt": "2025-01-29T09:00:00.000Z",
        "createdAt": "2025-01-15T10:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "pages": 8
    }
  }
}
```

### Add User

```http
POST /api/enterprise/users
```

**Request Body:**
```json
{
  "email": "jane@acme.com",
  "name": "Jane Smith",
  "role": "user",
  "sendInvite": true
}
```

**Response:** `201 Created`

### Update User

```http
PATCH /api/enterprise/users/:id
```

**Request Body:**
```json
{
  "role": "admin",
  "status": "active"
}
```

**Response:** `200 OK`

### Suspend User

```http
POST /api/enterprise/users/:id/suspend
```

**Request Body:**
```json
{
  "reason": "Policy violation",
  "duration": 7
}
```

**Response:** `200 OK`

### Remove User

```http
DELETE /api/enterprise/users/:id
```

**Response:** `200 OK`

## Policy Endpoints

### Create Policy

```http
POST /api/enterprise/policies
```

**Request Body:**
```json
{
  "name": "Strong Password Policy",
  "type": "password",
  "passwordPolicy": {
    "minLength": 12,
    "requireUppercase": true,
    "requireLowercase": true,
    "requireNumbers": true,
    "requireSpecialChars": true,
    "expiryDays": 90,
    "preventReuse": 10
  },
  "isActive": true,
  "priority": 10
}
```

**Response:** `201 Created`

### List Policies

```http
GET /api/enterprise/policies
```

**Query Parameters:**
- `type` - Filter by policy type
- `isActive` - Filter by active status

**Response:** `200 OK`

### Update Policy

```http
PATCH /api/enterprise/policies/:id
```

**Response:** `200 OK`

### Delete Policy

```http
DELETE /api/enterprise/policies/:id
```

**Response:** `200 OK`

## Audit Log Endpoints

### Get Audit Logs

```http
GET /api/enterprise/audit-logs
```

**Query Parameters:**
- `page` - Page number
- `limit` - Items per page
- `action` - Filter by action
- `category` - Filter by category
- `userId` - Filter by user
- `startDate` - Start date (ISO 8601)
- `endDate` - End date (ISO 8601)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "logs": [
      {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k3",
        "action": "login",
        "category": "authentication",
        "user": {
          "_id": "65a1b2c3d4e5f6g7h8i9j0k2",
          "name": "John Doe",
          "email": "john@acme.com"
        },
        "resource": "user",
        "status": "success",
        "ipAddress": "192.168.1.100",
        "userAgent": "Mozilla/5.0...",
        "timestamp": "2025-01-29T09:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 5000,
      "pages": 100
    }
  }
}
```

### Export Audit Logs

```http
GET /api/enterprise/audit-logs/export
```

**Query Parameters:**
- `format` - Export format (csv, json, pdf)
- `startDate` - Start date
- `endDate` - End date

**Response:** `200 OK` (File download)

### Get User Activity

```http
GET /api/enterprise/audit-logs/user/:userId
```

**Response:** `200 OK`

### Get Security Events

```http
GET /api/enterprise/audit-logs/security
```

**Response:** `200 OK`

## Compliance Endpoints

### Export User Data (GDPR)

```http
POST /api/enterprise/gdpr/export
```

**Request Body:**
```json
{
  "userId": "65a1b2c3d4e5f6g7h8i9j0k2",
  "format": "json"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "exportId": "65a1b2c3d4e5f6g7h8i9j0k4",
    "status": "processing",
    "estimatedCompletionTime": "2025-01-29T12:30:00.000Z"
  }
}
```

### Delete User Data (Right to be Forgotten)

```http
POST /api/enterprise/gdpr/delete
```

**Request Body:**
```json
{
  "userId": "65a1b2c3d4e5f6g7h8i9j0k2",
  "confirmation": "DELETE_ALL_DATA"
}
```

**Response:** `200 OK`

### Generate Compliance Report

```http
GET /api/enterprise/compliance/report
```

**Query Parameters:**
- `type` - Report type (gdpr, hipaa, soc2)
- `startDate` - Start date
- `endDate` - End date

**Response:** `200 OK`

## White-Label Endpoints

### Update Branding

```http
PATCH /api/enterprise/branding
```

**Request Body:**
```json
{
  "logo": "https://cdn.acme.com/logo.png",
  "favicon": "https://cdn.acme.com/favicon.ico",
  "primaryColor": "#FF6B35",
  "secondaryColor": "#004E89",
  "hidePoweredBy": true
}
```

**Response:** `200 OK`

### Upload Logo

```http
POST /api/enterprise/branding/logo
```

**Request:** Multipart form data with file

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "url": "https://cdn.yourapp.com/tenants/acme-corp/logo.png"
  }
}
```

### Set Custom Domain

```http
POST /api/enterprise/domain
```

**Request Body:**
```json
{
  "domain": "chat.acme.com"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "domain": "chat.acme.com",
    "verificationMethod": "dns",
    "dnsRecords": [
      {
        "type": "CNAME",
        "name": "chat",
        "value": "yourapp.com"
      },
      {
        "type": "TXT",
        "name": "_verification",
        "value": "yourapp-verification=abc123"
      }
    ]
  }
}
```

### Verify Custom Domain

```http
POST /api/enterprise/domain/verify
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "verified": true,
    "sslEnabled": true,
    "verifiedAt": "2025-01-29T12:00:00.000Z"
  }
}
```

## Rate Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| Create Tenant | 5 | 1 hour |
| SSO Login | 100 | 1 minute |
| User Management | 100 | 1 minute |
| Audit Logs | 1000 | 1 minute |
| Export Data | 10 | 1 hour |

## Error Responses

```json
{
  "success": false,
  "error": {
    "code": "TENANT_NOT_FOUND",
    "message": "Tenant not found",
    "details": {
      "tenantId": "65a1b2c3d4e5f6g7h8i9j0k1"
    }
  }
}
```

### Error Codes

- `TENANT_NOT_FOUND` - Tenant does not exist
- `TENANT_SUSPENDED` - Tenant is suspended
- `SSO_CONFIG_INVALID` - SSO configuration is invalid
- `POLICY_VIOLATION` - Action violates policy
- `INSUFFICIENT_PERMISSIONS` - User lacks required permissions
- `USER_LIMIT_REACHED` - Maximum users reached for plan
- `INVALID_DOMAIN` - Custom domain is invalid
- `DOMAIN_VERIFICATION_FAILED` - Domain verification failed

---

**Next Steps**: Review implementation roadmap and security guidelines
