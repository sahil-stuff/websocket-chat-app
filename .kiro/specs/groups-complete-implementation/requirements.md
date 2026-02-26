# Enterprise Groups - Complete Implementation Requirements

## Overview

Complete the Enterprise Groups feature based on the architecture defined in `architecture/11-enterprise-groups/`. This spec maps what's already implemented vs what needs to be built.

---

## Implementation Status

### ✅ Backend - COMPLETE

#### Models (5/5) ✅
- ✅ Group.js
- ✅ GroupMember.js
- ✅ GroupMessage.js
- ✅ GroupInvite.js
- ✅ GroupJoinRequest.js

#### Services (5/5) ✅
- ✅ groupService.js (CRUD, settings, archive, search)
- ✅ groupMemberService.js (add, remove, roles, mute, ban)
- ✅ groupMessageService.js (send, edit, delete, reactions, pin, search)
- ✅ groupInviteService.js (create, validate, join)
- ✅ groupPermissionService.js (RBAC)

#### Controllers (1/1) ✅
- ✅ groupController.js (all endpoints)

#### Routes (1/1) ✅
- ✅ group.routes.js (all API endpoints)

#### WebSocket (1/1) ✅
- ✅ groupHandlers.js (real-time events)

### ⚠️ Frontend - PARTIALLY COMPLETE

#### Services (2/2) ✅
- ✅ groupService.js (all API calls defined)
- ✅ socketService.js (group events integrated)

#### Components (4/10) ⚠️
- ✅ GroupCard.jsx
- ✅ CreateGroupModal.jsx
- ✅ GroupMemberCard.jsx
- ✅ GroupMemberList.jsx
- ❌ GroupSettings.jsx (MISSING)
- ❌ GroupInviteModal.jsx (MISSING)
- ❌ GroupMessageList.jsx (MISSING)
- ❌ GroupMessageInput.jsx (MISSING)
- ❌ GroupMemberManagement.jsx (MISSING)
- ❌ GroupDiscovery.jsx (MISSING)

#### Pages (2/3) ⚠️
- ✅ Groups.jsx (list view - NEEDS FIXES)
- ✅ GroupChat.jsx (chat view - NEEDS COMPLETION)
- ❌ GroupSettings.jsx page (MISSING)

---

## Critical Issues to Fix First

### Issue 1: Groups Not Displaying After Creation ❌

**Problem**: API response interceptor unwraps response, causing data extraction mismatch

**Current Code**:
```javascript
// api.js has interceptor that returns response.data
api.interceptors.response.use(
  (response) => response.data,  // Unwraps response
  ...
)

// Groups.jsx tries to access response.data.data
const newGroup = response.data.data  // ❌ Undefined!
```

**Fix**: Update Groups.jsx to correctly extract data
```javascript
// Backend returns: { success: true, data: <group> }
// After interceptor: response = { success: true, data: <group> }
const newGroup = response.data  // ✅ Correct!
```

**Status**: ✅ FIXED (in previous changes)

### Issue 2: Modal Not Closing After Creation ❌

**Problem**: Modal close was conditional on success check that might fail

**Fix**: Close modal immediately after successful API response

**Status**: ✅ FIXED (in previous changes)

---

## Phase 1: Fix Core Issues (Priority: P0)

### Task 1.1: Test and Verify Groups Display Fix
**Estimated Time**: 30 minutes

**Steps**:
1. Clear Vite cache: `rm -rf client/node_modules/.vite`
2. Rebuild: `cd client && npm run build`
3. Test in incognito window
4. Create new group
5. Verify:
   - ✅ Modal closes
   - ✅ Group appears in list
   - ✅ Success toast shows
   - ✅ No console errors

**Acceptance Criteria**:
- [ ] Groups display after creation
- [ ] Modal closes automatically
- [ ] No console errors
- [ ] Real-time updates work

---

## Phase 2: Complete Group Chat with Media Support (Priority: P0)

### NEW REQUIREMENTS - Media Sharing

**Media Types to Support**:
1. **Images**: JPEG, PNG, GIF, WebP
2. **Documents**: PDF, DOCX, XLSX, TXT
3. **Videos**: MP4, WebM (short clips)
4. **Audio**: Voice messages (WebM, MP3)
5. **Files**: General file upload with size limits

