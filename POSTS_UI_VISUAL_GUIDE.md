# 🎨 Visual Component Guide

## PostCard Component Preview

```
┌────────────────────────────────────────────────────┐
│  ┌───┐  James Beka                           ⋮   │
│  │ 👤 │  @hehe_beka • 2h ago                      │
│  └───┘                                            │
├────────────────────────────────────────────────────┤
│                                                    │
│  Just launched my new project! 🚀                 │
│  Check out the live demo at #webdev #coding      │
│  Thanks to @mentor for the guidance!              │
│                                                    │
├────────────────────────────────────────────────────┤
│                                                    │
│  ┌──────────────────────────────────────────┐    │
│  │                                           │    │
│  │         [POST IMAGE/VIDEO]                │    │
│  │                                           │    │
│  └──────────────────────────────────────────┘    │
│                                                    │
├────────────────────────────────────────────────────┤
│  ❤️ 120 likes    💬 15 comments                   │
│                                                    │
│  [❤️ Like]    [💬 Comment]    [🔗 Share]         │
└────────────────────────────────────────────────────┘
```

**States:**
- **Default**: White card (light mode) / Dark gray card (dark mode)
- **Hover**: Shadow elevation
- **Liked**: Red heart (filled)
- **Editing**: Inline textarea with Save/Cancel buttons

---

## PostCreator Component Preview

```
┌────────────────────────────────────────────────────┐
│  ┌───┐  Create Post                               │
│  │ 👤 │  Share your thoughts with your friends    │
│  └───┘                                            │
├────────────────────────────────────────────────────┤
│                                                    │
│  ┌──────────────────────────────────────────┐    │
│  │ What's on your mind?                      │    │
│  │                                           │    │
│  │                                           │    │
│  └──────────────────────────────────────────┘    │
│  150 characters                         😊       │
│                                                    │
│  [📷][🎥][📸]                         [Post →]    │
└────────────────────────────────────────────────────┘
```

**With Media Preview:**
```
┌────────────────────────────────────────────────────┐
│  ┌───┐  Create Post                               │
│  │ 👤 │  Share your thoughts with your friends    │
│  └───┘                                            │
├────────────────────────────────────────────────────┤
│  What's on your mind?                             │
│  200 characters                         😊       │
├────────────────────────────────────────────────────┤
│  ┌────────┐  ┌────────┐  ┌────────┐              │
│  │  IMG   │  │  IMG   │  │  IMG   │              │
│  │   ❌    │  │   ❌    │  │   ❌    │              │
│  └────────┘  └────────┘  └────────┘              │
│                                                    │
│  [📷][🎥][📸]                         [Post →]    │
└────────────────────────────────────────────────────┘
```

---

## MediaCarousel Component Preview

**Single Image:**
```
┌─────────────────────────────────────┐
│                                     │
│                                     │
│           [   IMAGE   ]             │
│                                     │
│                                     │
└─────────────────────────────────────┘
```

**Multiple Images:**
```
┌─────────────────────────────────────┐
│                             [3/5]   │
│                                     │
│  ◄       [   IMAGE   ]         ►    │
│                                     │
│           ○ ● ○ ○ ○                 │
└─────────────────────────────────────┘
```

**Fullscreen View:**
```
┌─────────────────────────────────────┐
│                              [×]    │
│                                     │
│                                     │
│  ◄      [  LARGE IMAGE  ]      ►    │
│                                     │
│                                     │
│              3 / 5                  │
└─────────────────────────────────────┘
```

---

## PostActions Component Preview

**Default State:**
```
┌────────────────────────────────────┐
│  ❤️ 120 likes    💬 15 comments   │
│                                    │
│  [♡ Like]  [💬 Comment]  [↗ Share] │
└────────────────────────────────────┘
```

**Liked State:**
```
┌────────────────────────────────────┐
│  ❤️ 121 likes    💬 15 comments   │
│                                    │
│  [❤️ Like]  [💬 Comment]  [↗ Share] │
└────────────────────────────────────┘
```

---

## Profile Posts Tab - List View

