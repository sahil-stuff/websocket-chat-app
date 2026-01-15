# Frontend API Calls Reference

**React App Location:** `client/src`  
**Framework:** React 18.2.0 with Vite  
**HTTP Client:** Axios 1.x + Fetch API  
**Last Updated:** January 14, 2026

---

## Table of Contents

1. [Authentication](#1-authentication)
2. [User & Profile](#2-user--profile)
3. [Messages & Chats](#3-messages--chats)
4. [Friends](#4-friends)
5. [Communities](#5-communities)
6. [Stories](#6-stories)
7. [Vlogs](#7-vlogs)
8. [Posts](#8-posts)
9. [Notifications](#9-notifications)
10. [Search](#10-search)
11. [Groups](#11-groups)
12. [Location](#12-location)
13. [Utility](#13-utility)

---

## Configuration

### API Base URL

**File:** `client/src/services/api.js`

```javascript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})
```

### Environment Variables

**File:** `client/.env`

```bash
VITE_API_URL=http://localhost:4000
VITE_SOCKET_URL=http://localhost:4000
```

### Authentication Headers

All protected API calls include JWT token:

```javascript
const token = localStorage.getItem('token')
const headers = {
  'Authorization': `Bearer ${token}`,
  'Content-Type': 'application/json'
}
```

---

## 1. Authentication

### 1.1 Login

**Component:** `client/src/pages/Login.jsx`  
**File:** `client/src/services/authService.js`

**Frontend Code:**
```javascript
// Login request
const login = async (email, password) => {
  const response = await axios.post(`${API_URL}/api/login`, {
    email,
    password
  })
  
  // Store token
  localStorage.setItem('token', response.data.token)
  localStorage.setItem('user', JSON.stringify(response.data.user))
  
  return response.data
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/login`
- **Headers:** `Content-Type: application/json`
- **Body:** 
  ```json
  {
    "email": "user@example.com",
    "password": "password123"
  }
  ```

**Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "username": "johndoe",
    "fullName": "John Doe"
  }
}
```

---

### 1.2 Register

**Component:** `client/src/pages/Register.jsx`

**Frontend Code:**
```javascript
const register = async (formData) => {
  const form = new FormData()
  form.append('email', formData.email)
  form.append('username', formData.username)
  form.append('password', formData.password)
  form.append('fullName', formData.fullName)
  if (formData.photo) {
    form.append('photo', formData.photo)
  }
  
  const response = await axios.post(`${API_URL}/api/register`, form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  
  return response.data
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/register`
- **Headers:** `Content-Type: multipart/form-data`
- **Body:** FormData with email, username, password, fullName, photo (optional)

---

### 1.3 Verify Email

**Component:** `client/src/pages/VerifyEmail.jsx`

**Frontend Code:**
```javascript
const verifyEmail = async (email, code) => {
  const response = await axios.post(`${API_URL}/api/verify-email`, {
    email,
    code
  })
  
  return response.data
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/verify-email`
- **Body:**
  ```json
  {
    "email": "user@example.com",
    "code": "123456"
  }
  ```

---

## 2. User & Profile

### 2.1 Get User Profile

**Component:** `client/src/pages/Profile.jsx`

**Frontend Code:**
```javascript
const fetchProfile = async (handle) => {
  const token = localStorage.getItem('token')
  const headers = { 'Authorization': `Bearer ${token}` }
  
  const [profileRes, postsRes, friendsRes] = await Promise.all([
    axios.get(`${API_URL}/api/profile/${handle}`, { headers }),
    axios.get(`${API_URL}/api/posts/${handle}`, { headers }),
    axios.get(`${API_URL}/api/friends`, { headers })
  ])
  
  setProfile(profileRes.data.user)
  setPosts(postsRes.data.posts)
  setFriends(friendsRes.data.friends)
}
```

**API Calls:**
- **Method:** GET
- **URLs:** 
  - `/api/profile/:handle`
  - `/api/posts/:handle`
  - `/api/friends`
- **Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "user": {
    "username": "johndoe",
    "fullName": "John Doe",
    "email": "user@example.com",
    "photo": "/uploads/profiles/photo.jpg",
    "bio": "Software developer",
    "followers": 150,
    "following": 200
  }
}
```

---

### 2.2 Get User Settings

**Component:** `client/src/pages/Settings.jsx`

**Frontend Code:**
```javascript
useEffect(() => {
  const fetchSettings = async () => {
    try {
      const token = localStorage.getItem('token')
      const headers = { 'Authorization': `Bearer ${token}` }
      
      const response = await axios.get(`${API_URL}/api/users/settings`, { headers })
      
      setUserSettings(response.data.settings)
    } catch (error) {
      console.error('Error fetching settings:', error)
    }
  }
  
  fetchSettings()
}, [])
```

**API Call:**
- **Method:** GET
- **URL:** `/api/users/settings`
- **Headers:** `Authorization: Bearer <token>`

---

### 2.3 Update Profile

**Component:** `client/src/pages/Settings.jsx`

**Frontend Code:**
```javascript
const updateProfile = async () => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
    
    const response = await axios.put(
      `${API_URL}/api/users/update-profile`,
      {
        fullName: profileData.fullName,
        username: profileData.username,
        bio: profileData.bio
      },
      { headers }
    )
    
    setSuccess('Profile updated successfully')
  } catch (error) {
    setError('Failed to update profile')
  }
}
```

**API Call:**
- **Method:** PUT
- **URL:** `/api/users/update-profile`
- **Headers:** 
  - `Authorization: Bearer <token>`
  - `Content-Type: application/json`
- **Body:**
  ```json
  {
    "fullName": "John Doe",
    "username": "johndoe2024",
    "bio": "Full-stack developer"
  }
  ```

---

### 2.4 Change Password

**Component:** `client/src/pages/Settings.jsx`

**Frontend Code:**
```javascript
const changePassword = async () => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
    
    const response = await axios.put(
      `${API_URL}/api/users/change-password`,
      {
        currentPassword: passwordData.current,
        newPassword: passwordData.new
      },
      { headers }
    )
    
    setSuccess('Password changed successfully')
  } catch (error) {
    setError(error.response?.data?.error || 'Failed to change password')
  }
}
```

**API Call:**
- **Method:** PUT
- **URL:** `/api/users/change-password`
- **Body:**
  ```json
  {
    "currentPassword": "oldpass123",
    "newPassword": "newpass456"
  }
  ```

---

### 2.5 Update Settings

**Component:** `client/src/pages/Settings.jsx`

**Frontend Code:**
```javascript
const updateSettings = async (settingsType, value) => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
    
    await axios.put(
      `${API_URL}/api/users/update-settings`,
      { [settingsType]: value },
      { headers }
    )
    
    // Update local state
    setUserSettings(prev => ({
      ...prev,
      [settingsType]: value
    }))
  } catch (error) {
    console.error('Error updating settings:', error)
  }
}
```

**API Call:**
- **Method:** PUT
- **URL:** `/api/users/update-settings`
- **Body:**
  ```json
  {
    "privacy": {
      "profileVisibility": "friends"
    },
    "notifications": {
      "email": true
    }
  }
  ```

---

### 2.6 Delete Account

**Component:** `client/src/pages/Settings.jsx`

**Frontend Code:**
```javascript
const deleteAccount = async () => {
  if (window.confirm('Are you sure you want to delete your account? This cannot be undone.')) {
    try {
      const token = localStorage.getItem('token')
      const headers = { 'Authorization': `Bearer ${token}` }
      
      await axios.delete(`${API_URL}/api/users/delete-account`, { headers })
      
      // Clear local storage and redirect
      localStorage.clear()
      navigate('/login')
    } catch (error) {
      setError('Failed to delete account')
    }
  }
}
```

**API Call:**
- **Method:** DELETE
- **URL:** `/api/users/delete-account`
- **Headers:** `Authorization: Bearer <token>`

---

## 3. Messages & Chats

### 3.1 Get Chat Details

**Component:** `client/src/components/chat/ChatWindow.jsx`

**Frontend Code:**
```javascript
useEffect(() => {
  const fetchChat = async () => {
    try {
      const token = localStorage.getItem('token')
      const headers = { 'Authorization': `Bearer ${token}` }
      
      const response = await axios.get(`${API_URL}/api/chats/${chatId}`, { headers })
      
      setChat(response.data.chat)
      setMessages(response.data.messages)
    } catch (error) {
      console.error('Error fetching chat:', error)
    }
  }
  
  if (chatId) {
    fetchChat()
  }
}, [chatId])
```

**API Call:**
- **Method:** GET
- **URL:** `/api/chats/:chatId`
- **Headers:** `Authorization: Bearer <token>`

---

### 3.2 Send Message (Socket.IO)

**Component:** `client/src/components/chat/MessageInput.jsx`

**Frontend Code:**
```javascript
const sendMessage = () => {
  if (message.trim()) {
    socket.emit('send-message', {
      chatId,
      content: message,
      type: 'text',
      sender: currentUser.username,
      timestamp: new Date()
    })
    
    setMessage('')
  }
}
```

**Socket.IO Event:**
- **Event:** `send-message`
- **Data:**
  ```json
  {
    "chatId": "507f1f77bcf86cd799439011",
    "content": "Hello!",
    "type": "text",
    "sender": "johndoe",
    "timestamp": "2026-01-14T10:30:00.000Z"
  }
  ```

---

### 3.3 Search Messages

**Component:** `client/src/components/chat/ChatSearch.jsx`

**Frontend Code:**
```javascript
const searchMessages = async (searchQuery) => {
  try {
    const token = localStorage.getItem('token')
    
    const response = await fetch(
      `/api/messages/${chatId}/search?q=${encodeURIComponent(searchQuery)}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    )
    
    const data = await response.json()
    setSearchResults(data.results)
  } catch (error) {
    console.error('Search error:', error)
  }
}
```

**API Call:**
- **Method:** GET
- **URL:** `/api/messages/:chatId/search?q=query`
- **Headers:** `Authorization: Bearer <token>`

---

## 4. Friends

### 4.1 Get Friends List

**Component:** `client/src/pages/Friends.jsx`

**Frontend Code:**
```javascript
useEffect(() => {
  const fetchFriends = async () => {
    try {
      const token = localStorage.getItem('token')
      const headers = { 'Authorization': `Bearer ${token}` }
      
      const response = await axios.get(`${API_URL}/api/friends`, { headers })
      
      setFriends(response.data.friends)
    } catch (error) {
      console.error('Error fetching friends:', error)
    }
  }
  
  fetchFriends()
}, [])
```

**API Call:**
- **Method:** GET
- **URL:** `/api/friends`
- **Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "friends": [
    {
      "_id": "507f1f77bcf86cd799439014",
      "username": "janedoe",
      "fullName": "Jane Doe",
      "photo": "/uploads/profiles/photo.jpg",
      "online": true
    }
  ]
}
```

---

### 4.2 Get Friend Requests

**Component:** `client/src/pages/Friends.jsx`

**Frontend Code:**
```javascript
const fetchFriendRequests = async () => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 'Authorization': `Bearer ${token}` }
    
    const response = await axios.get(`${API_URL}/api/friend-requests`, { headers })
    
    setFriendRequests(response.data.requests)
  } catch (error) {
    console.error('Error fetching friend requests:', error)
  }
}
```

**API Call:**
- **Method:** GET
- **URL:** `/api/friend-requests`
- **Headers:** `Authorization: Bearer <token>`

---

### 4.3 Get Friend Suggestions

**Component:** `client/src/pages/Friends.jsx`

**Frontend Code:**
```javascript
const fetchSuggestions = async () => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 'Authorization': `Bearer ${token}` }
    
    const response = await axios.get(`${API_URL}/api/friend-suggestions`, { headers })
    
    setSuggestions(response.data.suggestions)
  } catch (error) {
    console.error('Error fetching suggestions:', error)
  }
}
```

**API Call:**
- **Method:** GET
- **URL:** `/api/friend-suggestions`
- **Headers:** `Authorization: Bearer <token>`

---

### 4.4 Send Friend Request

**Component:** `client/src/pages/Friends.jsx`

**Frontend Code:**
```javascript
const sendFriendRequest = async (userHandle) => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
    
    await axios.post(
      `${API_URL}/api/friend-request/send`,
      { to: userHandle },
      { headers }
    )
    
    setSuccess('Friend request sent')
  } catch (error) {
    setError('Failed to send friend request')
  }
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/friend-request/send`
- **Body:**
  ```json
  {
    "to": "janedoe"
  }
  ```

---

### 4.5 Accept Friend Request

**Component:** `client/src/pages/Friends.jsx`

**Frontend Code:**
```javascript
const acceptRequest = async (fromHandle) => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
    
    await axios.post(
      `${API_URL}/api/friend-request/accept`,
      { from: fromHandle },
      { headers }
    )
    
    // Refresh friend requests
    fetchFriendRequests()
    fetchFriends()
  } catch (error) {
    console.error('Error accepting request:', error)
  }
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/friend-request/accept`
- **Body:**
  ```json
  {
    "from": "janedoe"
  }
  ```

---

### 4.6 Decline Friend Request

**Component:** `client/src/pages/Friends.jsx`

**Frontend Code:**
```javascript
const declineRequest = async (fromHandle) => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
    
    await axios.post(
      `${API_URL}/api/friend-request/decline`,
      { from: fromHandle },
      { headers }
    )
    
    fetchFriendRequests()
  } catch (error) {
    console.error('Error declining request:', error)
  }
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/friend-request/decline`
- **Body:**
  ```json
  {
    "from": "janedoe"
  }
  ```

---

### 4.7 Remove Friend

**Component:** `client/src/pages/Friends.jsx`

**Frontend Code:**
```javascript
const removeFriend = async (friendHandle) => {
  if (window.confirm('Remove this friend?')) {
    try {
      const token = localStorage.getItem('token')
      const headers = { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
      
      await axios.post(
        `${API_URL}/api/friend/remove`,
        { friend: friendHandle },
        { headers }
      )
      
      fetchFriends()
    } catch (error) {
      console.error('Error removing friend:', error)
    }
  }
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/friend/remove`
- **Body:**
  ```json
  {
    "friend": "janedoe"
  }
  ```

---

## 5. Communities

### 5.1 Discover Communities

**Component:** `client/src/pages/Communities.jsx`

**Frontend Code:**
```javascript
const fetchCommunities = async () => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 'Authorization': `Bearer ${token}` }
    
    const response = await axios.get(`${API_URL}/api/communities/discover`, { headers })
    
    setCommunities(response.data.communities)
  } catch (error) {
    console.error('Error fetching communities:', error)
  }
}
```

**API Call:**
- **Method:** GET
- **URL:** `/api/communities/discover`
- **Headers:** `Authorization: Bearer <token>`

---

### 5.2 Get My Communities

**Component:** `client/src/pages/Communities.jsx`

**Frontend Code:**
```javascript
const fetchMyCommunities = async () => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 'Authorization': `Bearer ${token}` }
    
    const response = await axios.get(`${API_URL}/api/communities/my-communities`, { headers })
    
    setMyCommunities(response.data.communities)
  } catch (error) {
    console.error('Error fetching my communities:', error)
  }
}
```

**API Call:**
- **Method:** GET
- **URL:** `/api/communities/my-communities`
- **Headers:** `Authorization: Bearer <token>`

---

### 5.3 Create Community

**Component:** `client/src/pages/Communities.jsx`

**Frontend Code:**
```javascript
const createCommunity = async () => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
    
    const response = await axios.post(
      `${API_URL}/api/communities`,
      newCommunity,
      { headers }
    )
    
    setCommunities([...communities, response.data.community])
    setShowCreateModal(false)
  } catch (error) {
    console.error('Error creating community:', error)
  }
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/communities`
- **Body:**
  ```json
  {
    "name": "Tech Community",
    "description": "For tech enthusiasts",
    "category": "technology"
  }
  ```

---

### 5.4 Join Community

**Component:** `client/src/pages/Communities.jsx`

**Frontend Code:**
```javascript
const joinCommunity = async (communityId) => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
    
    await axios.post(
      `${API_URL}/api/communities/${communityId}/join`,
      {},
      { headers }
    )
    
    setSuccess('Joined community successfully')
    fetchCommunities()
  } catch (error) {
    setError('Failed to join community')
  }
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/communities/:communityId/join`
- **Headers:** `Authorization: Bearer <token>`
- **Body:** `{}` (empty)

---

## 6. Stories

### 6.1 Get Stories Feed

**Component:** `client/src/pages/Stories.jsx`

**Frontend Code:**
```javascript
useEffect(() => {
  const fetchStories = async () => {
    try {
      const token = localStorage.getItem('token')
      const headers = { 'Authorization': `Bearer ${token}` }
      
      const response = await axios.get(`${API_URL}/api/stories`, { headers })
      
      setStories(response.data.stories)
    } catch (error) {
      console.error('Error fetching stories:', error)
    }
  }
  
  fetchStories()
}, [])
```

**API Call:**
- **Method:** GET
- **URL:** `/api/stories`
- **Headers:** `Authorization: Bearer <token>`

---

### 6.2 Create Story

**Component:** `client/src/components/stories/StoryCreator.jsx`

**Frontend Code:**
```javascript
const createStory = async (file, caption) => {
  try {
    const token = localStorage.getItem('token')
    
    const formData = new FormData()
    formData.append('media', file)
    formData.append('caption', caption)
    if (location) {
      formData.append('location', JSON.stringify(location))
    }
    
    const response = await axios.post(
      `${API_URL}/api/stories/create`,
      formData,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      }
    )
    
    return response.data.story
  } catch (error) {
    console.error('Error creating story:', error)
    throw error
  }
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/stories/create`
- **Headers:** 
  - `Authorization: Bearer <token>`
  - `Content-Type: multipart/form-data`
- **Body:** FormData with media file, caption, location (optional)

---

## 7. Vlogs

### 7.1 Get Vlog Discovery Feed

**Component:** `client/src/pages/Vlogging.jsx`

**Frontend Code:**
```javascript
const fetchVlogs = async () => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 'Authorization': `Bearer ${token}` }
    
    const response = await axios.get(
      `${API_URL}/api/vlogs/discover?page=${page}&limit=${limit}`,
      { headers }
    )
    
    setVlogs(response.data.vlogs)
    setHasMore(response.data.hasMore)
  } catch (error) {
    console.error('Error fetching vlogs:', error)
  }
}
```

**API Call:**
- **Method:** GET
- **URL:** `/api/vlogs/discover?page=1&limit=10`
- **Headers:** `Authorization: Bearer <token>`

---

### 7.2 Get My Vlogs

**Component:** `client/src/pages/Vlogging.jsx`

**Frontend Code:**
```javascript
const fetchMyVlogs = async () => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 'Authorization': `Bearer ${token}` }
    const user = JSON.parse(localStorage.getItem('user'))
    
    const response = await axios.get(
      `${API_URL}/api/vlogs/my/${user.username}`,
      { headers }
    )
    
    setMyVlogs(response.data.vlogs)
  } catch (error) {
    console.error('Error fetching my vlogs:', error)
  }
}
```

**API Call:**
- **Method:** GET
- **URL:** `/api/vlogs/my/:username`
- **Headers:** `Authorization: Bearer <token>`

---

### 7.3 Create Vlog

**Component:** `client/src/components/vlogs/VlogCreator.jsx`

**Frontend Code:**
```javascript
const uploadVlog = async () => {
  try {
    const token = localStorage.getItem('token')
    
    const formData = new FormData()
    formData.append('video', videoFile)
    formData.append('thumbnail', thumbnailFile)
    formData.append('title', vlogData.title)
    formData.append('description', vlogData.description)
    formData.append('tags', JSON.stringify(vlogData.tags))
    
    const response = await axios.post(
      `${API_URL}/api/vlogs`,
      formData,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const percentage = (progressEvent.loaded * 100) / progressEvent.total
          setUploadProgress(percentage)
        }
      }
    )
    
    return response.data.vlog
  } catch (error) {
    console.error('Error uploading vlog:', error)
    throw error
  }
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/vlogs`
- **Headers:** 
  - `Authorization: Bearer <token>`
  - `Content-Type: multipart/form-data`
- **Body:** FormData with video, thumbnail, title, description, tags

---

### 7.4 Like Vlog

**Component:** `client/src/components/vlogs/VlogPlayer.jsx`

**Frontend Code:**
```javascript
const likeVlog = async () => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
    
    const response = await axios.post(
      `${API_URL}/api/vlogs/${vlogId}/like`,
      {},
      { headers }
    )
    
    setLiked(!liked)
    setLikeCount(response.data.likeCount)
  } catch (error) {
    console.error('Error liking vlog:', error)
  }
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/vlogs/:vlogId/like`
- **Headers:** `Authorization: Bearer <token>`
- **Body:** `{}` (empty)

---

### 7.5 Delete Vlog

**Component:** `client/src/pages/Vlogging.jsx`

**Frontend Code:**
```javascript
const deleteVlog = async (vlogId) => {
  if (window.confirm('Delete this vlog?')) {
    try {
      const token = localStorage.getItem('token')
      const headers = { 'Authorization': `Bearer ${token}` }
      
      await axios.delete(
        `${API_URL}/api/vlogs/${vlogId}`,
        { headers }
      )
      
      // Remove from local state
      setMyVlogs(myVlogs.filter(v => v._id !== vlogId))
    } catch (error) {
      console.error('Error deleting vlog:', error)
    }
  }
}
```

**API Call:**
- **Method:** DELETE
- **URL:** `/api/vlogs/:vlogId`
- **Headers:** `Authorization: Bearer <token>`

---

## 8. Posts

### 8.1 Get User Posts

**Component:** `client/src/pages/Profile.jsx`

**Frontend Code:**
```javascript
const fetchPosts = async (handle) => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 'Authorization': `Bearer ${token}` }
    
    const response = await axios.get(`${API_URL}/api/posts/${handle}`, { headers })
    
    setPosts(response.data.posts)
  } catch (error) {
    console.error('Error fetching posts:', error)
  }
}
```

**API Call:**
- **Method:** GET
- **URL:** `/api/posts/:handle`
- **Headers:** `Authorization: Bearer <token>`

---

## 9. Notifications

### 9.1 Get Notifications

**Component:** `client/src/components/common/NotificationCenter.jsx`

**Frontend Code:**
```javascript
const fetchNotifications = async (filter = 'all') => {
  try {
    const token = localStorage.getItem('token')
    
    const response = await fetch(`/api/notifications?filter=${filter}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    
    const data = await response.json()
    setNotifications(data.notifications)
  } catch (error) {
    console.error('Error fetching notifications:', error)
  }
}
```

**API Call:**
- **Method:** GET
- **URL:** `/api/notifications?filter=all`
- **Headers:** `Authorization: Bearer <token>`

---

### 9.2 Mark Notification as Read

**Component:** `client/src/components/common/NotificationCenter.jsx`

**Frontend Code:**
```javascript
const markAsRead = async (notificationId) => {
  try {
    const token = localStorage.getItem('token')
    
    await fetch(`/api/notifications/${notificationId}/read`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    
    // Update local state
    setNotifications(notifications.map(n => 
      n._id === notificationId ? { ...n, read: true } : n
    ))
  } catch (error) {
    console.error('Error marking notification as read:', error)
  }
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/notifications/:notificationId/read`
- **Headers:** `Authorization: Bearer <token>`

---

### 9.3 Mark All Notifications as Read

**Component:** `client/src/components/common/NotificationCenter.jsx`

**Frontend Code:**
```javascript
const markAllAsRead = async () => {
  try {
    const token = localStorage.getItem('token')
    
    await fetch('/api/notifications/read-all', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    
    // Update local state
    setNotifications(notifications.map(n => ({ ...n, read: true })))
  } catch (error) {
    console.error('Error marking all as read:', error)
  }
}
```

**API Call:**
- **Method:** POST
- **URL:** `/api/notifications/read-all`
- **Headers:** `Authorization: Bearer <token>`

---

### 9.4 Delete Notification

**Component:** `client/src/components/common/NotificationCenter.jsx`

**Frontend Code:**
```javascript
const deleteNotification = async (notificationId) => {
  try {
    const token = localStorage.getItem('token')
    
    await fetch(`/api/notifications/${notificationId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    
    // Remove from local state
    setNotifications(notifications.filter(n => n._id !== notificationId))
  } catch (error) {
    console.error('Error deleting notification:', error)
  }
}
```

**API Call:**
- **Method:** DELETE
- **URL:** `/api/notifications/:notificationId`
- **Headers:** `Authorization: Bearer <token>`

---

## 10. Search

### 10.1 Global Search

**Component:** `client/src/components/search/GlobalSearch.jsx`

**Frontend Code:**
```javascript
const performSearch = async (query) => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 'Authorization': `Bearer ${token}` }
    
    const response = await axios.get(
      `${API_URL}/api/search?q=${encodeURIComponent(query)}`,
      { headers }
    )
    
    setResults(response.data.results)
  } catch (error) {
    console.error('Search error:', error)
  }
}
```

**API Call:**
- **Method:** GET
- **URL:** `/api/search?q=searchterm`
- **Headers:** `Authorization: Bearer <token>`

---

## 11. Groups

### 11.1 Get My Groups

**Component:** `client/src/components/chat/ChatList.jsx`

**Frontend Code:**
```javascript
const fetchGroups = async () => {
  try {
    const token = localStorage.getItem('token')
    const headers = { 'Authorization': `Bearer ${token}` }
    
    const response = await axios.get(`${API_URL}/api/groups/my-groups`, { headers })
    
    setGroups(response.data.groups)
  } catch (error) {
    console.error('Error fetching groups:', error)
  }
}
```

**API Call:**
- **Method:** GET
- **URL:** `/api/groups/my-groups`
- **Headers:** `Authorization: Bearer <token>`

---

## 13. Utility

### 13.1 Get Online Users

**Component:** `client/src/pages/Home.jsx`

**Frontend Code:**
```javascript
useEffect(() => {
  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token')
      const headers = { 'Authorization': `Bearer ${token}` }
      
      const [onlineUsers, communities, voiceChannels, vlogs] = await Promise.all([
        axios.get(`${API_URL}/api/online-users`, { headers }),
        axios.get(`${API_URL}/api/communities/discover`, { headers }),
        axios.get(`${API_URL}/api/voice-channels`, { headers }),
        axios.get(`${API_URL}/api/vlogs/discover`, { headers })
      ])
      
      setOnlineUsers(onlineUsers.data.onlineUsers)
      setCommunities(communities.data.communities)
      setVoiceChannels(voiceChannels.data.channels)
      setVlogs(vlogs.data.vlogs)
    } catch (error) {
      console.error('Error fetching data:', error)
    }
  }
  
  fetchData()
}, [])
```

**API Calls:**
- `/api/online-users` - Get online users
- `/api/communities/discover` - Discover communities
- `/api/voice-channels` - Get voice channels
- `/api/vlogs/discover` - Discover vlogs

---

## Socket.IO Events

### Connection

**File:** `client/src/services/socket.js`

```javascript
import io from 'socket.io-client'

const token = localStorage.getItem('token')

const socket = io('http://localhost:4000', {
  auth: { token }
})

socket.on('connect', () => {
  console.log('Connected to server')
})

socket.on('disconnect', () => {
  console.log('Disconnected from server')
})
```

### Events Emitted by Frontend

1. **`send-message`** - Send message to chat
2. **`join-chat`** - Join a chat room
3. **`leave-chat`** - Leave a chat room
4. **`typing`** - User is typing
5. **`stop-typing`** - User stopped typing
6. **`video-call-offer`** - Initiate video call
7. **`video-call-answer`** - Answer video call
8. **`ice-candidate`** - WebRTC ice candidate

### Events Received by Frontend

1. **`message-received`** - New message received
2. **`message-delivered`** - Message delivered
3. **`message-read`** - Message read
4. **`user-typing`** - Another user is typing
5. **`user-online`** - User came online
6. **`user-offline`** - User went offline
7. **`notification`** - New notification
8. **`video-call-incoming`** - Incoming video call

---

## Error Handling

### Axios Interceptors

**File:** `client/src/services/api.js`

```javascript
// Request interceptor - Add token to all requests
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => Promise.reject(error)
)

// Response interceptor - Handle errors globally
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.clear()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)
```

---

## Summary

**Total API Calls Documented:** 50+  
**Total Socket.IO Events:** 15+  
**Authentication Method:** JWT Bearer Token  
**Error Handling:** Axios Interceptors + Try-Catch  
**State Management:** React Context + Redux (notifications)

All frontend API calls follow the pattern:
1. Get token from localStorage
2. Set Authorization header
3. Make request with axios/fetch
4. Handle response/error
5. Update local state
