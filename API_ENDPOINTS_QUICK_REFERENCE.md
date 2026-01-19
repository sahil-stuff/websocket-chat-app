# 🚀 Quick Reference: API Endpoint Changes

**Last Updated:** January 19, 2026, 11:15 AM  
**Use this for quick lookup of what changed**

---

## 🔑 Authentication Endpoints

| Old Endpoint | New Endpoint | Method | File |
|-------------|--------------|--------|------|
| `/register` | `/auth/register` | POST | authService.js |
| `/login` | `/auth/login` | POST | authService.js |
| `/profile/:handle` | `/auth/me` | GET | authService.js |
| `/verify-email` | `/auth/verify/:token` | GET | authService.js |

---

## 👤 User Profile Endpoints

| Old Endpoint | New Endpoint | Method | File |
|-------------|--------------|--------|------|
| `/profile/:handle` | `/users/:handle` | GET | userService.js |
| `/profile-public/:handle` | `/users/:handle` | GET | userService.js |
| `/profile-social/:handle` | `/users/:handle` | GET | userService.js |
| `POST /profile-update` | `PATCH /users/profile` | PATCH | userService.js |
| `POST /profile-picture/update` | `PATCH /users/profile` | PATCH | userService.js |
| `POST /profile-social/update` | `PATCH /users/profile` | PATCH | userService.js |
| `POST /delete-account` | `DELETE /users/account` | DELETE | userService.js |

---

## 💬 Chat Endpoints

| Old Endpoint | New Endpoint | Method | File |
|-------------|--------------|--------|------|
| `/chats/:handle` | `/chats` | GET | chatService.js |
| `/chats/create` | `/chats/individual` | POST | chatService.js |
| `POST /chats/:id/delete` | `DELETE /chats/:id` | DELETE | chatService.js |
| `/groups/:handle` | `/groups` | GET | chatService.js |

---

## 👥 Group Endpoints

| Old Endpoint | New Endpoint | Method | File |
|-------------|--------------|--------|------|
| `/groups/my-groups` | `/groups` | GET | ChatList.jsx |
| `/groups/:handle` | `/groups` | GET | chatService.js |

---

## 🏘️ Community Endpoints

| Old Endpoint | New Endpoint | Method | File |
|-------------|--------------|--------|------|
| `/communities/my/:handle` | `/communities/my` | GET | communityService.js |
| `/communities/:id/details` | `/communities/:id` | GET | communityService.js |

---

## ⚙️ Settings Page Endpoints

| Old Endpoint | New Endpoint | Method | File |
|-------------|--------------|--------|------|
| `GET /api/users/settings` | `GET /api/users/:handle` | GET | Settings.jsx |
| `PUT /api/users/update-profile` | `PATCH /api/users/profile` | PATCH | Settings.jsx |
| `PUT /api/users/change-password` | `POST /api/auth/password/change` | POST | Settings.jsx |
| `PUT /api/users/update-settings` | `PATCH /api/users/settings` | PATCH | Settings.jsx |
| `DELETE /api/users/delete-account` | `DELETE /api/users/account` | DELETE | Settings.jsx |

---

## 🎨 HTTP Method Changes

### Changed to PATCH (for updates):
- Profile updates
- Settings updates
- Group updates

### Changed to DELETE (for deletions):
- Account deletion
- Chat deletion
- Unmute operations

### Changed to GET (for retrievals):
- Email verification

---

## ⚡ Quick Tips

### Before Making API Calls:
1. ✅ Use service files (don't hardcode URLs)
2. ✅ Check BACKEND_API_ENDPOINTS.md
3. ✅ Use correct HTTP method
4. ✅ JWT token auto-added by axios interceptor

### Common Patterns:
```javascript
// ✅ Good - Uses service
import authService from '../services/authService'
const response = await authService.login(credentials)

// ❌ Bad - Hardcoded URL
const response = await axios.post('http://localhost:4000/api/login', data)
```

### JWT-Authenticated Endpoints:
Don't pass handle/userId if backend uses JWT:
```javascript
// ✅ Good - Backend gets user from JWT token
getUserChats: async () => api.get('/chats')

// ❌ Bad - Unnecessary parameter
getUserChats: async (handle) => api.get(`/chats/${handle}`)
```

---

## 🔍 Troubleshooting

### Getting 404 Errors?
1. Check this file for correct endpoint
2. Verify HTTP method (GET/POST/PATCH/DELETE)
3. Check BACKEND_API_ENDPOINTS.md
4. Ensure JWT token is being sent

### Getting 401 Unauthorized?
1. Check localStorage has 'token'
2. Verify token is not expired
3. Check axios interceptor is adding Authorization header

### Getting 400 Bad Request?
1. Verify request body structure
2. Check required fields
3. Verify data types

---

## 📚 Reference Documentation

- **Backend API:** [BACKEND_API_ENDPOINTS.md](BACKEND_API_ENDPOINTS.md)
- **Full Fix Report:** [API_MAPPING_FIXES_APPLIED.md](API_MAPPING_FIXES_APPLIED.md)
- **Mission Summary:** [API_MAPPING_MISSION_COMPLETE.md](API_MAPPING_MISSION_COMPLETE.md)
- **Task Tracking:** [API_MAPPING_VERIFICATION_TASKS.md](API_MAPPING_VERIFICATION_TASKS.md)

---

**Print this out or bookmark for quick reference!** 📌
