# Vercel Deployment - Portal Steps

## ✅ Your Project is Now Vercel-Ready!

I've configured everything. Now just follow these simple steps in the Vercel portal.

---

## Step 1: Prepare Your Render Backend URL

Before deploying, you need your Render backend URL.

1. Go to your Render dashboard: https://dashboard.render.com
2. Find your backend service
3. Copy the URL (e.g., `https://your-app-name.onrender.com`)
4. Keep it handy - you'll need it in Step 4

---

## Step 2: Push Code to GitHub

Make sure all changes are committed and pushed:

```bash
git add .
git commit -m "Configure for Vercel deployment"
git push origin main
```

---

## Step 3: Deploy on Vercel Portal

### 3.1 Go to Vercel
- Visit: https://vercel.com
- Click "Sign Up" or "Login"
- Sign in with GitHub (recommended)

### 3.2 Import Project
1. Click "Add New..." button (top right)
2. Select "Project"
3. Click "Import" next to your GitHub repository
4. If you don't see it, click "Adjust GitHub App Permissions"

### 3.3 Configure Project Settings

**Framework Preset:**
- Select: `Vite`

**Root Directory:**
- Click "Edit" next to Root Directory
- Enter: `client`
- Click "Continue"

**Build Settings:**
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install --legacy-peer-deps`

---

## Step 4: Add Environment Variables

Click "Environment Variables" section and add these **ONE BY ONE**:

### Required Variables:

| Name | Value |
|------|-------|
| `VITE_API_URL` | `https://YOUR_RENDER_URL.onrender.com` |
| `VITE_SOCKET_URL` | `https://YOUR_RENDER_URL.onrender.com` |
| `VITE_MAPTILER_API_KEY` | `howNlQUoARcOj8A4rNw` |
| `VITE_GIPHY_API_KEY` | `TQGbppydAfYeuVCezvgXsuKcnYk45L5Z` |
| `VITE_TURN_SERVER_URL` | `turn:free.expressturn.com:3478` |
| `VITE_TURN_USERNAME` | `000000002090821534` |
| `VITE_TURN_CREDENTIAL` | `st3YeRmWJmbBO/s6drs6qAesYUY=` |

**IMPORTANT:** Replace `YOUR_RENDER_URL` with your actual Render backend URL!

### How to Add Each Variable:
1. Click "Add" button
2. Enter the Name (e.g., `VITE_API_URL`)
3. Enter the Value (e.g., `https://your-app.onrender.com`)
4. Select "Production", "Preview", and "Development" (all three)
5. Click "Add"
6. Repeat for all 7 variables

---

## Step 5: Deploy!

1. Click the "Deploy" button
2. Wait 2-5 minutes for build to complete
3. You'll see a success screen with your URL
4. Your app will be live at: `https://your-app-name.vercel.app`

---

## Step 6: Update Backend CORS (IMPORTANT!)

After deployment, you need to update your backend to allow Vercel domain.

### 6.1 Get Your Vercel URL
- Copy your Vercel URL (e.g., `https://your-app-name.vercel.app`)

### 6.2 Update Backend on Render

**Option A: Via Render Dashboard**
1. Go to Render dashboard
2. Select your backend service
3. Go to "Environment" tab
4. Add environment variable:
   - Key: `CORS_ORIGIN`
   - Value: `https://your-app-name.vercel.app`
5. Click "Save Changes"
6. Wait for auto-redeploy

**Option B: Via Git (Already Done!)**
I've already updated your code to support Vercel domains with wildcard pattern `https://*.vercel.app`. Just push to GitHub and Render will auto-deploy:

```bash
git add .
git commit -m "Add Vercel CORS support"
git push origin main
```

Wait for Render to redeploy (2-3 minutes).

---

## Step 7: Test Your Deployment

### 7.1 Open Your Vercel App
- Go to: `https://your-app-name.vercel.app`

### 7.2 Check Browser Console
- Press F12 (or Cmd+Option+I on Mac)
- Go to Console tab
- Look for errors

### 7.3 Test Features
- ✅ Login/Register
- ✅ Navigate pages
- ✅ Send messages (WebSocket)
- ✅ View map (MapTiler tiles)
- ✅ Real-time updates

### 7.4 Common Issues

**Issue: CORS Error**
- Solution: Make sure backend CORS is updated (Step 6)
- Check backend logs on Render

