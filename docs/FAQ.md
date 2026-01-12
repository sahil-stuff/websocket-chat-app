# Frequently Asked Questions (FAQ)

Common questions and answers about the WebSocket Chat Application.

## Table of Contents

1. [General](#general)
2. [Getting Started](#getting-started)
3. [Features](#features)
4. [Security & Privacy](#security--privacy)
5. [Technical](#technical)
6. [Development](#development)
7. [Deployment](#deployment)
8. [Troubleshooting](#troubleshooting)

---

## General

### What is WebSocket Chat?

WebSocket Chat is a modern, real-time messaging application built with Node.js, Express, MongoDB, React, and Socket.IO. It provides instant messaging, stories, video calls, and community features similar to popular social platforms.

### Is it free to use?

Yes! The application is open-source and free to use. You can deploy it on free tiers of services like Render, or self-host on your own infrastructure.

### What technologies are used?

**Backend:**
- Node.js & Express.js
- MongoDB (database)
- Socket.IO (real-time communication)
- JWT (authentication)
- Multer (file uploads)

**Frontend:**
- React 18
- Redux Toolkit (state management)
- TailwindCSS (styling)
- Vite (build tool)
- React Router (routing)

### Is it mobile-friendly?

Yes! The application is fully responsive and works on:
- Desktop browsers
- Mobile browsers (iOS Safari, Chrome, Firefox)
- Tablet devices

Currently, there's no native mobile app, but you can use the web version.

### Can I customize it?

Absolutely! The application is open-source (MIT license). You can:
- Customize the UI/UX
- Add new features
- Modify existing functionality
- Rebrand it completely
- Use it commercially

---

## Getting Started

### How do I create an account?

1. Visit the homepage
2. Click "Sign Up"
3. Fill in your details (name, email, handle, password)
4. Verify your email
5. Done!

### I didn't receive the verification email. What should I do?

1. Check your spam folder
2. Click "Resend Email" button
3. Wait a few minutes
4. If still not received, contact support

### I forgot my password. How do I reset it?

1. Click "Forgot Password?" on login page
2. Enter your email
3. Check email for reset link
4. Click link and set new password
5. Log in with new password

### How do I find friends?

1. Use the search bar
2. Search by name or handle (@username)
3. Click on their profile
4. Click "Follow" or "Message"

---

## Features

### What features are available?

**Messaging:**
- One-on-one chats
- Group chats
- Text messages
- Emojis & reactions
- File sharing (images, videos, documents)
- Voice messages
- Read receipts
- Typing indicators

**Stories:**
- 24-hour stories
- Text, photo, and video stories
- Story reactions
- Story replies
- Privacy controls

**Social:**
- User profiles
- Follow/unfollow
- Followers & following
- User search
- Online status

**Video & Voice:**
- One-on-one video calls
- Voice calls
- Screen sharing
- Picture-in-picture mode

**Communities:**
- Create/join communities
- Community channels
- Community events
- Moderation tools

### How many people can be in a group chat?

Currently, group chats support up to 256 participants. If you need larger groups, consider using Communities instead.

### How long are files stored?

Files are stored indefinitely unless:
- You delete the message
- You delete your account
- The chat is deleted by all participants

### Can I delete messages after sending?

Yes! You can:
- **Delete for yourself**: Message is removed from your view only
- **Delete for everyone**: Message is removed for all participants (within 24 hours)

### How do Stories work?

Stories are temporary posts that:
- Disappear after 24 hours
- Can be photos, videos, or text
- Can be viewed by followers (or custom audience)
- Show viewer list
- Allow reactions and replies

### Can I make video calls?

Yes! Video calling features include:
- One-on-one video calls
- Voice-only calls
- Screen sharing
- Switching between cameras
- Mute audio/video
- Picture-in-picture mode

### What's the difference between Chats and Communities?

**Chats:**
- Private conversations
- Up to 256 people
- Direct messaging
- No channels or structure

**Communities:**
- Public or private groups
- Unlimited members
- Multiple channels
- Events and announcements
- Moderation tools
- Role-based permissions

---

## Security & Privacy

### Is my data secure?

Yes! We implement multiple security measures:
- Passwords hashed with bcrypt
- JWT tokens for authentication
- HTTPS encryption in transit
- Input validation and sanitization
- Rate limiting to prevent abuse
- Regular security updates

### Can others see my messages?

No. Messages are private and only visible to:
- You
- Message recipients

We do not read or share your private messages.

### Who can see my profile?

You can control profile visibility in Settings:
- **Public**: Anyone can view
- **Friends Only**: Only followers can view
- **Private**: Only you can view

### Can I block someone?

Yes! Blocking someone:
- Prevents them from messaging you
- Hides your stories from them
- Removes them from your followers
- Hides their profile from you

### How do I report inappropriate content?

1. Click ⋮ menu on content
2. Select "Report"
3. Choose reason
4. Submit report

Our moderation team reviews all reports within 24 hours.

### What data do you collect?

We collect:
- Account information (email, name, handle)
- Profile information (bio, avatar, etc.)
- Messages and chat history
- Files you upload
- Usage analytics (optional)

We do NOT:
- Sell your data
- Share data with third parties
- Read your private messages
- Track you across other websites

### Can I download my data?

Yes! Go to Settings → Privacy → Download My Data

You'll receive a file containing:
- All your messages
- Uploaded files
- Profile information
- Account settings

### How do I delete my account?

1. Go to Settings → Account
2. Click "Delete Account"
3. Confirm your password
4. Click "Delete Permanently"

**Warning:** This action is irreversible!

---

## Technical

### What browsers are supported?

**Recommended:**
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

**Mobile:**
- iOS Safari 14+
- Chrome Mobile 90+

### What are the system requirements?

**For Users:**
- Modern web browser
- Internet connection
- JavaScript enabled

**For Self-Hosting:**
- Node.js 18+
- MongoDB 5.0+
- 1GB RAM minimum (2GB recommended)
- 10GB storage minimum

### Does it work offline?

Limited offline functionality:
- View cached messages
- See saved media
- Access profile

You need internet connection to:
- Send/receive messages
- Make calls
- View real-time updates

### What file types can I upload?

**Images:**
- JPEG, PNG, GIF, WebP
- Max 10MB

**Videos:**
- MP4, MOV, WebM
- Max 100MB

**Documents:**
- PDF, DOC, DOCX, TXT
- Max 25MB

### Is there an API?

Yes! Full REST API is available.

See [API Documentation](API_DOCUMENTATION.md) for details.

**Base URL:** `https://api.yourdomain.com`

**Authentication:** JWT Bearer tokens

---

## Development

### How do I set up the development environment?

```bash
# Clone repository
git clone https://github.com/yourusername/websocket-chat.git
cd websocket-chat

# Install dependencies
npm install
cd client && npm install && cd ..

# Configure environment
cp .env.example .env
# Edit .env with your values

# Start development servers
npm run dev
```

See [Developer Guide](DEVELOPER_GUIDE.md) for detailed instructions.

### How can I contribute?

We welcome contributions!

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Write tests
5. Submit a pull request

See [Contributing Guide](CONTRIBUTING.md) for guidelines.

### How do I run tests?

```bash
# Backend tests
npm test

# Frontend tests
cd client && npm test

# E2E tests
npm run test:e2e

# Coverage
npm run test:coverage
```

### What's the project structure?

```
websocket-chat/
├── src/              # Backend source code
│   ├── controllers/  # Route controllers
│   ├── models/       # Database models
│   ├── routes/       # API routes
│   ├── middleware/   # Express middleware
│   └── services/     # Business logic
├── client/           # Frontend application
│   └── src/
│       ├── components/  # React components
│       ├── features/    # Feature modules
│       └── store/       # Redux store
├── docs/             # Documentation
└── tests/            # Test files
```

### How do I add a new feature?

1. **Backend:**
   - Create model in `src/models/`
   - Create controller in `src/controllers/`
   - Add routes in `src/routes/`
   - Write tests in `src/tests/`

2. **Frontend:**
   - Create components in `client/src/components/`
   - Add Redux slice in `client/src/features/`
   - Add routes if needed
   - Write tests

See [Developer Guide](DEVELOPER_GUIDE.md) for examples.

### What coding standards do you use?

- **JavaScript:** ESLint (Airbnb style guide)
- **Formatting:** Prettier
- **Commits:** Conventional Commits
- **Testing:** Jest (backend), Vitest (frontend)

### How is the codebase organized?

**Backend:** MVC pattern
- Models: Database schemas
- Views: API responses
- Controllers: Request handlers
- Services: Business logic

**Frontend:** Feature-based architecture
- Features: Self-contained modules
- Shared: Reusable components
- Utils: Helper functions

---

## Deployment

### Where can I deploy it?

**Free Options:**
- Render (recommended for quick start)
- Railway
- Fly.io
- Heroku (limited free tier)

**Paid Options:**
- AWS
- Google Cloud Platform
- Microsoft Azure
- DigitalOcean
- Linode

See [Deployment Guide](DEPLOYMENT_GUIDE.md) for instructions.

### How much does it cost to host?

**Free Tier (Render):**
- Backend: $0/month (with limitations)
- Database: MongoDB Atlas free tier
- Storage: Local storage
- Total: $0/month

**Production (recommended):**
- Backend: $7-25/month
- Database: $9-57/month
- Storage: $0.02/GB
- CDN: $0.08/GB
- Total: ~$20-100/month

### What about SSL/HTTPS?

Most platforms (Render, AWS, etc.) provide free SSL certificates via Let's Encrypt.

For custom domains:
1. Point domain to server
2. Get SSL certificate (free with Let's Encrypt)
3. Configure nginx/Apache

### Can I use a custom domain?

Yes! Steps:

1. **Get a domain** (from Namecheap, GoDaddy, etc.)

2. **Configure DNS:**
   - Add A record pointing to your server IP
   - Or CNAME to deployment platform

3. **Update environment variables:**
   ```bash
   CLIENT_URL=https://yourdomain.com
   ```

4. **Enable SSL** (automatic on most platforms)

### How do I scale the application?

**Vertical Scaling:**
- Upgrade server resources (CPU, RAM)

**Horizontal Scaling:**
- Add more server instances
- Use load balancer
- Use Redis for session storage
- Database read replicas

See [Deployment Guide - Scaling](DEPLOYMENT_GUIDE.md#scaling)

### What about database backups?

**MongoDB Atlas:**
- Automatic daily backups
- Point-in-time recovery
- Download backups manually

**Self-hosted:**
```bash
# Automated daily backup
0 2 * * * mongodump --uri="$MONGODB_URI" --out="/backups/$(date +\%Y-\%m-\%d)"
```

---

## Troubleshooting

### The app is not loading

**Quick fixes:**
1. Refresh the page (Ctrl+R / Cmd+R)
2. Clear browser cache
3. Try incognito/private mode
4. Try different browser
5. Check internet connection

### Messages are not sending

**Possible causes:**
1. Internet connection lost
2. Server is down
3. You're blocked by recipient
4. Rate limit exceeded

**Solutions:**
- Check internet connection
- Refresh the page
- Contact support if persists

### Video calls are not working

**Requirements:**
- Camera and microphone permissions granted
- Stable internet (1+ Mbps)
- Supported browser

**Fixes:**
1. Allow camera/mic permissions
2. Refresh page
3. Try different browser
4. Check internet speed

### App is running slowly

**For users:**
1. Close other tabs
2. Clear browser cache
3. Update browser
4. Check internet speed

**For developers:**
1. Check database indexes
2. Monitor API response times
3. Check server resources
4. Enable caching

### I found a bug. How do I report it?

1. Check if already reported: [GitHub Issues](https://github.com/yourusername/websocket-chat/issues)
2. If new, create issue with:
   - Clear title
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots
   - Environment details
3. Submit!

We review all issues within 48 hours.

### Where can I get help?

**Documentation:**
- [User Guide](USER_GUIDE.md)
- [Developer Guide](DEVELOPER_GUIDE.md)
- [API Documentation](API_DOCUMENTATION.md)
- [Troubleshooting Guide](TROUBLESHOOTING.md)

**Community:**
- GitHub Discussions
- Discord server
- Stack Overflow (tag: `websocket-chat`)

**Support:**
- Email: support@example.com
- Response time: 24-48 hours

---

## Additional Questions

### Is there a mobile app?

Not yet, but it's on the roadmap! Currently, the web version is fully mobile-responsive.

### Can I white-label it?

Yes! You can customize:
- App name
- Logo and branding
- Colors and themes
- Domain name

### Is there commercial support?

Enterprise support is available for:
- Custom feature development
- Dedicated support
- SLA guarantees
- Training and onboarding

Contact: enterprise@example.com

### What's the roadmap?

**Q1 2026:**
- Native mobile apps (iOS/Android)
- End-to-end encryption
- Advanced search

**Q2 2026:**
- Voice channels in communities
- Live streaming
- Polls and surveys

**Q3 2026:**
- Bot API
- Integrations (Slack, Discord, etc.)
- Plugins system

### How can I stay updated?

- Follow on GitHub
- Join Discord community
- Subscribe to newsletter
- Check blog for updates

### Can I hire someone to set it up for me?

Yes! Options:

1. **Freelancers:** Find developers on Upwork, Fiverr
2. **Agencies:** Contact web development agencies
3. **Official support:** Email enterprise@example.com

---

## Still Have Questions?

**Can't find your answer?**

- Check our [documentation](./README.md)
- Search [GitHub Issues](https://github.com/yourusername/websocket-chat/issues)
- Ask in [GitHub Discussions](https://github.com/yourusername/websocket-chat/discussions)
- Email support@example.com

**We're here to help!** 💙
