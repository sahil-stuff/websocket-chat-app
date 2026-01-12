# Auth Service Migration Tasks

**Category:** Backend > Services > Authentication
**Total Tasks:** 150
**Priority:** CRITICAL
**Assigned Agent:** Agent Team 12
**Estimated Time:** 9 hours

---

## File Creation Tasks (10 tasks)

- [ ] Create `/src/services/authService.js` file
- [ ] Set up required imports (jwt, bcrypt, User model, nodemailer)
- [ ] Define service class or exported functions structure
- [ ] Add configuration imports (JWT secrets, token expiry)
- [ ] Add error handling utilities
- [ ] Add JSDoc documentation header
- [ ] Create service test setup file
- [ ] Set up logging utilities
- [ ] Add rate limiting helpers
- [ ] Add security utilities imports

## User Registration (25 tasks)

### Basic Registration (10 tasks)
- [ ] Implement `register` service function
- [ ] Validate email format and uniqueness
- [ ] Validate handle uniqueness and format
- [ ] Validate password strength (min 8 chars, complexity)
- [ ] Hash password using bcrypt (10 rounds)
- [ ] Create user document
- [ ] Generate email verification token
- [ ] Send verification email
- [ ] Generate JWT access token
- [ ] Return user data with tokens

### Email Verification (8 tasks)
- [ ] Implement `verifyEmail` service function
- [ ] Validate verification token
- [ ] Check token expiration
- [ ] Mark user as verified
- [ ] Clear verification token
- [ ] Send welcome email
- [ ] Log verification event
- [ ] Return success response

### Resend Verification Email (7 tasks)
- [ ] Implement `resendVerificationEmail` service
- [ ] Check user not already verified
- [ ] Rate limit resend requests (1 per 5 min)
- [ ] Generate new verification token
- [ ] Set token expiration (24 hours)
- [ ] Send verification email
- [ ] Return success response

## User Login (20 tasks)

### Basic Login (10 tasks)
- [ ] Implement `login` service function
- [ ] Find user by email or handle
- [ ] Check user exists
- [ ] Verify account is active (not suspended/deleted)
- [ ] Compare password with hash
- [ ] Check login attempts and account lock
- [ ] Update last login timestamp
- [ ] Generate access token (15 min expiry)
- [ ] Generate refresh token (7 days expiry)
- [ ] Return user data with tokens

### Handle Failed Login (5 tasks)
- [ ] Increment failed login attempts
- [ ] Lock account after 5 failed attempts
- [ ] Set lockUntil timestamp (30 minutes)
- [ ] Send account locked email
- [ ] Return appropriate error

### Unlock Account (5 tasks)
- [ ] Implement `unlockAccount` service
- [ ] Check lockUntil timestamp
- [ ] Reset login attempts counter
- [ ] Clear lockUntil field
- [ ] Return success response

## Token Management (25 tasks)

### Generate Access Token (8 tasks)
- [ ] Implement `generateAccessToken` function
- [ ] Create JWT payload (userId, email, handle)
- [ ] Add token expiration (15 minutes)
- [ ] Sign with secret key
- [ ] Add token type claim
- [ ] Add issued at timestamp
- [ ] Log token generation
- [ ] Return signed token

### Generate Refresh Token (8 tasks)
- [ ] Implement `generateRefreshToken` function
- [ ] Create JWT payload (userId only)
- [ ] Add token expiration (7 days)
- [ ] Sign with refresh secret
- [ ] Store refresh token hash in database
- [ ] Add token family ID (for revocation)
- [ ] Log token generation
- [ ] Return signed token

### Refresh Tokens (9 tasks)
- [ ] Implement `refreshTokens` service
- [ ] Validate refresh token format
- [ ] Verify refresh token signature
- [ ] Check token not expired
- [ ] Check token not revoked
- [ ] Generate new access token
- [ ] Optionally rotate refresh token
- [ ] Update token family
- [ ] Return new tokens

## Password Management (25 tasks)

### Request Password Reset (8 tasks)
- [ ] Implement `requestPasswordReset` service
- [ ] Find user by email
- [ ] Rate limit reset requests (1 per 15 min)
- [ ] Generate password reset token
- [ ] Set token expiration (1 hour)
- [ ] Save token hash to user document
- [ ] Send password reset email
- [ ] Return success response

### Verify Reset Token (5 tasks)
- [ ] Implement `verifyResetToken` service
- [ ] Find user by reset token hash
- [ ] Check token not expired
- [ ] Return token validity status
- [ ] Handle invalid token

### Reset Password (7 tasks)
- [ ] Implement `resetPassword` service
- [ ] Validate reset token
- [ ] Validate new password strength
- [ ] Hash new password
- [ ] Update user password
- [ ] Clear reset token and expiration
- [ ] Send password changed confirmation email

### Change Password (5 tasks)
- [ ] Implement `changePassword` service
- [ ] Verify current password
- [ ] Validate new password
- [ ] Hash and update password
- [ ] Revoke all existing refresh tokens

## Security Questions (15 tasks)

### Set Security Questions (6 tasks)
- [ ] Implement `setSecurityQuestions` service
- [ ] Validate question-answer pairs (min 3)
- [ ] Hash answers using bcrypt
- [ ] Save to user document
- [ ] Send confirmation email
- [ ] Return success response

### Verify Security Answers (5 tasks)
- [ ] Implement `verifySecurityAnswers` service
- [ ] Fetch user's security questions
- [ ] Compare provided answers with hashes
- [ ] Track verification attempts
- [ ] Return verification result

### Reset via Security Questions (4 tasks)
- [ ] Implement `resetViaSecurityQuestions` service
- [ ] Verify security answers
- [ ] Generate temporary token
- [ ] Allow password reset

## Two-Factor Authentication (20 tasks)

### Enable 2FA (7 tasks)
- [ ] Implement `enable2FA` service
- [ ] Generate TOTP secret
- [ ] Create QR code for authenticator apps
- [ ] Save secret to user document (encrypted)
- [ ] Generate backup codes
- [ ] Send confirmation email
- [ ] Return QR code and backup codes

### Verify 2FA Code (5 tasks)
- [ ] Implement `verify2FACode` service
- [ ] Fetch user's 2FA secret
- [ ] Verify TOTP code using speakeasy
- [ ] Check code not already used (replay protection)
- [ ] Return verification result

### Disable 2FA (4 tasks)
- [ ] Implement `disable2FA` service
- [ ] Verify password
- [ ] Clear 2FA secret and backup codes
- [ ] Send notification email

### Regenerate Backup Codes (4 tasks)
- [ ] Implement `regenerateBackupCodes` service
- [ ] Generate new backup codes
- [ ] Hash and save codes
- [ ] Return new codes

## Session Management (10 tasks)

### Create Session (5 tasks)
- [ ] Implement `createSession` service
- [ ] Store session data (device, IP, location)
- [ ] Set session expiration
- [ ] Link to refresh token
- [ ] Return session ID

### Revoke Session (3 tasks)
- [ ] Implement `revokeSession` service
- [ ] Invalidate refresh token
- [ ] Delete session data

### Get Active Sessions (2 tasks)
- [ ] Implement `getActiveSessions` service
- [ ] Return user's active sessions with metadata

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** User Model, Email Service