**Media Features**:
- Drag & drop upload
- Preview before sending
- Thumbnail generation
- Download button
- File size validation
- Type validation
- Progress indicator
- Multiple file upload

### Task 2.1: Build GroupMessageList Component
**Estimated Time**: 4 hours (updated)

**Requirements**:
- Display messages in chronological order
- Show sender avatar and name
- Support message types:
  - ✅ Text messages
  - ✅ Image messages (with lightbox)
  - ✅ Video messages (with player)
  - ✅ Audio messages (with player)
  - ✅ Document messages (with download)
  - ✅ Voice messages (with waveform)
- Show timestamps
- Display reactions
- Show reply context
- Highlight mentions
- Show pinned messages indicator
- Infinite scroll pagination
- Loading states
- Media lazy loading

**Component Structure**:
```jsx
<GroupMessageList
  groupId={groupId}
  messages={messages}
  currentUserId={user._id}
  onLoadMore={handleLoadMore}
  onReply={handleReply}
  onReact={handleReact}
  onEdit={handleEdit}
  onDelete={handleDelete}
  onPin={handlePin}
  onDownload={handleDownload}
/>

// Message types
<TextMessage content={message.content} />
<ImageMessage src={message.attachments[0].url} onClick={openLightbox} />
<VideoMessage src={message.attachments[0].url} />
<AudioMessage src={message.attachments[0].url} />
<VoiceMessage src={message.attachments[0].url} duration={message.attachments[0].duration} />
<DocumentMessage file={message.attachments[0]} onDownload={handleDownload} />
```

**Acceptance Criteria**:
- [ ] Messages display correctly
- [ ] All media types render
- [ ] Images open in lightbox
- [ ] Videos play inline
- [ ] Audio plays with controls
- [ ] Voice messages show waveform
- [ ] Documents show with download button
- [ ] Infinite scroll works
- [ ] Reactions display and update
- [ ] Reply context shows
- [ ] Mentions highlighted
- [ ] Pinned messages marked
- [ ] Loading states show
- [ ] No performance issues with 100+ messages
- [ ] Media lazy loads

### Task 2.2: Build GroupMessageInput Component with Media Upload
**Estimated Time**: 4 hours (updated)

**Requirements**:
- Text input with auto-resize
- Emoji picker
- File upload button with type selection:
  - 📷 Images
  - 📹 Videos
  - 📄 Documents
  - 🎤 Voice message recorder
- Drag & drop zone
- File preview before sending
- Multiple file selection
- File size validation (per tier)
- File type validation
- Upload progress indicator
- Voice message recording:
  - Record button
  - Recording indicator
  - Waveform visualization
  - Duration counter
  - Cancel/Send options
- Mention autocomplete (@username)
- Reply indicator
- Send button
- Character count
- Typing indicator emission

**Component Structure**:
```jsx
<GroupMessageInput
  groupId={groupId}
  replyTo={replyTo}
  onSend={handleSend}
  onTyping={handleTyping}
  onCancelReply={() => setReplyTo(null)}
>
  <TextArea
    value={message}
    onChange={handleChange}
    onKeyPress={handleKeyPress}
    placeholder="Type a message..."
  />
  
  <Toolbar>
    <EmojiPickerButton onClick={toggleEmojiPicker} />
    
    <FileUploadButton>
      <Menu>
        <MenuItem onClick={() => openFileDialog('image')}>
          <Icon name="image" /> Images
        </MenuItem>
        <MenuItem onClick={() => openFileDialog('video')}>
          <Icon name="videocam" /> Videos
        </MenuItem>
        <MenuItem onClick={() => openFileDialog('document')}>
          <Icon name="description" /> Documents
        </MenuItem>
        <MenuItem onClick={startVoiceRecording}>
          <Icon name="mic" /> Voice Message
        </MenuItem>
      </Menu>
    </FileUploadButton>
    
    <SendButton onClick={handleSend} disabled={!canSend} />
  </Toolbar>
  
  {/* File Preview */}
  {selectedFiles.length > 0 && (
    <FilePreview>
      {selectedFiles.map(file => (
        <FilePreviewCard
          key={file.id}
          file={file}
          onRemove={() => removeFile(file.id)}
        />
      ))}
    </FilePreview>
  )}
  
  {/* Voice Recording UI */}
  {isRecording && (
    <VoiceRecorder
      duration={recordingDuration}
      onCancel={cancelRecording}
      onSend={sendVoiceMessage}
    />
  )}
  
  {/* Upload Progress */}
  {uploading && (
    <UploadProgress progress={uploadProgress} />
  )}
</GroupMessageInput>
```

