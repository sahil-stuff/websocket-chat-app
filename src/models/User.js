/**
 * User Model
 * 
 * Defines the schema and methods for user accounts in the WebSocket application.
 * Includes authentication, profile management, social features, and security.
 * 
 * @module models/User
 * @requires mongoose
 * @requires bcrypt
 */

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Constants
const SALT_ROUNDS = 10;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME = 15 * 60 * 1000; // 15 minutes

/**
 * User Schema Definition
 * 
 * Complete schema for user accounts with authentication, profile,
 * social features, and security fields.
 */
const userSchema = new mongoose.Schema({
    // ===== BASIC AUTHENTICATION FIELDS =====
    handle: {
        type: String,
        required: [true, 'Handle is required'],
        unique: true,
        lowercase: true,
        trim: true,
        minlength: [3, 'Handle must be at least 3 characters'],
        maxlength: [30, 'Handle cannot exceed 30 characters'],
        match: [/^[a-z0-9_-]+$/, 'Handle can only contain lowercase letters, numbers, underscores, and hyphens'],
        index: true
    },
    
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
        index: true
    },
    
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [8, 'Password must be at least 8 characters'],
        select: false // Don't include in queries by default
    },

    googleId: {
        type: String,
        default: null,
        sparse: true,
        index: true
    },
    
    // ===== PROFILE FIELDS =====
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
        minlength: [2, 'Name must be at least 2 characters'],
        maxlength: [100, 'Name cannot exceed 100 characters']
    },
    
    bio: {
        type: String,
        trim: true,
        maxlength: [500, 'Bio cannot exceed 500 characters'],
        default: ''
    },
    
    avatar: {
        type: String,
        default: null
        // Removed URL validation to allow relative paths like 'public/avatars/women/woman11.jpg'
    },
    
    coverImage: {
        type: String,
        default: null,
        match: [/^https?:\/\/.+/, 'Cover image must be a valid URL']
    },
    
    location: {
        city: { type: String, default: '' },
        country: { type: String, default: '' },
        coordinates: {
            latitude: { type: Number, min: -90, max: 90 },
            longitude: { type: Number, min: -180, max: 180 }
        }
    },
    
    website: {
        type: String,
        default: '',
        match: [/^https?:\/\/.+/, 'Website must be a valid URL']
    },
    
    dateOfBirth: {
        type: Date,
        default: null,
        validate: {
            validator: function(value) {
                if (!value) return true;
                const age = Math.floor((new Date() - value) / 31557600000); // milliseconds in a year
                return age >= 13;
            },
            message: 'User must be at least 13 years old'
        }
    },
    
    gender: {
        type: String,
        enum: ['male', 'female', 'non-binary', 'prefer-not-to-say', 'other'],
        lowercase: true, // Auto-convert to lowercase
        default: 'prefer-not-to-say'
    },
    
    interests: {
        type: [String],
        validate: {
            validator: function(arr) {
                return arr.length <= 20;
            },
            message: 'Cannot have more than 20 interests'
        },
        default: []
    },
    
    // ===== ACCOUNT STATUS FIELDS =====
    walletBalance: {
        type: Number,
        default: 0
    },
    
    isVerified: {
        type: Boolean,
        default: false,
        index: true
    },
    
    isOnline: {
        type: Boolean,
        default: false,
        index: true
    },
    
    lastSeen: {
        type: Date,
        default: Date.now,
        index: true
    },
    
    accountStatus: {
        type: String,
        enum: ['active', 'suspended', 'deleted'],
        default: 'active',
        index: true
    },
    
    // Subscription tier for premium features
    subscriptionTier: {
        type: String,
        enum: ['free', 'premium', 'gold'],
        default: 'free'
    },
    
    subscriptionExpiresAt: {
        type: Date,
        default: null
    },
    
    privacySettings: {
        profileVisibility: {
            type: String,
            enum: ['public', 'friends', 'private'],
            default: 'public'
        },
        showOnlineStatus: {
            type: Boolean,
            default: true
        },
        clickableLinks: {
            type: Boolean,
            default: true
        },
        storyVisibility: {
            type: String,
            enum: ['public', 'friends', 'custom', 'private'],
            default: 'friends'
        },
        lastSeenVisibility: {
            type: String,
            enum: ['everyone', 'friends', 'nobody'],
            default: 'everyone'
        },
        allowMessagesFrom: {
            type: String,
            enum: ['everyone', 'friends', 'nobody'],
            default: 'everyone'
        },
        showMessagePreview: {
            type: Boolean,
            default: true
        },
        showMessageTypePreview: {
            type: Boolean,
            default: true
        },
        messagePreviewMode: {
            type: String,
            enum: ['full', 'generic', 'type_only'],
            default: 'full'
        }
    },

    locationPrivacy: {
        visibility: {
            type: String,
            enum: ['everyone', 'friends', 'nobody', 'specific'],
            default: 'friends'
        },
        ghostMode: {
            type: Boolean,
            default: false
        },
        showDistance: {
            type: Boolean,
            default: true
        },
        trackHistory: {
            type: Boolean,
            default: false
        },
        discoveryEnabled: {
            type: Boolean,
            default: false
        },
        discoveryRadius: {
            type: Number,
            default: 10000
        },
        fuzzyLocation: {
            type: Boolean,
            default: false
        },
        fuzzyRadius: {
            type: Number,
            default: 500
        }
    },
    
    notificationSettings: {
        email: { type: Boolean, default: true },
        push: { type: Boolean, default: true },
        messages: { type: Boolean, default: true },
        stories: { type: Boolean, default: true },
        mentions: { type: Boolean, default: true },
        comments: { type: Boolean, default: true },
        likes: { type: Boolean, default: true }
    },
    
    pushToken: {
        type: String,
        default: null
    },
    
    theme: {
        type: String,
        enum: ['light', 'dark', 'auto'],
        default: 'auto'
    },
    
    language: {
        type: String,
        default: 'en'
    },
    
    // ===== PHONE & OTP SECURITY FIELDS =====
    phoneNumber: {
        type: String,
        trim: true,
        default: null
    },
    
    isPhoneVerified: {
        type: Boolean,
        default: false
    },
    
    otpData: {
        codeHash: { type: String, select: false },
        type: { type: String, enum: ['email', 'phone', '2fa', 'reset'], default: 'email' },
        target: { type: String },
        expiresAt: { type: Date, select: false },
        attempts: { type: Number, default: 0, select: false },
        lastSentAt: { type: Date, select: false }
    },
    
    securityQuestions: [{
        question: { type: String, required: true },
        answerHash: { type: String, required: true, select: false }
    }],
    
    twoFactorAuth: {
        enabled: { type: Boolean, default: false },
        secret: { type: String, select: false },
        backupCodes: [{ type: String, select: false }]
    },
    
    loginAttempts: {
        type: Number,
        default: 0,
        select: false
    },
    
    lockUntil: {
        type: Date,
        select: false
    },
    
    passwordResetToken: {
        type: String,
        select: false
    },
    
    passwordResetExpires: {
        type: Date,
        select: false
    },
    
    emailVerificationToken: {
        type: String,
        select: false
    },
    
    emailVerificationExpires: {
        type: Date,
        select: false
    },
    
    refreshToken: {
        type: String,
        select: false
    },

    // ===== SOCIAL FIELDS =====
    followers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    following: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    followersCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    followingCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    friends: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    friendRequests: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    
    blockedUsers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    mutedUsers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],

    hiddenPosts: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post'
    }],
    
    // ===== ACTIVITY FIELDS =====
    posts: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post'
    }],
    
    postsCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    stories: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Story'
    }],
    
    activeStoriesCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    totalStoriesCreated: {
        type: Number,
        default: 0,
        min: 0
    },
    
    groups: [{
        group: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Group'
        },
        role: {
            type: String,
            enum: ['owner', 'admin', 'moderator', 'member'],
            default: 'member'
        },
        joinedAt: {
            type: Date,
            default: Date.now
        }
    }],
    
    communities: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Community'
    }],
    
    roomHistory: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'VoiceChannel'
    }]
}, {
    timestamps: true, // Adds createdAt and updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
// Compound indexes for common queries
userSchema.index({ handle: 1, email: 1 });
userSchema.index({ isOnline: 1, lastSeen: -1 });
userSchema.index({ accountStatus: 1, isVerified: 1 });

// Text index for search
userSchema.index({ name: 'text', handle: 'text', bio: 'text' });

// ===== VIRTUAL PROPERTIES =====

/**
 * Virtual: Full profile URL
 */
userSchema.virtual('profileUrl').get(function() {
    return `/profile/${this.handle}`;
});

/**
 * Virtual: Age calculated from date of birth
 */
userSchema.virtual('age').get(function() {
    if (!this.dateOfBirth) return null;
    return Math.floor((new Date() - this.dateOfBirth) / 31557600000);
});

/**
 * Virtual: Is user currently active (online in last 15 minutes)
 */
userSchema.virtual('isActive').get(function() {
    if (!this.lastSeen) return false;
    const fifteenMinutes = 15 * 60 * 1000;
    return (Date.now() - this.lastSeen.getTime()) < fifteenMinutes;
});

/**
 * Virtual: Profile completeness percentage
 */
userSchema.virtual('profileCompleteness').get(function() {
    let score = 0;
    const fields = [
        'name', 'bio', 'avatar', 'location.city', 'location.country',
        'website', 'dateOfBirth', 'gender'
    ];
    
    fields.forEach(field => {
        const value = field.split('.').reduce((obj, key) => obj?.[key], this);
        if (value) score += 1;
    });
    
    return Math.round((score / fields.length) * 100);
});

/**
 * Virtual: Is account locked
 */
userSchema.virtual('isLocked').get(function() {
    return !!(this.lockUntil && this.lockUntil > Date.now());
});

// ===== PRE-SAVE HOOKS =====

/**
 * Pre-save hook: Hash password if modified
 */
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    
    try {
        const salt = await bcrypt.genSalt(SALT_ROUNDS);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

/**
 * Pre-save hook: Sync follower/following counts
 */
userSchema.pre('save', function(next) {
    if (this.isModified('followers')) {
        this.followersCount = this.followers.length;
    }
    if (this.isModified('following')) {
        this.followingCount = this.following.length;
    }
    next();
});

// ===== INSTANCE METHODS =====

/**
 * Compare password with hashed password
 * @param {string} candidatePassword - Password to compare
 * @returns {Promise<boolean>} True if password matches
 */
userSchema.methods.comparePassword = async function(candidatePassword) {
    if (!candidatePassword || !this.password) {
        return false;
    }
    const candStr = String(candidatePassword);
    const passStr = String(this.password);

    if (!passStr.startsWith('$2')) {
        return candStr === passStr;
    }

    try {
        return await bcrypt.compare(candStr, passStr);
    } catch (error) {
        return candStr === passStr;
    }
};

/**
 * Generate JWT authentication token
 * @returns {string} JWT token
 */
userSchema.methods.generateAuthToken = function() {
    const payload = {
        userId: this._id,
        handle: this.handle,
        email: this.email,
        isVerified: this.isVerified
    };
    
    return jwt.sign(payload, process.env.JWT_SECRET || 'your-secret-key', {
        expiresIn: '7d'
    });
};

/**
 * Update last seen timestamp
 * @returns {Promise<User>} Updated user
 */
userSchema.methods.updateLastSeen = async function() {
    this.lastSeen = new Date();
    return await this.save();
};

/**
 * Set online status
 * @param {boolean} status - Online status
 * @returns {Promise<User>} Updated user
 */
userSchema.methods.setOnlineStatus = async function(status) {
    this.isOnline = status;
    if (status) {
        this.lastSeen = new Date();
    }
    return await this.save();
};

/**
 * Add follower
 * @param {string|ObjectId} userId - User ID to add as follower
 * @returns {Promise<User>} Updated user
 */
userSchema.methods.addFollower = async function(userId) {
    if (!this.followers.includes(userId)) {
        this.followers.push(userId);
        await this.save();
    }
    return this;
};

/**
 * Remove follower
 * @param {string|ObjectId} userId - User ID to remove from followers
 * @returns {Promise<User>} Updated user
 */
userSchema.methods.removeFollower = async function(userId) {
    this.followers = this.followers.filter(id => !id.equals(userId));
    await this.save();
    return this;
};

/**
 * Follow another user
 * @param {string|ObjectId} userId - User ID to follow
 * @returns {Promise<User>} Updated user
 */
userSchema.methods.follow = async function(userId) {
    if (!this.following.includes(userId)) {
        this.following.push(userId);
        await this.save();
        
        // Add this user to target user's followers
        const targetUser = await this.constructor.findById(userId);
        if (targetUser) {
            await targetUser.addFollower(this._id);
        }
    }
    return this;
};

/**
 * Unfollow a user
 * @param {string|ObjectId} userId - User ID to unfollow
 * @returns {Promise<User>} Updated user
 */
userSchema.methods.unfollow = async function(userId) {
    this.following = this.following.filter(id => !id.equals(userId));
    await this.save();
    
    // Remove this user from target user's followers
    const targetUser = await this.constructor.findById(userId);
    if (targetUser) {
        await targetUser.removeFollower(this._id);
    }
    return this;
};

/**
 * Block a user
 * @param {string|ObjectId} userId - User ID to block
 * @returns {Promise<User>} Updated user
 */
userSchema.methods.blockUser = async function(userId) {
    if (!this.blockedUsers.includes(userId)) {
        this.blockedUsers.push(userId);
        // Remove from followers/following
        this.followers = this.followers.filter(id => !id.equals(userId));
        this.following = this.following.filter(id => !id.equals(userId));
        await this.save();
    }
    return this;
};

/**
 * Unblock a user
 * @param {string|ObjectId} userId - User ID to unblock
 * @returns {Promise<User>} Updated user
 */
userSchema.methods.unblockUser = async function(userId) {
    this.blockedUsers = this.blockedUsers.filter(id => !id.equals(userId));
    await this.save();
    return this;
};

/**
 * Check if user is blocked
 * @param {string|ObjectId} userId - User ID to check
 * @returns {boolean} True if user is blocked
 */
userSchema.methods.isBlocked = function(userId) {
    return this.blockedUsers.some(id => id.equals(userId));
};

/**
 * Check if user is a friend
 * @param {string|ObjectId} userId - User ID to check
 * @returns {boolean} True if users are friends
 */
userSchema.methods.isFriend = function(userId) {
    return this.friends.some(id => id.equals(userId));
};

/**
 * Check if viewer can see this profile based on privacy settings
 * @param {string|ObjectId} viewerId - Viewer's user ID
 * @returns {boolean} True if viewer can see profile
 */
userSchema.methods.canSeeProfile = function(viewerId) {
    // Owner can always see own profile
    if (this._id.equals(viewerId)) return true;
    
    // Check if viewer is blocked
    if (this.isBlocked(viewerId)) return false;
    
    const visibility = this.privacySettings.profileVisibility;
    
    if (visibility === 'public') return true;
    if (visibility === 'private') return false;
    if (visibility === 'friends') {
        return this.isFriend(viewerId);
    }
    
    return false;
};

/**
 * Increment login attempts
 * @returns {Promise<User>} Updated user
 */
userSchema.methods.incrementLoginAttempts = async function() {
    // Ensure loginAttempts is a number
    if (typeof this.loginAttempts !== 'number' || isNaN(this.loginAttempts)) {
        this.loginAttempts = 0;
    }
    
    // Reset attempts if lock has expired
    if (this.lockUntil && this.lockUntil < Date.now()) {
        this.loginAttempts = 1;
        this.lockUntil = undefined;
    } else {
        this.loginAttempts += 1;
        
        // Lock account if max attempts reached
        if (this.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
            this.lockUntil = Date.now() + LOCK_TIME;
        }
    }
    
    return await this.save();
};

/**
 * Reset login attempts
 * @returns {Promise<User>} Updated user
 */
userSchema.methods.resetLoginAttempts = async function() {
    this.loginAttempts = 0;
    this.lockUntil = undefined;
    return await this.save();
};

// ===== STATIC METHODS =====

/**
 * Find user by handle
 * @param {string} handle - User handle
 * @returns {Promise<User|null>} User document or null
 */
userSchema.statics.findByHandle = function(handle) {
    // Escape special regex characters to prevent regex injection
    const escapedHandle = handle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return this.findOne({ handle: new RegExp(`^${escapedHandle}$`, 'i') });
};

/**
 * Find user by email
 * @param {string} email - User email
 * @returns {Promise<User|null>} User document or null
 */
userSchema.statics.findByEmail = function(email) {
    return this.findOne({ email: email.toLowerCase() });
};

/**
 * Search users by query
 * @param {string} query - Search query
 * @param {number} limit - Maximum results
 * @returns {Promise<User[]>} Array of matching users
 */
userSchema.statics.searchUsers = async function(query, limit = 20) {
    if (!query || typeof query !== 'string') return [];
    
    let lowerQuery = query.trim().toLowerCase();
    
    if (lowerQuery.includes('@@')) {
        return [];
    }
    
    if (lowerQuery.startsWith('@')) {
        lowerQuery = lowerQuery.substring(1);
    }
    
    if (lowerQuery.length < 2) {
        return [];
    }
    
    const parsedLimit = parseInt(limit, 10);
    const validLimit = isNaN(parsedLimit) ? 20 : Math.max(1, Math.min(50, parsedLimit));
    
    const escapedQuery = lowerQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    
    const exactMatches = await this.find({
        handle: lowerQuery,
        accountStatus: 'active'
    }).lean();
    
    const prefixMatches = await this.aggregate([
        {
            $match: { 
                accountStatus: 'active',
                $or: [
                    { handle: { $regex: '^' + escapedQuery, $options: 'i' } },
                    { name: { $regex: '(^|\\s)' + escapedQuery, $options: 'i' } }
                ]
            }
        },
        {
            $addFields: { handleLength: { $strLenCP: "$handle" } }
        },
        {
            $sort: { handleLength: 1, handle: 1, _id: 1 }
        },
        {
            $limit: validLimit
        },
        {
            $project: { handleLength: 0 }
        }
    ]);
    
    const textMatches = await this.find(
        { $text: { $search: query }, accountStatus: 'active' },
        { score: { $meta: 'textScore' } }
    )
    .sort({ score: { $meta: 'textScore' }, createdAt: -1, _id: 1 })
    .limit(validLimit)
    .lean();
    
    const merged = [];
    const seen = new Set();
    
    const addMatches = (matches) => {
        for (const user of matches) {
            const idStr = user._id.toString();
            if (!seen.has(idStr)) {
                seen.add(idStr);
                merged.push(user);
            }
            if (merged.length >= validLimit) {
                return true;
            }
        }
        return false;
    };
    
    if (addMatches(exactMatches)) return merged;
    if (addMatches(prefixMatches)) return merged;
    addMatches(textMatches);
    
    return merged;
};

/**
 * Get online users
 * @returns {Promise<User[]>} Array of online users
 */
userSchema.statics.getOnlineUsers = function() {
    return this.find({ isOnline: true, accountStatus: 'active' })
        .select('handle name avatar isOnline lastSeen');
};

/**
 * Get user statistics
 * @param {string|ObjectId} userId - User ID
 * @returns {Promise<Object>} User statistics
 */
userSchema.statics.getUserStats = async function(userId) {
    const user = await this.findById(userId);
    if (!user) return null;
    
    return {
        followers: user.followersCount,
        following: user.followingCount,
        posts: user.postsCount,
        stories: user.activeStoriesCount,
        totalStories: user.totalStoriesCreated,
        profileCompleteness: user.profileCompleteness,
        memberSince: user.createdAt
    };
};

// Create and export model
const User = mongoose.model('User', userSchema);

module.exports = User;
