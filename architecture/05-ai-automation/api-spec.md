# AI & Automation - API Specification

## Base URL

```
Production: https://websocket-chat-app-x7xr.onrender.com/api
Development: http://localhost:5000/api
```

## Authentication

All endpoints require JWT authentication via Bearer token:

```
Authorization: Bearer <jwt_token>
```

## AI Chatbot Endpoints

### Create Chatbot

```http
POST /api/ai/chatbots
```

**Request Body:**
```json
{
  "name": "Support Bot",
  "handle": "support_bot",
  "description": "Automated customer support assistant",
  "personality": "friendly and helpful",
  "model": "gpt-3.5-turbo",
  "temperature": 0.7,
  "knowledgeBase": [
    {
      "question": "How do I reset my password?",
      "answer": "Click on 'Forgot Password' on the login page...",
      "category": "account",
      "keywords": ["password", "reset", "forgot"]
    }
  ],
  "escalationRules": {
    "enabled": true,
    "lowConfidenceThreshold": 0.5,
    "keywords": ["billing", "refund", "cancel"]
  }
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "Support Bot",
    "handle": "support_bot",
    "description": "Automated customer support assistant",
    "personality": "friendly and helpful",
    "model": "gpt-3.5-turbo",
    "temperature": 0.7,
    "isActive": true,
    "totalInteractions": 0,
    "successRate": 0,
    "createdAt": "2025-01-29T10:00:00.000Z"
  }
}
```

**Errors:**
- `400` - Validation error
- `401` - Unauthorized
- `403` - Bot limit reached for tier

---

### List Chatbots

```http
GET /api/ai/chatbots
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "name": "Support Bot",
      "handle": "support_bot",
      "avatar": "https://example.com/bot.jpg",
      "isActive": true,
      "totalInteractions": 1250,
      "successRate": 87.5,
      "avgConfidence": 0.82,
      "lastActiveAt": "2025-01-29T09:00:00.000Z"
    }
  ]
}
```

---

### Get Chatbot

```http
GET /api/ai/chatbots/:id
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "Support Bot",
    "handle": "support_bot",
    "description": "Automated customer support assistant",
    "personality": "friendly and helpful",
    "model": "gpt-3.5-turbo",
    "knowledgeBase": [...],
    "escalationRules": {...},
    "stats": {
      "totalInteractions": 1250,
      "successRate": 87.5,
      "escalationRate": 12.5,
      "satisfactionRate": 92.3,
      "avgResponseTime": 1250
    }
  }
}
```

---

### Update Chatbot

```http
PATCH /api/ai/chatbots/:id
```

**Request Body:**
```json
{
  "name": "Support Bot Pro",
  "personality": "professional and efficient",
  "temperature": 0.5
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "Support Bot Pro",
    "personality": "professional and efficient",
    "temperature": 0.5,
    "updatedAt": "2025-01-29T11:00:00.000Z"
  }
}
```

---

### Delete Chatbot

```http
DELETE /api/ai/chatbots/:id
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Chatbot deleted successfully"
}
```

---

### Train Chatbot

```http
POST /api/ai/chatbots/:id/train
```

**Request Body:**
```json
{
  "trainingData": [
    {
      "input": "What are your business hours?",
      "output": "We're open Monday-Friday, 9 AM to 5 PM EST."
    },
    {
      "input": "Do you offer refunds?",
      "output": "Yes, we offer a 30-day money-back guarantee."
    }
  ]
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Training data added successfully",
  "data": {
    "trainingDataCount": 25
  }
}
```

---

### Chat with Bot

```http
POST /api/ai/chatbots/:id/chat
```

**Request Body:**
```json
{
  "message": "How do I reset my password?",
  "sessionId": "session_123",
  "context": [
    {
      "role": "user",
      "content": "Hello"
    },
    {
      "role": "assistant",
      "content": "Hi! How can I help you today?"
    }
  ]
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "response": "To reset your password, click on 'Forgot Password' on the login page...",
    "confidence": 0.92,
    "responseTime": 1250,
    "wasEscalated": false,
    "interactionId": "65a1b2c3d4e5f6g7h8i9j0k2"
  }
}
```

---

### Get Bot Analytics

```http
GET /api/ai/chatbots/:id/analytics
```