**Acceptance Criteria**:
- [ ] Text input works
- [ ] Emoji picker functional
- [ ] File upload button opens menu
- [ ] Image upload works
- [ ] Video upload works
- [ ] Document upload works
- [ ] Voice recording works
- [ ] Drag & drop works
- [ ] File preview shows
- [ ] Multiple files supported
- [ ] File size validation works
- [ ] File type validation works
- [ ] Upload progress shows
- [ ] Voice waveform displays
- [ ] Mention autocomplete works
- [ ] Reply indicator shows
- [ ] Send button enabled/disabled correctly
- [ ] Typing indicator emits
- [ ] Character limit enforced
- [ ] No console errors

### Task 2.3: Implement Media Upload Service
**Estimated Time**: 2 hours

**Backend Integration**:
```javascript
// Use existing upload service
import { uploadService } from '../../services/uploadService';

const handleFileUpload = async (files) => {
  const formData = new FormData();
  files.forEach(file => {
    formData.append('files', file);
  });
  
  try {
    const response = await uploadService.uploadFiles(formData);
    return response.data.files; // Array of uploaded file URLs
  } catch (error) {
    toast.error('Failed to upload files');
    throw error;
  }
};

// Send message with attachments
const handleSendWithMedia = async () => {
  let attachments = [];
  
  if (selectedFiles.length > 0) {
    setUploading(true);
    try {
      const uploadedFiles = await handleFileUpload(selectedFiles);
      attachments = uploadedFiles.map(file => ({
        type: getFileType(file.mimetype),
        url: file.url,
        filename: file.filename,
        size: file.size,
        mimetype: file.mimetype
      }));
    } catch (error) {
      setUploading(false);
      return;
    }
    setUploading(false);
  }
  
  await groupService.sendGroupMessage(groupId, {
    content: message,
    type: attachments.length > 0 ? 'media' : 'text',
    attachments,
    replyTo,
    mentions
  });
  
  // Clear state
  setMessage('');
  setSelectedFiles([]);
  setReplyTo(null);
};
```

**Acceptance Criteria**:
- [ ] Files upload to server
- [ ] Upload progress tracked
- [ ] Errors handled gracefully
- [ ] Uploaded URLs returned
- [ ] Message sent with attachments
- [ ] No memory leaks

### Task 2.4: Complete GroupChat Page with Navigation
**Estimated Time**: 5 hours (updated)

**Requirements**:
- ✅ Back button to Groups list
- Integrate GroupMessageList
- Integrate GroupMessageInput
- WebSocket real-time updates
- Typing indicators
- Online status
- Member list sidebar
- Group info header
- Settings button
- Leave group button
- Scroll to bottom on new message
- Unread message indicator
- Media lightbox/viewer
- Download functionality

**Page Structure**:
```jsx
<GroupChat>
  <Header>
    <BackButton onClick={() => navigate('/groups')} />
    <GroupInfo>
      <Avatar src={group.avatar} />
      <div>
        <Name>{group.name}</Name>
        <MemberCount>{group.memberCount} members</MemberCount>
      </div>
    </GroupInfo>
    <Actions>
      <IconButton onClick={toggleMemberList}>
        <Icon name="people" />
      </IconButton>
      <IconButton onClick={openSettings}>
        <Icon name="settings" />
      </IconButton>
      <IconButton onClick={handleLeaveGroup}>
        <Icon name="exit_to_app" />
      </IconButton>
    </Actions>
  </Header>
  
  <Layout>
    <Main>
      <GroupMessageList
        groupId={groupId}
        messages={messages}
        currentUserId={user._id}
        onLoadMore={loadMoreMessages}
        onReply={setReplyTo}
        onReact={handleReact}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onPin={handlePin}
        onDownload={handleDownload}
      />
      
      <TypingIndicator users={typingUsers} />
      
      <GroupMessageInput
        groupId={groupId}
        replyTo={replyTo}
        onSend={handleSendMessage}
        onTyping={handleTyping}
        onCancelReply={() => setReplyTo(null)}
      />
    </Main>
    
    {showMemberList && (
      <Sidebar>
        <MemberList
          groupId={groupId}
          members={members}
          onMemberClick={handleMemberClick}
        />
      </Sidebar>
    )}
  </Layout>
  
  {/* Media Lightbox */}
  {lightboxMedia && (
    <MediaLightbox
      media={lightboxMedia}
      onClose={() => setLightboxMedia(null)}
      onNext={handleNextMedia}
      onPrev={handlePrevMedia}
    />
  )}
</GroupChat>
```

