# Feature Access Control Dashboard - Design Document

## Overview

A centralized dashboard that allows organizations to enable/disable specific features of the app, enabling flexible subscription models where customers can pay for only the features they need (e.g., meetings-only, voice-only, etc.).

## Current Architecture Support

### ✅ Already Implemented

1. **Tenant Model** - Multi-tenancy with feature flags
2. **Feature Array** - List of enabled features per tenant
3. **Plan-Based Limits** - Different limits per subscription tier
4. **Middleware Support** - Authentication and authorization infrastructure

### 🔧 Needs Implementation

1. **Feature Access Middleware** - Check if tenant has access to specific features
2. **Admin Dashboard UI** - Interface to manage feature access
3. **Feature-Specific Routes** - Protect routes based on enabled features
4. **Billing Integration** - Link feature access to subscription plans

## Feature Access Control System

### 1. Enhanced Tenant Model

```javascript
// Extend existing Tenant model
const tenantSchema = new mongoose.Schema({
    // ... existing fields ...
    
    // Enhanced feature control
    featureAccess: {
        // Core Features
        messaging: {
            enabled: { type: Boolean, default: true },
            limits: {
                maxChats: { type: Number, default: 100 },
                maxGroupSize: { type: Number, default: 50 }
            }
        },
        
        // Meetings Feature
        meetings: {
            enabled: { type: Boolean, default: false },
            limits: {
                maxParticipants: { type: Number, default: 10 },
                maxDuration: { type: Number, default: 60 }, // minutes
                maxMeetingsPerMonth: { type: Number, default: 100 },
                recordingEnabled: { type: Boolean, default: false },
                screenShareEnabled: { type: Boolean, default: true }
            }
        },
        
        // Voice Channels
        voiceChannels: {
            enabled: { type: Boolean, default: false },
            limits: {
                maxChannels: { type: Number, default: 5 },
                maxParticipants: { type: Number, default: 50 },
                maxDuration: { type: Number, default: 240 } // minutes
            }
        },
        
        // Groups
        groups: {
            enabled: { type: Boolean, default: true },
            limits: {
                maxGroups: { type: Number, default: 10 },
                maxMembers: { type: Number, default: 100 }
            }
        },
        
        // Stories
        stories: {
            enabled: { type: Boolean, default: true },
            limits: {
                maxStoriesPerDay: { type: Number, default: 10 },
                maxDuration: { type: Number, default: 30 } // seconds
            }
        },
        
        // File Sharing
        fileSharing: {
            enabled: { type: Boolean, default: true },
            limits: {
                maxFileSize: { type: Number, default: 10485760 }, // 10MB
                maxStoragePerUser: { type: Number, default: 1073741824 }, // 1GB
                allowedFileTypes: [String]
            }
        },
        
        // AI Features
        aiFeatures: {
            enabled: { type: Boolean, default: false },
            limits: {
                maxRequestsPerDay: { type: Number, default: 100 }
            }
        },
        
        // Analytics
        analytics: {
            enabled: { type: Boolean, default: false },
            limits: {
                dataRetentionDays: { type: Number, default: 30 }
            }
        }
    },
    
    // Subscription plan presets
    planPresets: {
        type: String,
        enum: [
            'free',           // Basic messaging only
            'meetings-only',  // Just meetings feature
            'voice-only',     // Just voice channels
            'social',         // Messaging + Stories + Groups
            'business',       // Messaging + Meetings + Groups
            'enterprise',     // All features
            'custom'          // Custom feature selection
        ],
        default: 'free'
    }
});
```

### 2. Feature Access Middleware

```javascript
// src/middleware/featureAccess.js

/**
 * Middleware to check if tenant has access to a specific feature
 */
const checkFeatureAccess = (featureName) => {
    return async (req, res, next) => {
        try {
            const tenantId = req.user.tenant;
            const tenant = await Tenant.findById(tenantId);
            
            if (!tenant) {
                return res.status(404).json({
                    success: false,
                    message: 'Organization not found'
                });
            }
            
            // Check if feature is enabled
            const feature = tenant.featureAccess[featureName];
            
            if (!feature || !feature.enabled) {
                return res.status(403).json({
                    success: false,
                    message: `Feature '${featureName}' is not enabled for your organization`,
                    featureRequired: featureName,
                    upgradeUrl: `/upgrade?feature=${featureName}`
                });
            }
            
            // Attach feature limits to request for later use
            req.featureLimits = feature.limits;
            
            next();
        } catch (error) {
            next(error);
        }
    };
};

/**
 * Middleware to check feature usage limits
 */
const checkFeatureLimit = (featureName, limitType) => {
    return async (req, res, next) => {
        try {
            const tenantId = req.user.tenant;
            const tenant = await Tenant.findById(tenantId);
            
            const feature = tenant.featureAccess[featureName];
            const limit = feature.limits[limitType];
            
            // Get current usage (implement based on feature)
            const currentUsage = await getFeatureUsage(tenantId, featureName, limitType);
            
            if (currentUsage >= limit) {
                return res.status(429).json({
                    success: false,
                    message: `You have reached the limit for ${featureName}`,
                    limit: limit,
                    currentUsage: currentUsage,
                    upgradeUrl: `/upgrade?feature=${featureName}`
                });
            }
            
            next();
        } catch (error) {
            next(error);
        }
    };
};

module.exports = {
    checkFeatureAccess,
    checkFeatureLimit
};
```