**Query Parameters:**
- `timeRange` - `7d`, `30d`, `90d`, `all` (default: `30d`)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "overview": {
      "totalInteractions": 1250,
      "successRate": 87.5,
      "escalationRate": 12.5,
      "avgConfidence": 0.82,
      "avgResponseTime": 1250,
      "satisfactionRate": 92.3
    },
    "interactionsByDay": [
      { "date": "2025-01-22", "count": 45 },
      { "date": "2025-01-23", "count": 52 }
    ],
    "topIntents": [
      { "intent": "password_reset", "count": 125 },
      { "intent": "billing_question", "count": 98 }
    ],
    "escalationReasons": {
      "low_confidence": 85,
      "keyword_match": 45,
      "user_request": 25
    }
  }
}
```

---

## Smart Replies Endpoints

### Generate Smart Replies

```http
POST /api/ai/smart-replies
```

**Request Body:**
```json
{
  "message": "Are you free for lunch tomorrow?",
  "context": [
    {
      "role": "user",
      "content": "Hey, how are you?"
    },
    {
      "role": "assistant",
      "content": "I'm good, thanks!"
    }
  ],
  "tone": "casual",
  "count": 3
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "suggestions": [
      {
        "text": "Yes, what time works for you?",
        "confidence": 0.95,
        "tone": "casual"
      },
      {
        "text": "Sorry, I'm busy tomorrow. How about Friday?",
        "confidence": 0.92,
        "tone": "casual"
      },
      {
        "text": "Let me check my calendar and get back to you",
        "confidence": 0.88,
        "tone": "casual"
      }
    ],
    "processingTime": 850
  }
}
```

---

### Mark Reply as Used

```http
POST /api/ai/smart-replies/:id/use
```

**Request Body:**
```json
{
  "suggestionIndex": 0
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Reply marked as used"
}
```

---

## Translation Endpoints

### Translate Text

```http
POST /api/ai/translate
```

**Request Body:**
```json
{
  "text": "Hello, how are you?",
  "targetLanguage": "es",
  "sourceLanguage": "en"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "originalText": "Hello, how are you?",
    "translatedText": "Hola, ¿cómo estás?",
    "sourceLanguage": "en",
    "targetLanguage": "es",
    "confidence": 0.98,
    "provider": "google",
    "cacheHit": false
  }
}
```

---

### Translate Message

```http
POST /api/ai/translate/message/:messageId
```

**Request Body:**
```json
{
  "targetLanguage": "es"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "messageId": "65a1b2c3d4e5f6g7h8i9j0k1",
    "originalText": "Hello, how are you?",
    "translatedText": "Hola, ¿cómo estás?",
    "targetLanguage": "es"
  }
}
```

---

### Get Supported Languages

```http
GET /api/ai/languages
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    { "code": "en", "name": "English" },
    { "code": "es", "name": "Spanish" },
    { "code": "fr", "name": "French" },
    { "code": "de", "name": "German" },
    { "code": "zh", "name": "Chinese" },
    { "code": "ja", "name": "Japanese" }
  ]
}
```

---

### Detect Language

```http
POST /api/ai/detect-language
```

**Request Body:**
```json
{
  "text": "Bonjour, comment allez-vous?"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "language": "fr",
    "confidence": 0.99
  }
}
```

---

## Content Moderation Endpoints

### Moderate Content

```http
POST /api/ai/moderate
```

**Request Body:**
```json
{
  "content": "This is a test message",
  "type": "text"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "flagged": false,
    "categories": {
      "hate": false,
      "harassment": false,
      "self-harm": false,
      "sexual": false,
      "violence": false,
      "spam": false
    },
    "scores": {
      "hate": 0.001,
      "harassment": 0.002,
      "self-harm": 0.000,
      "sexual": 0.001,
      "violence": 0.001,
      "spam": 0.005
    },
    "action": "allow"
  }
}
```

---

### Moderate Image

```http
POST /api/ai/moderate/image
```

**Request Body:**
```json
{
  "imageUrl": "https://example.com/image.jpg"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "flagged": false,
    "labels": [
      { "name": "Person", "confidence": 0.99 },
      { "name": "Smile", "confidence": 0.95 }
    ],
    "moderationLabels": [],
    "action": "allow"
  }
}
```

---

## Transcription Endpoints

### Transcribe Audio

```http
POST /api/ai/transcribe
```

**Request Body (multipart/form-data):**
```
audio: <audio file>
language: en (optional)
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "text": "Hello, this is a test transcription.",
    "language": "en",
    "duration": 5.2,
    "confidence": 0.95,
    "words": [
      { "word": "Hello", "start": 0.0, "end": 0.5 },
      { "word": "this", "start": 0.6, "end": 0.8 }
    ]
  }
}
```

---

## Summarization Endpoints

### Summarize Conversation

```http
POST /api/ai/summarize
```

**Request Body:**
```json
{
  "messages": [
    {
      "sender": "John",
      "content": "We need to discuss the project timeline",
      "timestamp": "2025-01-29T10:00:00Z"
    },
    {
      "sender": "Jane",
      "content": "I agree. Let's aim for end of Q2",
      "timestamp": "2025-01-29T10:01:00Z"
    }
  ],
  "type": "meeting"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "summary": "Team discussed project timeline and agreed to target end of Q2 for completion.",
    "keyPoints": [
      "Project timeline discussion",
      "Target: End of Q2"
    ],
    "actionItems": [
      "Finalize project plan by next week"
    ],
    "participants": ["John", "Jane"],
    "duration": "5 minutes"
  }
}
```

---

## Sentiment Analysis Endpoints

### Analyze Sentiment

```http
POST /api/ai/sentiment
```

**Request Body:**
```json
{
  "text": "I love this product! It's amazing!"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "sentiment": "positive",
    "score": 0.95,
    "magnitude": 0.8,
    "emotions": {
      "joy": 0.9,
      "anger": 0.0,
      "sadness": 0.0,
      "fear": 0.0,
      "surprise": 0.1
    }
  }
}
```

---

## Usage & Analytics Endpoints

### Get AI Usage

```http
GET /api/ai/usage
```

**Query Parameters:**
- `timeRange` - `7d`, `30d`, `90d` (default: `30d`)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "smartReplies": {
      "generated": 150,
      "used": 85,
      "usageRate": 56.7
    },
    "translations": {
      "count": 250,
      "characters": 12500,
      "languages": ["es", "fr", "de"]
    },
    "botInteractions": {
      "count": 450,
      "successRate": 87.5
    },
    "transcriptions": {
      "count": 25,
      "minutes": 125
    },
    "limits": {
      "smartReplies": { "used": 85, "limit": 100 },
      "translations": { "used": 250, "limit": 500 },
      "botInteractions": { "used": 450, "limit": 1000 }
    }
  }
}
```

