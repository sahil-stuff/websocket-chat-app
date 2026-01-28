# Deploy Backend to Render.com

## 🎯 Goal
Deploy only the backend to Render.com (free) so you get a permanent URL for mobile testing.

---

## 📋 Prerequisites

1. **GitHub account** (to connect your repo)
2. **Render.com account** (free - sign up at https://render.com)
3. **Your repo pushed to GitHub**

---

## 🚀 Step-by-Step Deployment

### Step 1: Push Your Code to GitHub

If not already done:
```bash
git add .
git commit -m "Prepare backend for deployment"
git push origin main  # or your branch name
```

---

### Step 2: Sign Up / Login to Render.com

1. Go to https://render.com
2. Click "Get Started for Free"
3. Sign up with GitHub (easiest)
4. Authorize Render to access your repositories

---

### Step 3: Create New Web Service

1. Click **"New +"** button (top right)
2. Select **"Web Service"**
3. Connect your GitHub repository
4. Select your repository from the list

---

### Step 4: Configure the Service

**Basic Settings:**
- **Name**: `your-app-backend` (or any name you like)
- **Region**: Choose closest to you
- **Branch**: `main` (or your branch)
- **Root Directory**: Leave empty (we'll use package.json in root)
- **Runtime**: `Node`

**Build & Deploy Settings:**
- **Build Command**: `npm install`
- **Start Command**: `npm start`

**Instance Type:**
- Select **"Free"** (0$/month)

---

### Step 5: Add Environment Variables

Click **"Advanced"** → **"Add Environment Variable"**

Add all variables from your `.env` file:

```
NODE_ENV=production
PORT=4000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
RESEND_API_KEY=your_resend_key
# ... add all other env variables
```

**Important:** 
- Don't add `VITE_*` variables (those are frontend only)
- Make sure `MONGODB_URI` points to MongoDB Atlas (not localhost)

---

### Step 6: Deploy

1. Click **"Create Web Service"**
2. Wait 3-5 minutes for deployment
3. You'll see build logs in real-time
4. Once done, you'll get a URL like: `https://your-app-backend.onrender.com`

---

### Step 7: Test Backend

Open in browser:
```
https://your-app-backend.onrender.com/api/health
```

You should see a response (might be 401 if auth required, but that's fine - means it's working)

---

### Step 8: Update Frontend Configuration

On your local machine, create `client/.env.local`:

```bash
echo "VITE_API_URL=https://your-app-backend.onrender.com/api" > client/.env.local
echo "VITE_SOCKET_URL=https://your-app-backend.onrender.com" >> client/.env.local
```

Replace `your-app-backend` with your actual Render URL.

---

### Step 9: Update Backend CORS

The backend needs to allow requests from ngrok. Update `index.js`:

```javascript
app.use(cors({
  origin: [
    "http://localhost:5173",
    /^https:\/\/[a-z0-9]+\.ngrok-free\.app$/,  // For ngrok
    /^https:\/\/[a-z0-9-]+\.onrender\.com$/     // For Render
  ],
  methods: ['GET', 'POST', 'DELETE', 'PUT', 'PATCH'],
  credentials: true
}));
```

Commit and push:
```bash
git add index.js
git commit -m "Update CORS for Render deployment"
git push
```

Render will auto-deploy the update.

---

### Step 10: Test Mobile with Ngrok

Now you only need 1 ngrok tunnel (for frontend):

```bash
# Terminal 1: Start frontend locally
cd client
npm run dev

# Terminal 2: Start ngrok
ngrok http 5173
```

Open the ngrok URL on mobile - it should work! ✅

---

## 🎯 Benefits

✅ **Backend URL never changes** - No need to restart tunnels
✅ **Only 1 ngrok tunnel needed** - For frontend only
✅ **Works from anywhere** - Backend is always accessible
✅ **Free tier** - 750 hours/month (enough for testing)
✅ **Auto-deploys** - Push to GitHub = auto-deploy

---

## 📝 Important Notes

### Free Tier Limitations:
- **Spins down after 15 min of inactivity**
- First request after spin-down takes ~30 seconds
- 750 hours/month free

### Keep Backend Awake (Optional):
Use a service like UptimeRobot to ping your backend every 5 minutes.

### MongoDB:
- Must use **MongoDB Atlas** (cloud), not local MongoDB
- Get free tier at https://www.mongodb.com/cloud/atlas

---

## 🐛 Troubleshooting

### Build Fails:
- Check build logs in Render dashboard
- Make sure `package.json` has correct `start` script
- Verify all dependencies are in `package.json`

### Backend Returns 503:
- Backend is spinning up (wait 30 seconds)
- Or deployment failed (check logs)

### Can't Connect from Frontend:
- Check CORS settings in `index.js`
- Verify `VITE_API_URL` in `client/.env.local`
- Restart frontend after changing `.env.local`

### Environment Variables Not Working:
- Make sure they're added in Render dashboard
- Redeploy after adding env vars

---

## 🔄 To Revert

If you want to go back to local backend:

```bash
rm client/.env.local
cd client && npm run dev
```

---

## ✅ Success Checklist

- [ ] Backend deployed to Render
- [ ] Backend URL accessible
- [ ] Environment variables configured
- [ ] CORS updated for ngrok
- [ ] `client/.env.local` created with Render URL
- [ ] Frontend restarted
- [ ] Ngrok running on port 5173
- [ ] Can login from mobile via ngrok URL

---

**Once backend is deployed, mobile testing becomes super easy!** 🎉
