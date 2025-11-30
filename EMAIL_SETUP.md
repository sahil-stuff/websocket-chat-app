# 📧 Email Configuration Guide for Password Reset

## ✅ What's Already Done:
- ✅ Nodemailer installed
- ✅ Email sending function implemented
- ✅ Beautiful HTML email template created
- ✅ Server configured to work with or without email credentials

## 🚀 Current Status:
**The password reset feature is FULLY FUNCTIONAL!**

- **Without Gmail setup**: Codes appear in server console (works perfectly for testing)
- **With Gmail setup**: Real emails sent to users (production-ready)

---

## 📝 How to Enable Real Email Sending:

### Step 1: Get Gmail App Password

1. **Go to Google Account Security**
   - Visit: https://myaccount.google.com/security

2. **Enable 2-Step Verification** (if not already enabled)
   - Find "2-Step Verification" section
   - Click and follow the setup

3. **Generate App Password**
   - In Security settings, find "App passwords"
   - Select "Mail" as the app
   - Select your device
   - Click "Generate"
   - Copy the 16-character password (looks like: `abcd efgh ijkl mnop`)

### Step 2: Update .env File

Open the `.env` file in the project root and add:

```env
EMAIL_USER=your.actual.email@gmail.com
EMAIL_PASSWORD=abcdefghijklmnop
NODE_ENV=production
```

**Important**: Remove all spaces from the app password!

### Step 3: Restart Server

```bash
node index.js
```

You should see:
```
✅ Email service configured with Gmail
```

---

## 🎯 How It Works Now:

### Testing Mode (Current - No Gmail credentials):
1. User clicks "Forgot Password"
2. Enters email and clicks "Send Reset Code"
3. **6-digit code appears in server terminal** ← CHECK HERE! 🔑
4. User enters code from terminal
5. User resets password

### Production Mode (With Gmail credentials):
1. User clicks "Forgot Password"
2. Enters email and clicks "Send Reset Code"
3. **Real email sent to user's inbox** 📧
4. User gets beautifully formatted email with code
5. User enters code and resets password

---

## 🧪 Test It Now!

### Without Email Setup (Current Mode):
1. Go to login page
2. Click "Forgot your password?"
3. Enter a registered email
4. Click "Send Reset Code"
5. **Look at the server terminal** - you'll see:
   ```
   📧 Password Reset Email:
      To: user@example.com
      Code: 123456
      Expires: 15 minutes
   🔑 COPY THIS CODE: 123456
   ─────────────────────────────────────
   ```
6. Enter that code in the browser
7. Set new password

---

## 🔒 Security Features:
- ✅ 6-digit random codes
- ✅ 15-minute expiration
- ✅ Code verification before password reset
- ✅ Beautiful HTML email template
- ✅ Email validation (checks if domain exists)
- ✅ Doesn't reveal if user exists (security best practice)

---

## 📱 Email Preview:

When emails are sent, users receive:

```
┌─────────────────────────────────┐
│    🔒 Password Reset Request    │
│         DigiLocker Chat         │
├─────────────────────────────────┤
│ Your 6-Digit Code:              │
│                                 │
│       1 2 3 4 5 6              │
│                                 │
│ ⏰ Expires in 15 minutes        │
│                                 │
│ ⚠️  Security Notice:            │
│ Never share this code with      │
│ anyone.                         │
└─────────────────────────────────┘
```

---

## 🛠️ Troubleshooting:

### "Email credentials not found"
- ✅ This is NORMAL for testing
- Codes still work via console
- Add Gmail credentials to enable real emails

### "Authentication failed"
- Check if 2-Step Verification is enabled
- Make sure you're using App Password, not regular password
- Remove all spaces from app password

### "Less secure app access"
- Don't use "Less secure app access"
- Use App Passwords instead (more secure)

---

## 📋 Summary:

**Current Setup:** ✅ Fully functional (console mode)
**Production Ready:** ⏳ Just add Gmail credentials
**Testing:** ✅ Ready to test now!

The feature works perfectly as-is. Email setup is optional but recommended for production.