**Issue: API calls fail**
- Solution: Verify `VITE_API_URL` is correct in Vercel environment variables
- Test backend directly: `https://your-render-url.onrender.com/health`

**Issue: WebSocket not connecting**
- Solution: Check `VITE_SOCKET_URL` environment variable
- Verify backend WebSocket CORS includes Vercel domain

**Issue: Map tiles not loading**
- Solution: Check `VITE_MAPTILER_API_KEY` is set correctly
- Open browser console for specific errors

---

## Step 8: Custom Domain (Optional)

### 8.1 Add Domain in Vercel
1. Go to your project in Vercel
2. Click "Settings" → "Domains"
3. Click "Add"
4. Enter your domain (e.g., `myapp.com`)
5. Follow DNS configuration instructions

### 8.2 Update Backend CORS
Add your custom domain to backend CORS:
1. Go to Render dashboard
2. Add environment variable:
   - Key: `CORS_ORIGIN`
   - Value: `https://myapp.com`
3. Save and redeploy

---

## Troubleshooting Checklist

If something doesn't work:

- [ ] Vercel environment variables are all set correctly
- [ ] `VITE_API_URL` points to correct Render backend
- [ ] Backend is running on Render (check dashboard)
- [ ] Backend CORS includes Vercel domain
- [ ] Pushed latest code to GitHub
- [ ] Cleared browser cache (try incognito mode)
- [ ] Checked browser console for errors
- [ ] Checked Vercel build logs
- [ ] Checked Render backend logs

---

## Quick Reference

### Your URLs
- **Frontend (Vercel):** `https://your-app-name.vercel.app`
- **Backend (Render):** `https://your-render-url.onrender.com`
- **Vercel Dashboard:** `https://vercel.com/dashboard`
- **Render Dashboard:** `https://dashboard.render.com`

### Important Files (Already Created)
- ✅ `vercel.json` - Vercel configuration
- ✅ `client/.env.production` - Production environment variables
- ✅ `client/vite.config.js` - Updated with Vercel support
- ✅ `src/app.js` - Updated CORS for Vercel
- ✅ `src/websocket/index.js` - Updated WebSocket CORS for Vercel

### Useful Commands
```bash
# Redeploy (push to GitHub)
git add .
git commit -m "Update"
git push origin main

# View Vercel logs
# Go to: https://vercel.com/dashboard → Your Project → Deployments → Click deployment → View Logs

# Test backend health
curl https://your-render-url.onrender.com/health
```

---

## What Happens After Deployment?

### Automatic Deployments
- Every push to `main` branch → Auto-deploys to production
- Every push to other branches → Creates preview deployment
- Every pull request → Creates preview deployment with unique URL

### Preview Deployments
- Each branch gets its own URL: `https://your-app-git-branch-name.vercel.app`
- Perfect for testing before merging to main

### Monitoring
- View deployment logs in Vercel dashboard
- Monitor performance with Vercel Analytics (optional)
- Check backend logs in Render dashboard

---

## Success Checklist

After completing all steps:

- [ ] Code pushed to GitHub
- [ ] Project imported to Vercel
- [ ] Root directory set to `client`
- [ ] All 7 environment variables added
- [ ] Deployment successful
- [ ] Frontend loads at Vercel URL
- [ ] Backend CORS updated
- [ ] No CORS errors in browser console
- [ ] Login/authentication works
- [ ] WebSocket connects (real-time features work)
- [ ] Map tiles load correctly
- [ ] API calls work

---

## Need Help?

### Check Logs

**Vercel Build Logs:**
1. Go to Vercel dashboard
2. Click your project
3. Click "Deployments"
4. Click latest deployment
5. Click "View Build Logs"

**Render Backend Logs:**
1. Go to Render dashboard
2. Click your service
3. Click "Logs" tab
4. Look for errors

### Common Error Messages

**"Not allowed by CORS"**
- Backend CORS doesn't include Vercel domain
- Update backend CORS (Step 6)

**"Failed to fetch"**
- Wrong `VITE_API_URL`
- Backend is down
- Check Render backend status

**"WebSocket connection failed"**
- Wrong `VITE_SOCKET_URL`
- Backend WebSocket CORS issue
- Check backend logs

---

## You're All Set! 🚀

Your project is now configured for Vercel. Just follow the portal steps above and you'll be live in minutes!

**Deployment Time:** ~5 minutes  
**Build Time:** ~2-3 minutes  
**Total Time:** ~10 minutes

Good luck with your deployment!
