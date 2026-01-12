# Visual Diagrams - WebSocket Chat Application

System architecture and data flow diagrams for the WebSocket Chat application.

## Table of Contents

1. [System Architecture](#system-architecture)
2. [Real-Time Communication Flow](#real-time-communication-flow)
3. [Authentication Flow](#authentication-flow)
4. [Message Delivery Flow](#message-delivery-flow)
5. [File Upload Flow](#file-upload-flow)
6. [Database Schema](#database-schema)
7. [Deployment Architecture](#deployment-architecture)

---

## System Architecture

### High-Level System Overview

```mermaid
graph TB
    subgraph "Client Layer"
        WebApp[Web Application<br/>React + Redux]
        Mobile[Mobile Browser<br/>React Responsive]
    end
    
    subgraph "Load Balancer"
        LB[Nginx / Cloudflare]
    end
    
    subgraph "Application Layer"
        API1[Node.js Server 1<br/>Express + Socket.IO]
        API2[Node.js Server 2<br/>Express + Socket.IO]
        API3[Node.js Server N<br/>Express + Socket.IO]
    end
    
    subgraph "Data Layer"
        MongoDB[(MongoDB<br/>Primary Database)]
        Redis[(Redis<br/>Cache + Sessions)]
        S3[(S3/Local<br/>File Storage)]
    end
    
    WebApp --> LB
    Mobile --> LB
    LB --> API1
    LB --> API2
    LB --> API3
    API1 --> MongoDB
    API2 --> MongoDB
    API3 --> MongoDB
    API1 --> Redis
    API2 --> Redis
    API3 --> Redis
    API1 --> S3
    API2 --> S3
    API3 --> S3
```

### Component Architecture

```mermaid
graph LR
    subgraph "Frontend"
        Components[React Components]
        Store[Redux Store]
        API_Client[API Client]
        Socket_Client[Socket.IO Client]
    end
    
    subgraph "Backend"
        Routes[API Routes]
        Controllers[Controllers]
        Services[Business Services]
        Models[Database Models]
        SocketIO[Socket.IO Server]
    end
    
    Components --> Store
    Store --> API_Client
    Store --> Socket_Client
    API_Client --> Routes
    Socket_Client --> SocketIO
    Routes --> Controllers
    Controllers --> Services
    Services --> Models
    Models --> DB[(Database)]
    SocketIO --> Services
```

---

## Real-Time Communication Flow

### WebSocket Connection & Events

```mermaid
sequenceDiagram
    participant Client
    participant Server
    participant Redis
    participant DB
    
    Client->>Server: Connect + JWT Token
    Server->>Server: Verify JWT
    Server->>Client: Connection Established
    
    Client->>Server: Join Chat Room (chatId)
    Server->>Server: Verify User Access
    Server->>Redis: Add User to Room
    Server->>Client: Room Joined
    
    Client->>Server: Send Message
    Server->>DB: Save Message
    DB-->>Server: Message Saved
    Server->>Redis: Broadcast to Room
    Redis-->>Server: Confirmed
    Server->>Client: Message Sent (Sender)
    Server->>Client: New Message (Recipients)
    
    Client->>Server: Typing Indicator
    Server->>Client: User Typing (Others)
    
    Client->>Server: Disconnect
    Server->>Redis: Remove from Rooms
    Server->>Server: Cleanup
```

### Message Broadcasting

```mermaid
graph TD
    A[User A Sends Message] --> B{Socket.IO Server}
    B --> C[Save to Database]
    C --> D[Broadcast to Chat Room]
    D --> E[User B Receives]
    D --> F[User C Receives]
    D --> G[User D Receives]
    
    B --> H[Emit to Sender]
    H --> I[Delivery Confirmation]
    
    E --> J[Mark as Delivered]
    F --> J
    G --> J
    J --> K[Update Read Status]
```

---

## Authentication Flow

### User Registration & Login

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant DB
    participant Email
    
    User->>Frontend: Enter Credentials
    Frontend->>API: POST /api/auth/register
    API->>API: Validate Input
    API->>DB: Check Email Exists
    
    alt Email Exists
        API-->>Frontend: 400 Email Already Exists
        Frontend-->>User: Show Error
    else New User
        API->>API: Hash Password (bcrypt)
        API->>DB: Create User
        API->>API: Generate JWT Tokens
        API->>Email: Send Verification Email
        API-->>Frontend: 201 User Created + Tokens
        Frontend->>Frontend: Store Tokens
        Frontend-->>User: Redirect to App
    end
```

### Token Refresh Flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant Redis
    
    Client->>API: API Request + Access Token
    API->>API: Verify Token
    
    alt Token Valid
        API-->>Client: 200 Response
    else Token Expired
        API-->>Client: 401 Unauthorized
        Client->>API: POST /api/auth/refresh + Refresh Token
        API->>API: Verify Refresh Token
        API->>Redis: Check Blacklist
        
        alt Valid Refresh Token
            API->>API: Generate New Access Token
            API->>API: Generate New Refresh Token
            API->>Redis: Blacklist Old Refresh Token
            API-->>Client: New Tokens
            Client->>API: Retry with New Access Token
            API-->>Client: 200 Response
        else Invalid
            API-->>Client: 401 Login Required
            Client-->>Client: Redirect to Login
        end
    end
```

---

## Message Delivery Flow

### Complete Message Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Composing: User Types
    Composing --> Validating: User Sends
    Validating --> Uploading: Has Attachment
    Validating --> Sending: Text Only
    Uploading --> Sending: Upload Complete
    Sending --> Sent: Server Receives
    Sent --> Delivered: Recipient Online
    Sent --> Queued: Recipient Offline
    Queued --> Delivered: Recipient Comes Online
    Delivered --> Read: Recipient Opens Chat
    Read --> [*]
    
    Validating --> Failed: Validation Error
    Uploading --> Failed: Upload Error
    Sending --> Failed: Network Error
    Failed --> [*]
```

### Message Processing Pipeline

```mermaid
graph LR
    A[Client Sends] --> B{Validate}
    B -->|Invalid| C[Return Error]
    B -->|Valid| D{Has Files?}
    D -->|Yes| E[Upload Files]
    D -->|No| F[Create Message]
    E --> F
    F --> G[Save to DB]
    G --> H{Save Success?}
    H -->|No| I[Rollback & Error]
    H -->|Yes| J[Broadcast via Socket]
    J --> K[Send Push Notification]
    J --> L[Update Chat Metadata]
    L --> M[Return Success]
```

---

## File Upload Flow

### Upload Process

```mermaid
sequenceDiagram
    participant User
    participant Client
    participant API
    participant Storage
    participant DB
    
    User->>Client: Select File
    Client->>Client: Validate (Size, Type)
    
    alt Invalid File
        Client-->>User: Show Error
    else Valid File
        Client->>API: POST /api/upload + File
        API->>API: Validate File
        API->>API: Generate Unique Filename
        
        alt S3 Storage
            API->>Storage: Upload to S3
            Storage-->>API: S3 URL
        else Local Storage
            API->>Storage: Save to /uploads
            Storage-->>API: Local Path
        end
        
        API->>DB: Save File Metadata
        API-->>Client: File URL
        Client->>Client: Attach to Message
        Client->>API: Send Message + File URL
        API->>DB: Save Message
        API-->>Client: Message Sent
        Client-->>User: Show Message with File
    end
```

---

## Database Schema

### Core Collections Relationships

```mermaid
erDiagram
    User ||--o{ Chat : participates
    User ||--o{ Message : sends
    User ||--o{ Story : creates
    User ||--o{ Notification : receives
    User }|--o{ User : follows
    
    Chat ||--o{ Message : contains
    Chat }|--|| User : belongsTo
    
    Message }|--|| User : from
    Message }|--|| Chat : inChat
    Message ||--o{ Reaction : has
    
    Story }|--|| User : createdBy
    Story ||--o{ StoryView : has
    
    Community ||--o{ User : hasMember
    Community ||--o{ Channel : has
    Channel ||--o{ Message : contains
    
    CallLog }|--|| User : caller
    CallLog }|--|| User : receiver
```

### User Collection Schema

```mermaid
classDiagram
    class User {
        +ObjectId _id
        +String email
        +String handle
        +String password
        +String name
        +String avatar
        +String bio
        +Date dateOfBirth
        +Array followers
        +Array following
        +Object settings
        +Date createdAt
        +Date updatedAt
        +comparePassword()
        +generateAuthToken()
    }
```

### Message Collection Schema

```mermaid
classDiagram
    class Message {
        +ObjectId _id
        +ObjectId chatId
        +ObjectId sender
        +String content
        +String type
        +String fileUrl
        +Array readBy
        +Array reactions
        +ObjectId replyTo
        +Boolean deleted
        +Date createdAt
        +Date updatedAt
    }
```

---

## Deployment Architecture

### Production Setup

```mermaid
graph TB
    subgraph "Internet"
        Users[Users]
    end
    
    subgraph "DNS/CDN"
        CF[Cloudflare]
        DNS[Route 53]
    end
    
    subgraph "Load Balancing"
        LB[Application Load Balancer]
    end
    
    subgraph "Application Servers"
        EC2_1[EC2 Instance 1<br/>PM2 Cluster]
        EC2_2[EC2 Instance 2<br/>PM2 Cluster]
        EC2_3[EC2 Instance 3<br/>PM2 Cluster]
    end
    
    subgraph "Data Layer"
        MongoDB[(MongoDB Atlas<br/>Replica Set)]
        Redis[(ElastiCache<br/>Redis Cluster)]
        S3[(S3 Bucket<br/>File Storage)]
    end
    
    subgraph "Monitoring"
        CW[CloudWatch]
        Sentry[Sentry]
    end
    
    Users --> CF
    CF --> DNS
    DNS --> LB
    LB --> EC2_1
    LB --> EC2_2
    LB --> EC2_3
    
    EC2_1 --> MongoDB
    EC2_1 --> Redis
    EC2_1 --> S3
    EC2_2 --> MongoDB
    EC2_2 --> Redis
    EC2_2 --> S3
    EC2_3 --> MongoDB
    EC2_3 --> Redis
    EC2_3 --> S3
    
    EC2_1 --> CW
    EC2_1 --> Sentry
    EC2_2 --> CW
    EC2_2 --> Sentry
    EC2_3 --> CW
    EC2_3 --> Sentry
```

### Scaling Strategy

```mermaid
graph LR
    subgraph "Horizontal Scaling"
        A[1 Server] -->|More Users| B[2 Servers]
        B -->|Even More| C[N Servers]
    end
    
    subgraph "Load Distribution"
        LB[Load Balancer] --> S1[Server 1]
        LB --> S2[Server 2]
        LB --> S3[Server N]
    end
    
    subgraph "Shared State"
        S1 --> Redis[Redis Cache]
        S2 --> Redis
        S3 --> Redis
        S1 --> DB[(MongoDB)]
        S2 --> DB
        S3 --> DB
    end
```

---

## CI/CD Pipeline

### Deployment Flow

```mermaid
graph LR
    A[Git Push] --> B{GitHub Actions}
    B --> C[Run Tests]
    C -->|Pass| D[Build App]
    C -->|Fail| E[Notify Developer]
    D --> F[Build Docker Image]
    F --> G{Deploy Environment}
    G -->|Production| H[Deploy to Prod]
    G -->|Staging| I[Deploy to Staging]
    H --> J[Health Check]
    I --> K[Health Check]
    J -->|Success| L[Complete]
    J -->|Fail| M[Rollback]
    K -->|Success| N[Test Environment]
    K -->|Fail| O[Fix Issues]
```

---

## Security Architecture

### Security Layers

```mermaid
graph TD
    A[User Request] --> B{HTTPS/TLS}
    B --> C{Rate Limiter}
    C --> D{CORS Check}
    D --> E{Authentication}
    E --> F{Authorization}
    F --> G{Input Validation}
    G --> H{Business Logic}
    H --> I{Data Sanitization}
    I --> J{Database Query}
    J --> K{Response Filtering}
    K --> L[Encrypted Response]
    
    B -->|Reject| M[Block]
    C -->|Limit Exceeded| M
    D -->|Invalid Origin| M
    E -->|No Token| M
    F -->|No Permission| M
    G -->|Invalid Input| M
```

---

**All diagrams created using Mermaid syntax for easy rendering in Markdown viewers and GitHub.**