### 3. Protected Routes Example

```javascript
// src/routes/meeting.routes.js
const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { checkFeatureAccess, checkFeatureLimit } = require('../middleware/featureAccess');
const meetingController = require('../controllers/meetingController');

// All meeting routes require 'meetings' feature to be enabled
router.use(requireAuth);
router.use(checkFeatureAccess('meetings'));

// Create meeting - check if within monthly limit
router.post('/',
    checkFeatureLimit('meetings', 'maxMeetingsPerMonth'),
    meetingController.createMeeting
);

// Join meeting - check participant limit
router.post('/:id/join',
    checkFeatureLimit('meetings', 'maxParticipants'),
    meetingController.joinMeeting
);

// Start recording - check if recording is enabled
router.post('/:id/record',
    async (req, res, next) => {
        if (!req.featureLimits.recordingEnabled) {
            return res.status(403).json({
                success: false,
                message: 'Recording is not enabled for your plan'
            });
        }
        next();
    },
    meetingController.startRecording
);

module.exports = router;
```

### 4. Frontend Feature Detection

```javascript
// client/src/hooks/useFeatureAccess.js
import { useState, useEffect } from 'react';
import api from '../services/api';

export const useFeatureAccess = (featureName) => {
    const [hasAccess, setHasAccess] = useState(false);
    const [limits, setLimits] = useState(null);
    const [loading, setLoading] = useState(true);
    
    useEffect(() => {
        const checkAccess = async () => {
            try {
                const response = await api.get(`/api/tenant/features/${featureName}`);
                setHasAccess(response.data.enabled);
                setLimits(response.data.limits);
            } catch (error) {
                setHasAccess(false);
            } finally {
                setLoading(false);
            }
        };
        
        checkAccess();
    }, [featureName]);
    
    return { hasAccess, limits, loading };
};

// Usage in components
function MeetingsPage() {
    const { hasAccess, limits, loading } = useFeatureAccess('meetings');
    
    if (loading) return <LoadingSpinner />;
    
    if (!hasAccess) {
        return (
            <UpgradePrompt
                feature="meetings"
                message="Meetings feature is not enabled for your organization"
            />
        );
    }
    
    return (
        <div>
            <h1>Meetings</h1>
            <p>Max participants: {limits.maxParticipants}</p>
            {/* Meeting UI */}
        </div>
    );
}
```

### 5. Admin Dashboard UI

```javascript
// client/src/pages/admin/FeatureManagement.jsx
import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import GlassCard from '../../components/ui/GlassCard';
import toast from 'react-hot-toast';

function FeatureManagement() {
    const [features, setFeatures] = useState(null);
    const [loading, setLoading] = useState(true);
    
    useEffect(() => {
        loadFeatures();
    }, []);
    
    const loadFeatures = async () => {
        try {
            const response = await api.get('/api/admin/features');
            setFeatures(response.data.featureAccess);
        } catch (error) {
            toast.error('Failed to load features');
        } finally {
            setLoading(false);
        }
    };
    
    const toggleFeature = async (featureName) => {
        try {
            await api.patch(`/api/admin/features/${featureName}/toggle`);
            toast.success(`${featureName} ${features[featureName].enabled ? 'disabled' : 'enabled'}`);
            loadFeatures();
        } catch (error) {
            toast.error('Failed to update feature');
        }
    };
    
    const updateLimit = async (featureName, limitName, value) => {
        try {
            await api.patch(`/api/admin/features/${featureName}/limits`, {
                [limitName]: value
            });
            toast.success('Limit updated');
            loadFeatures();
        } catch (error) {
            toast.error('Failed to update limit');
        }
    };
    
    if (loading) return <div>Loading...</div>;
    
    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold mb-6">Feature Access Control</h1>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Meetings Feature */}
                <GlassCard>
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold">Meetings</h3>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                checked={features.meetings.enabled}
                                onChange={() => toggleFeature('meetings')}
                                className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                        </label>
                    </div>
                    
                    {features.meetings.enabled && (
                        <div className="space-y-3">
                            <div>
                                <label className="text-sm text-gray-600">Max Participants</label>
                                <input
                                    type="number"
                                    value={features.meetings.limits.maxParticipants}
                                    onChange={(e) => updateLimit('meetings', 'maxParticipants', e.target.value)}
                                    className="w-full mt-1 px-3 py-2 border rounded-lg"
                                />
                            </div>
                            
                            <div>
                                <label className="text-sm text-gray-600">Max Duration (minutes)</label>
                                <input
                                    type="number"
                                    value={features.meetings.limits.maxDuration}
                                    onChange={(e) => updateLimit('meetings', 'maxDuration', e.target.value)}
                                    className="w-full mt-1 px-3 py-2 border rounded-lg"
                                />
                            </div>
                            
                            <div className="flex items-center">
                                <input
                                    type="checkbox"
                                    checked={features.meetings.limits.recordingEnabled}
                                    onChange={(e) => updateLimit('meetings', 'recordingEnabled', e.target.checked)}
                                    className="mr-2"
                                />
                                <label className="text-sm">Enable Recording</label>
                            </div>
                        </div>
                    )}
                </GlassCard>
                
                {/* Voice Channels Feature */}
                <GlassCard>
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold">Voice Channels</h3>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                checked={features.voiceChannels.enabled}
                                onChange={() => toggleFeature('voiceChannels')}
                                className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                        </label>
                    </div>
                    
                    {features.voiceChannels.enabled && (
                        <div className="space-y-3">
                            <div>
                                <label className="text-sm text-gray-600">Max Channels</label>
                                <input
                                    type="number"
                                    value={features.voiceChannels.limits.maxChannels}
                                    onChange={(e) => updateLimit('voiceChannels', 'maxChannels', e.target.value)}
                                    className="w-full mt-1 px-3 py-2 border rounded-lg"
                                />
                            </div>
                        </div>
                    )}
                </GlassCard>
                
                {/* Add more feature cards as needed */}
            </div>
        </div>
    );
}

export default FeatureManagement;
```

