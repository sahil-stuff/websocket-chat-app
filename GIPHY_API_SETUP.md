# Giphy API Setup Guide

## 🎬 Get Your Free Giphy API Key

The GIF Picker feature requires a Giphy API key to search and display GIFs. Here's how to get one for free:

---

## Step 1: Create Giphy Developer Account (2 minutes)

1. Go to: **https://developers.giphy.com/**
2. Click **"Create an Account"** (top right)
3. Sign up with:
   - Email
   - Or GitHub
   - Or Facebook

---

## Step 2: Create an App (1 minute)

1. After login, go to: **https://developers.giphy.com/dashboard/**
2. Click **"Create an App"**
3. Choose **"API"** (not SDK)
4. Fill in the form:
   - **App Name:** Story Creator
   - **App Description:** GIF picker for story creation
   - **Check the box:** I agree to the terms
5. Click **"Create App"**

---

## Step 3: Get Your API Key (30 seconds)

1. You'll see your new app in the dashboard
2. Click on your app name
3. Copy the **API Key** (long string of letters and numbers)
4. It looks like: `abc123def456ghi789jkl012mno345pqr`

---

## Step 4: Add to .env File (30 seconds)

1. Open your `.env` file in the project root
2. Find the line:
   ```env
   VITE_GIPHY_API_KEY=YOUR_GIPHY_API_KEY_HERE
   ```
3. Replace `YOUR_GIPHY_API_KEY_HERE` with your actual API key:
   ```env
   VITE_GIPHY_API_KEY=abc123def456ghi789jkl012mno345pqr
   ```
4. Save the file

---

## Step 5: Restart Frontend Server (30 seconds)

The frontend needs to be restarted to load the new environment variable:

```bash
# Stop the frontend server (Ctrl+C)
# Then restart it:
cd client
npm run dev
```

---

## ✅ Test It Works

1. Open Story Creator
2. Click the GIF button (🎬 icon on right side)
3. You should see trending GIFs
4. Try searching for "happy"
5. GIFs should appear

**If you see GIFs:** ✅ Success!  
**If you see an error:** Check the steps below

---

## 🐛 Troubleshooting

### Issue: "Failed to load GIFs"

**Possible causes:**
1. API key not added to `.env`
2. Frontend not restarted after adding key
3. Typo in API key
4. API key not activated yet (wait 5 minutes)

**Solutions:**
1. Double-check `.env` file has correct key
2. Restart frontend: `cd client && npm run dev`
3. Copy API key again from Giphy dashboard
4. Wait a few minutes and try again

### Issue: "Rate limit exceeded"

**Cause:** Free tier limits reached

**Free tier limits:**
- 42 requests per hour
- 1,000 requests per day

**Solutions:**
1. Wait an hour for limit to reset
2. Upgrade to paid plan (if needed)
3. Use trending GIFs instead of search

### Issue: Environment variable not loading

**Solution:** Make sure the variable starts with `VITE_`

Vite only exposes environment variables that start with `VITE_` to the frontend.

✅ Correct: `VITE_GIPHY_API_KEY`  
❌ Wrong: `GIPHY_API_KEY`

---

## 📊 API Limits

### Free Tier (SDK Key):
- ✅ 42 requests per hour
- ✅ 1,000 requests per day
- ✅ Perfect for development and small apps

### Production API Key:
- ✅ Higher limits
- ✅ Better for production apps
- ✅ Requires approval

For most use cases, the free SDK key is sufficient.

---

## 🔒 Security Note

**Never commit your API key to Git!**

The `.env` file is already in `.gitignore`, so your key is safe. But double-check:

```bash
# Check if .env is ignored
git status

# .env should NOT appear in the list
# If it does, add it to .gitignore:
echo ".env" >> .gitignore
```

---

## 🎯 Quick Reference

**Giphy Dashboard:** https://developers.giphy.com/dashboard/  
**API Documentation:** https://developers.giphy.com/docs/api/  
**Get API Key:** https://developers.giphy.com/dashboard/  

**Environment Variable:**
```env
VITE_GIPHY_API_KEY=your_api_key_here
```

**Restart Command:**
```bash
cd client && npm run dev
```

---

## ✅ Verification

After setup, verify:

- [ ] Giphy account created
- [ ] App created in dashboard
- [ ] API key copied
- [ ] API key added to `.env`
- [ ] Frontend restarted
- [ ] GIF picker opens
- [ ] Trending GIFs load
- [ ] Search works
- [ ] GIFs can be added to story

---

## 🎉 Done!

Your GIF picker is now fully functional with Giphy integration!

**Total setup time:** ~5 minutes

---

**Last Updated:** January 22, 2026  
**Status:** Ready to use
