/**
 * Models Index
 * 
 * Central export point for all Mongoose models
 * 
 * @module models
 */

const User = require('./User');
const Story = require('./Story');
const Chat = require('./Chat');
const DeletedChat = require('./DeletedChat');
const Message = require('./Message');
const MessageDeliveryQueue = require('./MessageDeliveryQueue');
const Community = require('./Community');
const Post = require('./Post');
const Location = require('./Location');
const Notification = require('./Notification');
const CallLog = require('./CallLog');
const Group = require('./Group');
const GroupMember = require('./GroupMember');
const GroupMessage = require('./GroupMessage');
const GroupInvite = require('./GroupInvite');
const GroupJoinRequest = require('./GroupJoinRequest');
// Channel model (formerly VoiceChannel) - supports meetings, webinars, classes, events
const Channel = require('./VoiceChannel'); // File still named VoiceChannel.js for now
const VoiceRoom = require('./VoiceRoom'); // Casual voice channels (audio-only, drop-in/out)
const VoiceChannelInvitation = require('./VoiceChannelInvitation');
const VoiceChannelParticipant = require('./VoiceChannelParticipant');
const VoiceChannelAuditLog = require('./VoiceChannelAuditLog');
const ModerationLog = require('./ModerationLog');
const MissedCall = require('./MissedCall');
const Vlog = require('./Vlog');
const LocalEvent = require('./LocalEvent');
const FriendRequest = require('./FriendRequest');
const Friendship = require('./Friendship');
const Comment = require('./Comment');
const SocialProfile = require('./SocialProfile');
const UserSettings = require('./UserSettings');
const SecurityQuestion = require('./SecurityQuestion');
const MeetingMessage = require('./MeetingMessage');
const BreakoutRoom = require('./BreakoutRoom');
const WhiteboardData = require('./WhiteboardData');
const MeetingRecording = require('./MeetingRecording');

// Maps & Location-Based Services Models
const UserPreference = require('./UserPreference');
const Match = require('./Match');
const DiscoveryAction = require('./DiscoveryAction');
const Business = require('./Business');
const Promotion = require('./Promotion');
const Event = require('./Event');
const EventRSVP = require('./EventRSVP');
const Review = require('./Review');
const Geofence = require('./Geofence');
const GeofenceEvent = require('./GeofenceEvent');
const LocationBookmark = require('./LocationBookmark');
const LocationAnalytics = require('./LocationAnalytics');

// Dual-Profile Dating System Models
const DatingProfile = require('./DatingProfile');
const DatingLocation = require('./DatingLocation');

// Meetings Engagement Models
const Poll = require('./Poll');
const Question = require('./Question');

// Unified Map Services Model
const MapService = require('./MapService');

module.exports = {
    User,
    Story,
    Chat,
    Message,
    Community,
    Post,
    Location,
    Notification,
    CallLog,
    Group,
    GroupMember,
    GroupMessage,
    GroupInvite,
    GroupJoinRequest,
    Channel, // Generic channel model (meetings, webinars, classes, events)
    VoiceChannel: Channel, // Backward compatibility alias
    VoiceRoom, // Casual voice channels (audio-only, drop-in/out)
    VoiceChannelInvitation,
    VoiceChannelParticipant,
    VoiceChannelAuditLog,
    ModerationLog,
    MissedCall,
    Vlog,
    LocalEvent,
    FriendRequest,
    Friendship,
    Comment,
    SocialProfile,
    UserSettings,
    SecurityQuestion,
    MeetingMessage,
    BreakoutRoom,
    WhiteboardData,
    MeetingRecording,
    // Maps & Location-Based Services
    UserPreference,
    Match,
    DiscoveryAction,
    Business,
    Promotion,
    Event,
    EventRSVP,
    Review,
    Geofence,
    GeofenceEvent,
    LocationBookmark,
    LocationAnalytics,
    // Dual-Profile Dating System
    DatingProfile,
    DatingLocation,
    // Meetings Engagement
    Poll,
    Question,
    // Unified Map Services
    MapService,
    // Subscriptions
    Subscription: require('./Subscription'),
    // Store-and-Forward Transient Queue
    MessageDeliveryQueue,
    // Server Chat Deletion Tombstone
    DeletedChat
};
