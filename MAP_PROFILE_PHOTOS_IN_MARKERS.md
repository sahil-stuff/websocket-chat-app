# Map Markers - Profile Photos Implementation

## Changes Made

Updated map markers to show **real profile photos** instead of emoji icons in circular markers.

### What Changed

**File:** `client/src/components/map/utils/customMarkerIcons.js`

### 1. Added Avatar URL Helper
```javascript
const getAvatarUrl = (avatar) => {
  if (!avatar) return null;
  if (avatar.startsWith('http')) return avatar;
  if (avatar.startsWith('/uploads')) return avatar;
  return `/uploads/avatars/${avatar}`;
};
```

Handles different avatar URL formats from backend.

### 2. Updated Marker HTML Generator
```javascript
const createMarkerHTML = (content, type, options = {}) => {
  const { avatarUrl, isOnline, ... } = options;
  
  // Show photo if available, otherwise show emoji
  const innerContent = avatarUrl 
    ? `<img src="${avatarUrl}" ... />`
    : content;
  
  // ... rest of marker HTML
}
```

**Features:**
- Shows profile photo if available
- Falls back to emoji if photo fails to load
- Maintains circular shape with border
- Shows online status indicator (green dot)
- Proper error handling with `onerror` attribute

### 3. Updated Marker Icon Functions

#### Dating Profile Markers (Pink Border)
```javascript
export const createDatingIcon = (profile) => {
  const avatarUrl = getAvatarUrl(
    profile.avatar || 
    profile.mainProfile?.avatar || 
    profile.photos?.[0]
  );
  const isOnline = profile.isOnline || profile.mainProfile?.isOnline;
  
  return L.divIcon({
    html: createMarkerHTML('💁', 'dating', { avatarUrl, isOnline }),
    // ...
  });
};
```

#### Friend Markers (Green Border)
```javascript
export const createFriendIcon = (friend, options = {}) => {
  const avatarUrl = getAvatarUrl(friend.avatar);
  const isOnline = friend.isOnline;
  
  return L.divIcon({
    html: createMarkerHTML('👤', 'friend', { avatarUrl, isOnline }),
    // ...
  });
};
```

#### Group Markers (Purple Border)
```javascript
export const createGroupIcon = (group) => {
  const avatarUrl = getAvatarUrl(group.coverImage || group.icon);
  
  return L.divIcon({
    html: createMarkerHTML('👥', 'group', { avatarUrl }),
    // ...
  });
};
```

## Visual Design

### Marker Structure
```
┌─────────────────┐
│  ╭─────────╮    │  ← Colored border (pink/green/purple)
│  │ [PHOTO] │    │  ← Profile photo (circular)
│  │    🟢   │    │  ← Online indicator (bottom-right)
│  ╰─────────╯    │
│      ▼          │  ← Tail pointing to location
└─────────────────┘
```

### Border Colors
- **Dating:** Pink (#ec4899)
- **Friends:** Green (#22c55e)
- **Groups:** Purple (#8b5cf6)
- **Events:** Orange (#f97316) - Still uses emoji
- **Business:** Blue (#3b82f6) - Still uses emoji

### Online Status Indicator
- Green dot (10px) at bottom-right
- White border (2px) for visibility
- Only shows if `isOnline === true`
- Positioned with `z-index: 10` to appear above photo

## Fallback Behavior

If profile photo fails to load or is unavailable:
1. Image `onerror` event triggers
2. Marker displays emoji instead:
   - Dating: 💁
   - Friends: 👤
   - Groups: 👥

This ensures markers always display something, even with broken image URLs.

## Data Sources

### Dating Profiles
```javascript
profile.avatar              // Primary
profile.mainProfile?.avatar // Secondary
profile.photos?.[0]         // Tertiary
```

### Friends
```javascript
friend.avatar               // Direct avatar URL
```

### Groups
```javascript
group.coverImage            // Primary
group.icon                  // Fallback
```

## Browser Compatibility

- ✅ Chrome/Edge - Full support
- ✅ Firefox - Full support
- ✅ Safari - Full support
- ✅ Mobile browsers - Full support

Uses standard `<img>` tags with inline styles, no special CSS needed.

## Performance

- Images loaded on-demand when markers render
- Browser caching applies to avatar images
- Fallback to emoji is instant (no network request)
- No impact on map performance

## Testing Checklist

- [x] Frontend builds successfully
- [ ] Dating profile markers show photos with pink border
- [ ] Friend markers show photos with green border
- [ ] Group markers show photos with purple border
- [ ] Online status indicator (green dot) appears correctly
- [ ] Fallback to emoji works when photo unavailable
- [ ] Markers maintain circular shape
- [ ] Photos are properly cropped (object-fit: cover)
- [ ] Border colors match design

## Example Markers

### Dating Profile (with photo)
- Circular photo of user
- Pink border (3px)
- Green dot if online
- Tail pointing down

### Friend (with photo)
- Circular photo of friend
- Green border (3px)
- Green dot if online
- Tail pointing down

### Group (with cover image)
- Circular group cover image
- Purple border (3px)
- Tail pointing down

## Next Steps

Test in browser to verify:
1. Profile photos appear in markers
2. Photos are circular with correct border colors
3. Online indicators show correctly
4. Fallback to emoji works
5. Markers are clickable and show detail cards

## Notes

- Event and Business markers still use emoji (by design)
- Event markers use pin shape (not circular)
- Business markers use square shape (not circular)
- Only user-related markers (dating, friends, groups) show photos
- Photos are cropped to fill circle using `object-fit: cover`