**Acceptance Criteria**:
- [ ] Back button navigates to /groups
- [ ] Messages send and receive in real-time
- [ ] All media types display correctly
- [ ] Media can be downloaded
- [ ] Images open in lightbox
- [ ] Videos play inline
- [ ] Audio plays with controls
- [ ] Voice messages play
- [ ] Documents can be downloaded
- [ ] Typing indicators work
- [ ] Member list shows online status
- [ ] Scroll to bottom on new message
- [ ] Unread count updates
- [ ] Settings button opens modal
- [ ] Leave group works with confirmation
- [ ] No console errors
- [ ] Responsive design
- [ ] Performance good with media

---

## Phase 3: Group Settings (Priority: P1)

### Task 3.1: Build GroupSettings Component
**Estimated Time**: 4 hours

**Requirements**:
- Tabbed interface (General, Permissions, Media, Security, Danger Zone)
- Edit group name and description
- Upload group avatar
- Change group type
- Configure permissions
- Media settings
- Security settings
- Archive/delete group

**Component Structure**:
```jsx
<GroupSettings groupId={groupId} userRole={userRole}>
  <Tabs>
    <Tab label="General">
      <Input label="Group Name" />
      <TextArea label="Description" />
      <AvatarUpload />
      <Select label="Group Type" />
    </Tab>
    
    <Tab label="Permissions">
      <Select label="Who can add members" />
      <Select label="Who can send messages" />
      <Toggle label="Require approval" />
    </Tab>
    
    <Tab label="Media">
      <Toggle label="Allow media sharing" />
      <Input label="Max file size (MB)" />
    </Tab>
    
    <Tab label="Security">
      <Toggle label="Enable encryption" />
      <Input label="Message expiration (hours)" />
    </Tab>
    
    <Tab label="Danger Zone">
      <Button variant="warning">Archive Group</Button>
      <Button variant="danger">Delete Group</Button>
    </Tab>
  </Tabs>
</GroupSettings>
```

**Acceptance Criteria**:
- [ ] All tabs functional
- [ ] Settings save correctly
- [ ] Only admins/owners can access
- [ ] Validation works
- [ ] Success/error toasts show
- [ ] Changes reflect immediately
- [ ] Archive/delete confirmation modals
- [ ] No console errors

---

## Phase 4: Member Management (Priority: P1)

### Task 4.1: Build GroupMemberManagement Component
**Estimated Time**: 3 hours

**Requirements**:
- List all members with pagination
- Search members
- Filter by role
- Add members button
- Remove member action
- Change role action
- Mute member action
- Ban member action
- Show member status (online, muted, banned)
- Role badges

**Component Structure**:
```jsx
<GroupMemberManagement groupId={groupId} userRole={userRole}>
  <Header>
    <SearchInput />
    <FilterByRole />
    <AddMemberButton />
  </Header>
  
  <MemberList>
    {members.map(member => (
      <MemberCard
        member={member}
        onRemove={handleRemove}
        onChangeRole={handleChangeRole}
        onMute={handleMute}
        onBan={handleBan}
        canManage={canManage(member.role)}
      />
    ))}
  </MemberList>
  
  <Pagination />
</GroupMemberManagement>
```

**Acceptance Criteria**:
- [ ] Members list displays
- [ ] Search works
- [ ] Filter by role works
- [ ] Add member opens modal
- [ ] Remove member works with confirmation
- [ ] Change role works
- [ ] Mute member works with duration
- [ ] Ban member works with reason
- [ ] Role hierarchy enforced
- [ ] Real-time updates
- [ ] No console errors

---

## Phase 5: Invite System (Priority: P2)

### Task 5.1: Build GroupInviteModal Component
**Estimated Time**: 3 hours

**Requirements**:
- Generate invite link
- Display QR code
- Set expiration date
- Set max uses
- Require approval toggle
- Copy link button
- Revoke invite button
- List active invites
- Show invite analytics (uses count)

