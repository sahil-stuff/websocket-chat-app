# Voice Channels User Guide

**ChatApp Voice Channels Feature**  
**Version**: 1.0  
**Last Updated**: February 1, 2026

---

## 📖 Table of Contents

1. [Introduction](#introduction)
2. [Getting Started](#getting-started)
3. [Creating a Voice Channel](#creating-a-voice-channel)
4. [Joining a Voice Channel](#joining-a-voice-channel)
5. [Voice Chat Features](#voice-chat-features)
6. [Moderation](#moderation)
7. [Bookmarks](#bookmarks)
8. [Troubleshooting](#troubleshooting)
9. [FAQ](#faq)

---

## Introduction

Voice Channels allow you to create and join real-time voice chat rooms with friends and community members. Connect instantly, share your voice, and collaborate in real-time.

### Key Features:
- 🎤 **Real-time Voice Chat**: Crystal-clear audio with low latency
- 🖥️ **Screen Sharing**: Share your screen with participants
- 👥 **Up to 50 Participants**: Host large group conversations
- 🏷️ **Categories & Tags**: Organize channels by topic
- 🔒 **Public & Private**: Control who can join
- 👮 **Moderation Tools**: Keep your channel safe
- ⭐ **Bookmarks**: Save your favorite channels

---

## Getting Started

### System Requirements:
- **Browser**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **Microphone**: Required for voice chat
- **Internet**: Stable connection (1 Mbps minimum)
- **Permissions**: Microphone access

### First Time Setup:
1. Navigate to **Channels** page
2. Allow microphone access when prompted
3. Test your audio in settings
4. You're ready to join or create channels!

---

## Creating a Voice Channel

### Step-by-Step:

1. **Click "Create Channel"** button on Channels page

2. **Fill in Channel Details**:
   - **Name**: Give your channel a descriptive name (max 100 characters)
   - **Description**: Optional description of your channel
   - **Category**: Choose from Gaming, Study, Music, Social, Work, or Other
   - **Max Participants**: Set limit (2-50 participants)
   - **Privacy**: Public (anyone can join) or Private (invite-only)
   - **Tags**: Add up to 5 tags for discoverability

3. **Click "Create"**

4. **Share Your Channel**:
   - Copy the unique channel code
   - Share with friends
   - Send invitations directly

### Channel Code:
Every channel gets a unique 6-character code (e.g., `ABC123`). Share this code with others to let them join quickly.

### Best Practices:
- ✅ Use clear, descriptive names
- ✅ Add relevant tags for discoverability
- ✅ Set appropriate participant limits
- ✅ Choose the right category
- ❌ Don't use offensive language in names
- ❌ Don't create duplicate channels

---

## Joining a Voice Channel

### Method 1: Browse & Join
1. Go to **Channels** page
2. Browse available channels
3. Click **"Join"** button on any channel card
4. You'll be redirected to the voice room

### Method 2: Join by Code
1. Click **"Join by Code"** button
2. Enter the 6-character code
3. Click **"Join"**
4. Enter the voice room

### Method 3: Accept Invitation
1. Check your **Invitations** (bell icon)
2. Click on an invitation
3. Click **"Accept"**
4. Join the channel

### Method 4: Join from Friends List
1. See which friends are in channels
2. Click **"Join"** next to their name
3. Enter the same channel

---

## Voice Chat Features

### Basic Controls:

#### Mute/Unmute (M key)
- Click the microphone button or press **M**
- Red icon = muted
- Green icon = unmuted
- Your mute status is visible to others

#### Leave Channel (Escape key)
- Click **"Leave"** button or press **Escape**
- You'll return to the Channels page
- Your spot becomes available for others

#### Screen Sharing
1. Click **"Share Screen"** button
2. Select window/screen to share
3. Click **"Share"**
4. Click **"Stop Sharing"** when done

### Advanced Features:

#### Voice Activity Detection
- Automatic speaking indicator
- Shows who's currently talking
- Green ring around avatar when speaking

#### Audio Device Selection
- Click settings icon
- Choose your microphone
- Switch devices without reconnecting

#### Connection Quality
- View connection stats
- See latency and packet loss
- Troubleshoot audio issues

---

## Moderation

### For Channel Owners & Moderators:

#### Moderation Panel
Access the moderation panel in the voice room to manage participants.

#### Available Actions:

**Mute User**:
- Temporarily mute a disruptive user
- User can unmute themselves
- Use for minor issues

**Kick User**:
- Remove user from channel
- User can rejoin immediately
- Use for rule violations

**Ban User**:
- Permanently remove user
- User cannot rejoin
- Use for serious violations

**Promote to Moderator**:
- Give moderation powers
- Can mute/kick (but not ban)
- Owner only

**Demote to Member**:
- Remove moderation powers
- Return to regular member
- Owner only

#### How to Moderate:
1. Right-click on participant
2. Select action from menu
3. Add reason (optional)
4. Confirm action

#### Moderation Logs:
- View all moderation actions
- See who did what and when
- Export logs if needed

### Best Practices:
- ✅ Warn before taking action
- ✅ Document reasons
- ✅ Be consistent and fair
- ✅ Communicate rules clearly
- ❌ Don't abuse moderation powers
- ❌ Don't moderate without reason

---

## Bookmarks

### Save Your Favorite Channels:

**Bookmark a Channel**:
1. Click the bookmark icon (⭐) on channel card
2. Channel is added to your bookmarks
3. Access from "Bookmarks" tab

**View Bookmarks**:
1. Click "Bookmarks" in navigation
2. See all your bookmarked channels
3. Join with one click

**Remove Bookmark**:
1. Click the filled bookmark icon (⭐)
2. Channel is removed from bookmarks
3. Still visible in main channel list

---

## Troubleshooting

### Common Issues:

#### "Microphone Not Found"
**Solution**:
- Check if microphone is connected
- Allow microphone permission in browser
- Restart browser
- Check system audio settings

#### "Cannot Join Channel - Full"
**Solution**:
- Channel has reached max participants
- Wait for someone to leave
- Ask owner to increase limit

#### "Poor Audio Quality"
**Solution**:
- Check internet connection
- Close bandwidth-heavy applications
- Move closer to router
- Use wired connection if possible

#### "Echo or Feedback"
**Solution**:
- Use headphones
- Reduce speaker volume
- Check for multiple audio sources
- Mute when not speaking

#### "Cannot Hear Others"
**Solution**:
- Check your speaker/headphone volume
- Verify audio output device
- Ask others if they're muted
- Refresh the page

#### "Others Cannot Hear Me"
**Solution**:
- Check if you're muted
- Verify microphone is selected
- Test microphone in system settings
- Grant microphone permission

### Still Having Issues?
- Check [WebRTC Architecture](./WEBRTC_ARCHITECTURE.md)
- Visit our support page
- Contact support team
- Report bugs on GitHub

---

## FAQ

**Q: How many people can join a voice channel?**  
A: Between 2 and 50 participants, set by channel creator.

**Q: Can I use voice channels on mobile?**  
A: Yes! Works on Chrome Mobile and Safari iOS 14.3+. Use headphones for best experience.

**Q: Is my voice chat encrypted?**  
A: Yes, all voice data is encrypted end-to-end using WebRTC.

**Q: Can I record voice chats?**  
A: Recording is disabled by default. Channel owners can enable it in settings.

**Q: What happens if I lose connection?**  
A: You'll automatically reconnect. If reconnection fails, rejoin the channel.

**Q: Can I be in multiple channels at once?**  
A: No, you can only be in one voice channel at a time.

**Q: How do I report abuse?**  
A: Use the report button in the participant menu or contact moderators.

**Q: Are there keyboard shortcuts?**  
A: Yes! See [Keyboard Shortcuts](./KEYBOARD_SHORTCUTS.md) for full list.

**Q: Can I customize my audio settings?**  
A: Yes, click settings icon to adjust microphone, echo cancellation, and noise suppression.

**Q: What's the difference between mute and kick?**  
A: Mute silences a user temporarily. Kick removes them but they can rejoin.

---

## Tips & Tricks

### For Better Audio Quality:
- 🎧 Use headphones to prevent echo
- 🎤 Use a quality microphone
- 📶 Ensure stable internet connection
- 🔇 Mute when not speaking
- 🚪 Close unnecessary applications

### For Channel Owners:
- 📝 Set clear channel rules
- 🏷️ Use descriptive tags
- 👥 Assign trusted moderators
- 📊 Monitor channel activity
- 🔄 Update channel info regularly

### For Participants:
- 🤝 Be respectful
- 🔇 Mute when eating/typing
- 💬 Use text chat for links
- ⏰ Be mindful of time zones
- 👋 Say hello when joining

---

## Support

Need help? We're here for you!

- 📧 **Email**: support@chatapp.com
- 💬 **Discord**: discord.gg/chatapp
- 📖 **Docs**: docs.chatapp.com
- 🐛 **Bug Reports**: github.com/chatapp/issues

---

**Happy Chatting! 🎉**
