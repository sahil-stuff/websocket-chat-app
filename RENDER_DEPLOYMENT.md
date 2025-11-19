# Render Deployment Guide

## Prerequisites

1. **MongoDB Atlas Account** (Free tier available)
   - Go to https://www.mongodb.com/cloud/atlas
   - Create a free cluster
   - Get your connection string

2. **Render Account**
   - Sign up at https://render.com

## Step-by-Step Deployment

### 1. Set Up MongoDB Atlas

1. Create a MongoDB Atlas account
2. Create a new cluster (Free M0 tier)
3. Create a database user:
   - Database Access → Add New Database User
   - Username: your-username
   - Password: your-secure-password
4. Whitelist all IP addresses:
   - Network Access → Add IP Address
   - Add `0.0.0.0/0` (allows connections from anywhere)
5. Get connection string:
   - Clusters → Connect → Connect your application
   - Copy the connection string
   - Replace `<password>` with your actual password
   - Example: `mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/websocket_chat?retryWrites=true&w=majority`

### 2. Deploy to Render

#### Option A: Deploy from GitHub (Recommended)

1. **Push your code to GitHub:**
   ```bash
   git add .
   git commit -m "Prepare for Render deployment"
   git push origin feature/voice_chat_feature
   ```

2. **Create a new Web Service on Render:**
   - Go to https://dashboard.render.com
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Select your repository: `websocket_chat_app`
   - Configure:
     - **Name**: `websocket-chat-app` (or any name you like)
     - **Branch**: `feature/voice_chat_feature`
     - **Root Directory**: Leave empty
     - **Environment**: `Node`
     - **Build Command**: `npm install`
     - **Start Command**: `node index.js`
     - **Instance Type**: `Free`

3. **Add Environment Variables:**
   - Click "Advanced" → "Add Environment Variable"
   - Add these variables:
     
     ```
     NODE_ENV = production
     PORT = 4000
     MONGODB_URI = mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/websocket_chat?retryWrites=true&w=majority
     EMAIL_USER = your-gmail@gmail.com
     EMAIL_APP_PASSWORD = your-app-password
     ```

4. **Deploy:**
   - Click "Create Web Service"
   - Wait for deployment (3-5 minutes)
   - Your app will be live at: `https://websocket-chat-app-xxxx.onrender.com`

#### Option B: Manual Deploy

If you don't want to use GitHub:

1. Create Web Service as above
2. Choose "Deploy from Git" but use the manual deploy option
3. Follow same configuration steps

### 3. Post-Deployment Configuration

1. **Update Socket.io Client URLs:**
   - In your frontend HTML files, update Socket.io connection to use your Render URL
   - Example: `const socket = io('https://websocket-chat-app-xxxx.onrender.com');`

2. **Test Your Application:**
   - Visit `https://your-app-name.onrender.com`
   - Register a new user
   - Test chat functionality

### 4. Important Notes

#### Free Tier Limitations:
- **Spins down after 15 minutes of inactivity**
- First request after spin-down may take 30-50 seconds
- 750 hours/month of runtime
- Automatic HTTPS included

#### To Keep App Always On:
- Upgrade to paid tier ($7/month)
- Or use a service like UptimeRobot to ping your app every 5 minutes

#### Troubleshooting:

**Build Fails:**
- Check Logs in Render dashboard
- Ensure all dependencies are in `package.json`
- Verify Node version compatibility

**MongoDB Connection Error:**
- Verify connection string is correct
- Check IP whitelist in MongoDB Atlas (should be 0.0.0.0/0)
- Ensure database user has correct permissions

**Port Issues:**
- Render automatically assigns PORT environment variable
- Make sure your code uses `process.env.PORT || 4000`

**File Upload Issues:**
- Files uploaded to free tier are **ephemeral** (lost on restart)
- For persistent storage, use:
  - Cloudinary (images)
  - AWS S3
  - Render's persistent disk (paid feature)

### 5. Environment Variables Reference

| Variable | Description | Example |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `production` |
| `PORT` | Server port (auto-set by Render) | `4000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb+srv://...` |
| `EMAIL_USER` | Gmail address for sending emails | `your-email@gmail.com` |
| `EMAIL_APP_PASSWORD` | Gmail app password | `xxxx xxxx xxxx xxxx` |

### 6. Updating Your Deployment

After making code changes:

```bash
git add .
git commit -m "Your update message"
git push origin feature/voice_chat_feature
```

Render will automatically detect the push and redeploy.

### 7. Custom Domain (Optional)

1. Go to your service settings in Render
2. Click "Custom Domain"
3. Add your domain (e.g., `chat.yourdomain.com`)
4. Update your domain's DNS settings with the provided CNAME record
5. Render provides free SSL certificate

### 8. Monitoring

- View logs: Dashboard → Your Service → Logs
- Monitor performance: Dashboard → Metrics
- Set up alerts for downtime

---

## Quick Deploy Checklist

- [ ] MongoDB Atlas cluster created
- [ ] Database user created with password
- [ ] IP whitelist set to 0.0.0.0/0
- [ ] Connection string copied
- [ ] Code pushed to GitHub
- [ ] Render Web Service created
- [ ] Environment variables added
- [ ] Deployment successful
- [ ] Application tested

---

## Support

If you encounter issues:
1. Check Render logs
2. Verify environment variables
3. Test MongoDB connection separately
4. Check Render status page: https://status.render.com

Your app URL: `https://websocket-chat-app-x7xr.onrender.com`