**Component Structure**:
```jsx
<GroupInviteModal groupId={groupId} isOpen={isOpen} onClose={onClose}>
  <CreateInvite>
    <Input label="Max Uses" type="number" />
    <DatePicker label="Expires At" />
    <Toggle label="Require Approval" />
    <Button onClick={handleCreate}>Generate Link</Button>
  </CreateInvite>
  
  <InviteLink>
    <Input value={inviteUrl} readOnly />
    <Button onClick={handleCopy}>Copy</Button>
    <QRCode value={inviteUrl} />
  </InviteLink>
  
  <ActiveInvites>
    {invites.map(invite => (
      <InviteCard
        invite={invite}
        onRevoke={handleRevoke}
      />
    ))}
  </ActiveInvites>
</GroupInviteModal>
```

**Acceptance Criteria**:
- [ ] Invite link generates
- [ ] QR code displays
- [ ] Copy to clipboard works
- [ ] Expiration date sets
- [ ] Max uses sets
- [ ] Approval toggle works
- [ ] Active invites list
- [ ] Revoke works
- [ ] Analytics show
- [ ] No console errors

### Task 5.2: Build Join via Invite Flow
**Estimated Time**: 2 hours

**Requirements**:
- Validate invite code
- Show group preview
- Join button
- Request to join (if approval required)
- Success/error messages
- Redirect to group chat

**Page Structure**:
```jsx
<JoinGroupPage code={inviteCode}>
  <GroupPreview>
    <Avatar />
    <Name />
    <Description />
    <MemberCount />
  </GroupPreview>
  
  {requireApproval ? (
    <RequestToJoin onSubmit={handleRequest} />
  ) : (
    <Button onClick={handleJoin}>Join Group</Button>
  )}
</JoinGroupPage>
```

**Acceptance Criteria**:
- [ ] Invite validates
- [ ] Group preview shows
- [ ] Join works
- [ ] Request to join works
- [ ] Success message shows
- [ ] Redirects to group chat
- [ ] Invalid invite shows error
- [ ] Expired invite shows error
- [ ] No console errors

---

## Phase 6: Group Discovery & Public Groups (Priority: P1)

### NEW REQUIREMENTS - Public Groups

**Public Group Features**:
1. **Visibility Control**: Admin can choose if group appears in Discover section
2. **Join Methods**: 
   - Direct join (no approval needed)
   - Request to join (requires admin approval)
3. **Discovery Display**: Groups shown in rectangular tiles with:
   - Group name and avatar
   - Public/Private badge
   - Admin name
   - Member count
   - Description preview
   - Tags/categories
4. **Navigation**: Back button to return to Groups list

### Task 6.1: Update Group Model for Public Groups
**Estimated Time**: 1 hour

**Backend Changes**:
```javascript
// Add to Group schema
{
  isDiscoverable: {
    type: Boolean,
    default: false,
    description: 'Whether group appears in Discover section'
  },
  joinMethod: {
    type: String,
    enum: ['direct', 'approval'],
    default: 'approval',
    description: 'How users can join public groups'
  },
  tags: [{
    type: String,
    trim: true
  }],
  category: {
    type: String,
    enum: ['general', 'work', 'education', 'hobbies', 'gaming', 'other'],
    default: 'general'
  }
}
```

**Acceptance Criteria**:
- [ ] Schema updated
- [ ] Migration script created (if needed)
- [ ] Validation added
- [ ] API endpoints updated

### Task 6.2: Add Discover Public Groups Endpoint
**Estimated Time**: 1 hour

**New Endpoint**:
```javascript
GET /api/groups/discover
Query params:
  - search: string
  - category: string
  - tags: string[]
  - sortBy: 'members' | 'activity' | 'created'
  - page: number
  - limit: number

Response:
{
  success: true,
  data: {
    groups: [
      {
        _id: string,
        name: string,
        description: string,
        avatar: string,
        type: 'public',
        memberCount: number,
        owner: { name, avatar },
        tags: string[],
        category: string,
        joinMethod: 'direct' | 'approval',
        lastActivity: date
      }
    ],
    pagination: {...}
  }
}
```

**Acceptance Criteria**:
- [ ] Endpoint returns only public, discoverable groups
- [ ] Search works
- [ ] Filters work
- [ ] Sorting works
- [ ] Pagination works