## Use Case: Meetings-Only Organization

### Scenario
A company wants to use only the meetings feature from your app, not messaging, stories, or other features.

### Implementation

**1. Create Tenant with Meetings-Only Plan**
```javascript
const tenant = await Tenant.create({
    name: 'Acme Corporation',
    slug: 'acme-corp',
    planPresets: 'meetings-only',
    featureAccess: {
        messaging: { enabled: false },
        meetings: {
            enabled: true,
            limits: {
                maxParticipants: 100,
                maxDuration: 240,
                maxMeetingsPerMonth: 1000,
                recordingEnabled: true,
                screenShareEnabled: true
            }
        },
        voiceChannels: { enabled: false },
        groups: { enabled: false },
        stories: { enabled: false },
        fileSharing: {
            enabled: true, // Allow file sharing in meetings
            limits: {
                maxFileSize: 52428800 // 50MB
            }
        }
    }
});
```

**2. Frontend Adapts Automatically**
```javascript
// Navigation only shows enabled features
function MainLayout() {
    const { hasAccess: hasMeetings } = useFeatureAccess('meetings');
    const { hasAccess: hasMessaging } = useFeatureAccess('messaging');
    const { hasAccess: hasVoice } = useFeatureAccess('voiceChannels');
    
    return (
        <nav>
            {hasMessaging && <NavLink to="/chat">Chat</NavLink>}
            {hasMeetings && <NavLink to="/meetings">Meetings</NavLink>}
            {hasVoice && <NavLink to="/voice">Voice</NavLink>}
        </nav>
    );
}
```

**3. API Routes Protected**
```javascript
// Meetings routes work
POST /api/meetings → ✅ Allowed

// Messaging routes blocked
POST /api/messages → ❌ 403 Forbidden
GET /api/chats → ❌ 403 Forbidden

// Stories routes blocked
POST /api/stories → ❌ 403 Forbidden
```

## Pricing Model Example

```javascript
const pricingPlans = {
    'meetings-only': {
        name: 'Meetings Only',
        price: 15, // per user/month
        features: {
            meetings: {
                enabled: true,
                maxParticipants: 100,
                maxDuration: 240,
                recordingEnabled: true
            }
        }
    },
    
    'voice-only': {
        name: 'Voice Channels Only',
        price: 10, // per user/month
        features: {
            voiceChannels: {
                enabled: true,
                maxChannels: 20,
                maxParticipants: 50
            }
        }
    },
    
    'business': {
        name: 'Business Suite',
        price: 25, // per user/month
        features: {
            messaging: { enabled: true },
            meetings: { enabled: true },
            groups: { enabled: true },
            fileSharing: { enabled: true }
        }
    },
    
    'enterprise': {
        name: 'Enterprise All-Access',
        price: 50, // per user/month
        features: {
            // All features enabled
        }
    }
};
```

## Benefits

1. **Flexible Monetization** - Charge for specific features
2. **Lower Barrier to Entry** - Organizations can start with just what they need
3. **Upsell Opportunities** - Easy to upgrade and add features
4. **Resource Optimization** - Don't run unused features
5. **Competitive Advantage** - Unique "à la carte" pricing model

## Next Steps

1. Implement feature access middleware
2. Create admin dashboard UI
3. Add feature usage tracking
4. Integrate with billing system
5. Add feature upgrade flows
6. Create pricing page with feature comparison

---

**Status**: Design Complete - Ready for Implementation
**Estimated Time**: 2-3 weeks
**Priority**: High (enables new revenue streams)