---

## WebSocket Events

### Client → Server

#### Request Smart Reply

```javascript
socket.emit('ai:smart_reply:request', {
  message: 'Are you free for lunch?',
  context: [...]
});
```

#### Request Translation

```javascript
socket.emit('ai:translate:request', {
  text: 'Hello',
  targetLanguage: 'es'
});
```

### Server → Client

#### Smart Reply Generated

```javascript
socket.on('ai:smart_reply:generated', (data) => {
  // data = { suggestions: [...], processingTime: 850 }
});
```

#### Translation Complete

```javascript
socket.on('ai:translate:complete', (data) => {
  // data = { translatedText: '...', targetLanguage: 'es' }
});
```

#### Bot Response

```javascript
socket.on('ai:bot:response', (data) => {
  // data = { botId, response, confidence }
});
```

---

## Rate Limits

| Endpoint | Free | Pro | Business |
|----------|------|-----|----------|
| Smart Replies | 10/day | 100/day | Unlimited |
| Translations | 10/day | 50/day | Unlimited |
| Bot Interactions | 20/day | 200/day | Unlimited |
| Transcriptions | 0 | 30 min/day | Unlimited |
| Moderation | 100/day | 1000/day | Unlimited |

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": {
    "code": "AI_LIMIT_EXCEEDED",
    "message": "Daily smart reply limit reached. Upgrade to Pro for more.",
    "details": {
      "used": 10,
      "limit": 10,
      "resetAt": "2025-01-30T00:00:00Z"
    }
  }
}
```

### Error Codes

- `AI_LIMIT_EXCEEDED` - Usage limit reached
- `AI_SERVICE_ERROR` - External AI service error
- `INVALID_LANGUAGE` - Unsupported language
- `CONTENT_TOO_LONG` - Text exceeds maximum length
- `MODERATION_FLAGGED` - Content flagged by moderation
- `INSUFFICIENT_CONFIDENCE` - AI confidence too low

---

**Next Steps**: Review [Cost Optimization](./cost-optimization.md) for managing AI costs