### Task 6.3: Build GroupDiscovery Component
**Estimated Time**: 4 hours

**Requirements**:
- Search public groups
- Filter by category
- Filter by tags
- Sort by members/activity/created
- Rectangular tile layout (not cards)
- Show Public/Private badge
- Show admin name and avatar
- Show member count
- Show tags
- Join button (direct or request)
- Pagination
- Loading states
- Empty states

**Component Structure**:
```jsx
<GroupDiscovery>
  <Header>
    <SearchBar onSearch={handleSearch} />
    <Filters>
      <Select label="Category" options={categories} />
      <MultiSelect label="Tags" options={tags} />
      <Select label="Sort By" options={sortOptions} />
    </Filters>
  </Header>
  
  <GroupTileGrid>
    {groups.map(group => (
      <GroupTile
        group={group}
        onJoin={handleJoin}
        onRequestJoin={handleRequestJoin}
      />
    ))}
  </GroupTileGrid>
  
  <Pagination />
</GroupDiscovery>
```

**GroupTile Component**:
```jsx
<GroupTile className="rectangular-tile">
  <Avatar src={group.avatar} />
  <Content>
    <Header>
      <Name>{group.name}</Name>
      <Badge variant={group.type}>
        {group.type === 'public' ? 'Public' : 'Private'}
      </Badge>
    </Header>
    <Description>{group.description}</Description>
    <Tags>
      {group.tags.map(tag => <Tag key={tag}>{tag}</Tag>)}
    </Tags>
    <Footer>
      <AdminInfo>
        <Avatar src={group.owner.avatar} size="sm" />
        <span>Admin: {group.owner.name}</span>
      </AdminInfo>
      <MemberCount>
        <Icon name="people" />
        <span>{group.memberCount} members</span>
      </MemberCount>
      {group.joinMethod === 'direct' ? (
        <Button onClick={handleJoin}>Join Now</Button>
      ) : (
        <Button onClick={handleRequestJoin}>Request to Join</Button>
      )}
    </Footer>
  </Content>
</GroupTile>
```

**Acceptance Criteria**:
- [ ] Tiles display in rectangular layout
- [ ] Public/Private badge shows
- [ ] Admin name and avatar display
- [ ] Member count displays
- [ ] Tags display
- [ ] Search works
- [ ] Filters work
- [ ] Sort works
- [ ] Join button works (direct join)
- [ ] Request button works (approval needed)
- [ ] Pagination works
- [ ] Loading states show
- [ ] Empty state shows
- [ ] Responsive design
- [ ] No console errors

### Task 6.4: Update CreateGroupModal for Public Groups
**Estimated Time**: 1 hour

**Add to CreateGroupModal**:
```jsx
{/* For Public Groups */}
{formData.type === 'public' && (
  <>
    <Toggle
      label="Show in Discover"
      checked={formData.isDiscoverable}
      onChange={(checked) => setFormData(prev => ({
        ...prev,
        isDiscoverable: checked
      }))}
      description="Allow users to find this group in the Discover section"
    />
    
    <Select
      label="Join Method"
      value={formData.joinMethod}
      onChange={(value) => setFormData(prev => ({
        ...prev,
        joinMethod: value
      }))}
      options={[
        { value: 'direct', label: 'Direct Join - Anyone can join immediately' },
        { value: 'approval', label: 'Request to Join - Requires admin approval' }
      ]}
    />
    
    <Select
      label="Category"
      value={formData.category}
      onChange={(value) => setFormData(prev => ({
        ...prev,
        category: value
      }))}
      options={categories}
    />
    
    <TagInput
      label="Tags"
      value={formData.tags}
      onChange={(tags) => setFormData(prev => ({
        ...prev,
        tags
      }))}
      placeholder="Add tags (e.g., gaming, study, work)"
    />
  </>
)}
```

**Acceptance Criteria**:
- [ ] Toggle for discoverability shows for public groups
- [ ] Join method selector shows
- [ ] Category selector shows
- [ ] Tag input works
- [ ] Form validation works
- [ ] Creates group with correct settings
- [ ] No console errors

---

## Phase 7: Real-Time Features (Priority: P1)

### Task 7.1: Implement WebSocket Events
**Estimated Time**: 2 hours