```
┌──────────────────────────────────────────────┐
│  Posts    Friends    Photos    [≡][⊞]       │
├──────────────────────────────────────────────┤
│                                              │
│  ┌────────────────────────────────────┐     │
│  │  Create Post Component             │     │
│  └────────────────────────────────────┘     │
│                                              │
│  ┌────────────────────────────────────┐     │
│  │  Post Card 1                       │     │
│  └────────────────────────────────────┘     │
│                                              │
│  ┌────────────────────────────────────┐     │
│  │  Post Card 2                       │     │
│  └────────────────────────────────────┘     │
│                                              │
│  ┌────────────────────────────────────┐     │
│  │  Post Card 3                       │     │
│  └────────────────────────────────────┘     │
│                                              │
└──────────────────────────────────────────────┘
```

---

## Profile Posts Tab - Grid View

```
┌──────────────────────────────────────────────┐
│  Posts    Friends    Photos    [≡][⊞]       │
├──────────────────────────────────────────────┤
│                                              │
│  ┌──────┐  ┌──────┐  ┌──────┐              │
│  │ Post │  │ Post │  │ Post │              │
│  │  1   │  │  2   │  │  3   │              │
│  │ ❤️ 12 │  │ ❤️ 5  │  │ ❤️ 8  │              │
│  └──────┘  └──────┘  └──────┘              │
│                                              │
│  ┌──────┐  ┌──────┐  ┌──────┐              │
│  │ Post │  │ Post │  │ Post │              │
│  │  4   │  │  5   │  │  6   │              │
│  │ ❤️ 3  │  │ ❤️ 15 │  │ ❤️ 7  │              │
│  └──────┘  └──────┘  └──────┘              │
│                                              │
└──────────────────────────────────────────────┘
```

---

## Interactive States

### Post Card Menu (Owner)
```
┌──────────────────────┐
│  ✏️ Edit Post        │
│  🗑️ Delete Post      │
└──────────────────────┘
```

### Post Card Menu (Other User)
```
┌──────────────────────┐
│  🚩 Report Post      │
│  🚫 Hide Post        │
└──────────────────────┘
```

### Emoji Picker
```
┌──────────────────────────────────────┐
│  😀 😂 ❤️ 👍 🎉 🔥 ✨ 💯 👏 🙌      │
│  😍 🤔 😎 🥳 💪                      │
└──────────────────────────────────────┘
```

---

## Responsive Breakpoints

### Desktop (1024px+)
- 3 columns in grid view
- Max width 640px for list view (centered)
- Full feature set

### Tablet (768px - 1023px)
- 2 columns in grid view
- Full width list view
- All features available

### Mobile (< 768px)
- 1 column in grid view
- Full width list view
- Compact action buttons
- Vertical layout for post creator

---

## Color Reference

### Light Mode
- Card Background: `#ffffff`
- Border: `#e2e8f0`
- Text: `#1e293b`
- Hover: `#f1f5f9`

### Dark Mode
- Card Background: `#1F2937`
- Border: `#374151`
- Text: `#f1f5f9`
- Hover: `#374151`

### Accent Colors
- Primary: `#0d59f2`
- Like (Active): `#ef4444`
- Success: `#10b981`
- Warning: `#f59e0b`

---

## Animation Timings

- **Hover transitions**: 200ms
- **Like animation**: 300ms
- **Modal fade**: 300ms
- **Card entrance**: 600ms
- **Skeleton loading**: 1.5s loop

---

## Accessibility Features

✅ **Keyboard Navigation**
- Tab through all interactive elements
- Enter/Space to activate buttons
- Escape to close modals

✅ **ARIA Labels**
- Descriptive button labels
- Image alt text
- Modal titles

✅ **Screen Reader Support**
- Semantic HTML
- Proper heading hierarchy
- Status announcements

✅ **Color Contrast**
- WCAG AA compliant
- High contrast in dark mode
- Clear focus indicators

---

## Performance Optimizations

✅ **Image Loading**
- Lazy loading for off-screen images
- Progressive image loading
- Thumbnail generation (future)

✅ **Code Splitting**
- Component-level splitting
- Dynamic imports for modals

✅ **State Management**
- Optimistic UI updates
- Local state for interactions
- Minimal re-renders

---

This visual guide provides a complete reference for understanding the UI components and their behavior!