**Events to Handle**:
- `group:message:new` - New message received
- `group:message:edited` - Message edited
- `group:message:deleted` - Message deleted
- `group:message:reaction` - Reaction added/removed
- `group:member:added` - Member added
- `group:member:removed` - Member removed
- `group:member:role-changed` - Role changed
- `group:updated` - Group info updated
- `group:typing` - Typing indicator

**Implementation**:
```javascript
// In GroupChat.jsx
useEffect(() => {
  if (!groupId) return;
  
  // Join group room
  socketService.emit('group:join', { groupId });
  
  // Listen for events
  socketService.on('group:message:new', handleNewMessage);
  socketService.on('group:typing', handleTyping);
  socketService.on('group:member:added', handleMemberAdded);
  // ... more events
  
  return () => {
    socketService.emit('group:leave', { groupId });
    socketService.off('group:message:new', handleNewMessage);
    // ... cleanup
  };
}, [groupId]);
```

**Acceptance Criteria**:
- [ ] All events handled
- [ ] UI updates in real-time
- [ ] No duplicate messages
- [ ] Typing indicators work
- [ ] Member updates reflect
- [ ] No memory leaks
- [ ] No console errors

---

## Phase 8: Polish & Testing (Priority: P2)

### Task 8.1: UI/UX Polish
**Estimated Time**: 4 hours

**Requirements**:
- Consistent glassmorphism design
- Smooth animations
- Loading skeletons
- Error boundaries
- Empty states
- Success/error toasts
- Confirmation modals
- Responsive design
- Accessibility (ARIA labels, keyboard navigation)

**Acceptance Criteria**:
- [ ] Design consistent with app theme
- [ ] Animations smooth
- [ ] Loading states polished
- [ ] Error handling graceful
- [ ] Empty states helpful
- [ ] Toasts informative
- [ ] Modals accessible
- [ ] Responsive on all devices
- [ ] Keyboard navigation works
- [ ] Screen reader friendly

### Task 8.2: End-to-End Testing
**Estimated Time**: 3 hours

**Test Scenarios**:
1. Create group → Success
2. Add members → Members appear
3. Send message → Message appears for all
4. Edit message → Updates for all
5. Delete message → Removes for all
6. React to message → Reaction shows
7. Pin message → Pinned indicator shows
8. Change member role → Role updates
9. Mute member → Cannot send messages
10. Ban member → Removed from group
11. Generate invite → Link works
12. Join via invite → Joins successfully
13. Search groups → Results show
14. Update settings → Changes save
15. Archive group → Archived
16. Delete group → Deleted

**Acceptance Criteria**:
- [ ] All scenarios pass
- [ ] No console errors
- [ ] No network errors
- [ ] Real-time updates work
- [ ] Performance acceptable
- [ ] No memory leaks

---

## Success Metrics

### Functional Requirements
- [ ] All backend endpoints working
- [ ] All frontend components built
- [ ] Real-time updates functional
- [ ] No critical bugs
- [ ] Build completes successfully
- [ ] Server starts without errors

### User Experience
- [ ] Groups create successfully
- [ ] Messages send/receive instantly
- [ ] Member management works
- [ ] Settings save correctly
- [ ] Invites work
- [ ] Discovery works
- [ ] UI polished and responsive

### Performance
- [ ] Page load < 2 seconds
- [ ] Message send < 500ms
- [ ] Real-time updates < 1 second
- [ ] No memory leaks
- [ ] Handles 100+ messages smoothly

---

## Timeline Estimate

**Total Time**: 35-40 hours (5-6 days full-time)

- Phase 1: Fix Core Issues - 0.5 hours
- Phase 2: Complete Group Chat - 9 hours
- Phase 3: Group Settings - 4 hours
- Phase 4: Member Management - 3 hours
- Phase 5: Invite System - 5 hours
- Phase 6: Group Discovery - 3 hours
- Phase 7: Real-Time Features - 2 hours
- Phase 8: Polish & Testing - 7 hours

---

## Out of Scope (Future Enhancements)

- Voice/video calls in groups
- Advanced analytics dashboard
- AI-powered moderation
- Message translation
- Advanced search filters
- Export chat history
- Custom themes per group
- Bot integrations
- Scheduled messages
- Message templates

---

## Next Steps

1. ✅ Fix groups display issue (DONE)
2. Test the fix in browser
3. Start Phase 2: Complete Group Chat
4. Build GroupMessageList component
5. Build GroupMessageInput component
6. Integrate real-time WebSocket events

