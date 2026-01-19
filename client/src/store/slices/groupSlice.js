import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { groupService } from '../../services'

// Initial state
const initialState = {
  groups: [],           // User's groups
  activeGroup: null,    // Currently selected group
  groupMembers: {},     // Members by groupId
  groupMessages: {},    // Messages by groupId
  suggestions: [],      // Suggested groups
  loading: false,
  error: null,
}

// Async thunks
export const fetchUserGroups = createAsyncThunk(
  'groups/fetchUserGroups',
  async (_, { rejectWithValue }) => {
    try {
      const response = await groupService.getUserGroups()
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch groups')
    }
  }
)

export const fetchGroupDetails = createAsyncThunk(
  'groups/fetchGroupDetails',
  async (groupId, { rejectWithValue }) => {
    try {
      const response = await groupService.getGroupById(groupId)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch group details')
    }
  }
)

export const createGroup = createAsyncThunk(
  'groups/createGroup',
  async (groupData, { rejectWithValue }) => {
    try {
      const response = await groupService.createGroup(groupData)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create group')
    }
  }
)

export const updateGroup = createAsyncThunk(
  'groups/updateGroup',
  async ({ groupId, updates }, { rejectWithValue }) => {
    try {
      const response = await groupService.updateGroup(groupId, updates)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update group')
    }
  }
)

export const deleteGroup = createAsyncThunk(
  'groups/deleteGroup',
  async (groupId, { rejectWithValue }) => {
    try {
      await groupService.deleteGroup(groupId)
      return groupId
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete group')
    }
  }
)

export const joinGroup = createAsyncThunk(
  'groups/joinGroup',
  async (groupId, { rejectWithValue }) => {
    try {
      const response = await groupService.joinGroup(groupId)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to join group')
    }
  }
)

export const leaveGroup = createAsyncThunk(
  'groups/leaveGroup',
  async (groupId, { rejectWithValue }) => {
    try {
      await groupService.leaveGroup(groupId)
      return groupId
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to leave group')
    }
  }
)

export const fetchGroupMembers = createAsyncThunk(
  'groups/fetchGroupMembers',
  async (groupId, { rejectWithValue }) => {
    try {
      const response = await groupService.getGroupMembers(groupId)
      return { groupId, members: response.data.members }
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch group members')
    }
  }
)

export const removeGroupMember = createAsyncThunk(
  'groups/removeGroupMember',
  async ({ groupId, userId }, { rejectWithValue }) => {
    try {
      await groupService.removeFromGroup(groupId, userId)
      return { groupId, userId }
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to remove member')
    }
  }
)

export const fetchGroupMessages = createAsyncThunk(
  'groups/fetchGroupMessages',
  async ({ groupId, page = 1, limit = 50 }, { rejectWithValue }) => {
    try {
      const response = await groupService.getGroupMessages(groupId, page, limit)
      return { groupId, messages: response.data.messages }
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch messages')
    }
  }
)

export const sendGroupMessage = createAsyncThunk(
  'groups/sendGroupMessage',
  async ({ groupId, message }, { rejectWithValue }) => {
    try {
      const response = await groupService.sendGroupMessage(groupId, message)
      return { groupId, message: response.data.message }
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to send message')
    }
  }
)

export const fetchGroupSuggestions = createAsyncThunk(
  'groups/fetchGroupSuggestions',
  async (_, { rejectWithValue }) => {
    try {
      const response = await groupService.getGroupSuggestions()
      return response.data.suggestions
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch suggestions')
    }
  }
)

export const searchGroups = createAsyncThunk(
  'groups/searchGroups',
  async (query, { rejectWithValue }) => {
    try {
      const response = await groupService.searchGroups(query)
      return response.data.groups
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to search groups')
    }
  }
)

// Slice
const groupSlice = createSlice({
  name: 'groups',
  initialState,
  reducers: {
    setActiveGroup: (state, action) => {
      state.activeGroup = action.payload
    },
    clearActiveGroup: (state) => {
      state.activeGroup = null
    },
    addGroup: (state, action) => {
      const exists = state.groups.some(g => g._id === action.payload._id)
      if (!exists) {
        state.groups.unshift(action.payload)
      }
    },
    removeGroup: (state, action) => {
      state.groups = state.groups.filter(g => g._id !== action.payload)
      if (state.activeGroup?._id === action.payload) {
        state.activeGroup = null
      }
      // Clean up related data
      delete state.groupMembers[action.payload]
      delete state.groupMessages[action.payload]
    },
    updateGroupInList: (state, action) => {
      const index = state.groups.findIndex(g => g._id === action.payload._id)
      if (index !== -1) {
        state.groups[index] = { ...state.groups[index], ...action.payload }
      }
      if (state.activeGroup?._id === action.payload._id) {
        state.activeGroup = { ...state.activeGroup, ...action.payload }
      }
    },
    addGroupMember: (state, action) => {
      const { groupId, member } = action.payload
      if (!state.groupMembers[groupId]) {
        state.groupMembers[groupId] = []
      }
      const exists = state.groupMembers[groupId].some(m => m._id === member._id)
      if (!exists) {
        state.groupMembers[groupId].push(member)
      }
    },
    removeGroupMemberLocal: (state, action) => {
      const { groupId, userId } = action.payload
      if (state.groupMembers[groupId]) {
        state.groupMembers[groupId] = state.groupMembers[groupId].filter(
          m => m._id !== userId
        )
      }
    },
    addGroupMessage: (state, action) => {
      const { groupId, message } = action.payload
      if (!state.groupMessages[groupId]) {
        state.groupMessages[groupId] = []
      }
      state.groupMessages[groupId].push(message)
    },
    clearGroupMessages: (state, action) => {
      const groupId = action.payload
      if (state.groupMessages[groupId]) {
        state.groupMessages[groupId] = []
      }
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch user groups
      .addCase(fetchUserGroups.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchUserGroups.fulfilled, (state, action) => {
        state.loading = false
        state.groups = action.payload.groups || []
      })
      .addCase(fetchUserGroups.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      
      // Fetch group details
      .addCase(fetchGroupDetails.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchGroupDetails.fulfilled, (state, action) => {
        state.loading = false
        state.activeGroup = action.payload.group
        // Update in list if exists
        const index = state.groups.findIndex(g => g._id === action.payload.group._id)
        if (index !== -1) {
          state.groups[index] = action.payload.group
        }
      })
      .addCase(fetchGroupDetails.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      
      // Create group
      .addCase(createGroup.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(createGroup.fulfilled, (state, action) => {
        state.loading = false
        state.groups.unshift(action.payload.group)
        state.activeGroup = action.payload.group
      })
      .addCase(createGroup.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      
      // Update group
      .addCase(updateGroup.fulfilled, (state, action) => {
        const index = state.groups.findIndex(g => g._id === action.payload.group._id)
        if (index !== -1) {
          state.groups[index] = { ...state.groups[index], ...action.payload.group }
        }
        if (state.activeGroup?._id === action.payload.group._id) {
          state.activeGroup = { ...state.activeGroup, ...action.payload.group }
        }
      })
      
      // Delete group
      .addCase(deleteGroup.fulfilled, (state, action) => {
        state.groups = state.groups.filter(g => g._id !== action.payload)
        if (state.activeGroup?._id === action.payload) {
          state.activeGroup = null
        }
        delete state.groupMembers[action.payload]
        delete state.groupMessages[action.payload]
      })
      
      // Join group
      .addCase(joinGroup.fulfilled, (state, action) => {
        const group = action.payload.group
        const exists = state.groups.some(g => g._id === group._id)
        if (!exists) {
          state.groups.unshift(group)
        }
      })
      
      // Leave group
      .addCase(leaveGroup.fulfilled, (state, action) => {
        state.groups = state.groups.filter(g => g._id !== action.payload)
        if (state.activeGroup?._id === action.payload) {
          state.activeGroup = null
        }
        delete state.groupMembers[action.payload]
        delete state.groupMessages[action.payload]
      })
      
      // Fetch group members
      .addCase(fetchGroupMembers.fulfilled, (state, action) => {
        const { groupId, members } = action.payload
        state.groupMembers[groupId] = members
      })
      
      // Remove group member
      .addCase(removeGroupMember.fulfilled, (state, action) => {
        const { groupId, userId } = action.payload
        if (state.groupMembers[groupId]) {
          state.groupMembers[groupId] = state.groupMembers[groupId].filter(
            m => m._id !== userId
          )
        }
      })
      
      // Fetch group messages
      .addCase(fetchGroupMessages.pending, (state) => {
        state.loading = true
      })
      .addCase(fetchGroupMessages.fulfilled, (state, action) => {
        state.loading = false
        const { groupId, messages } = action.payload
        state.groupMessages[groupId] = messages
      })
      .addCase(fetchGroupMessages.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      
      // Send group message
      .addCase(sendGroupMessage.fulfilled, (state, action) => {
        const { groupId, message } = action.payload
        if (!state.groupMessages[groupId]) {
          state.groupMessages[groupId] = []
        }
        state.groupMessages[groupId].push(message)
      })
      
      // Fetch group suggestions
      .addCase(fetchGroupSuggestions.fulfilled, (state, action) => {
        state.suggestions = action.payload
      })
      
      // Search groups
      .addCase(searchGroups.fulfilled, (state, action) => {
        state.suggestions = action.payload
      })
  },
})

// Actions
export const {
  setActiveGroup,
  clearActiveGroup,
  addGroup,
  removeGroup,
  updateGroupInList,
  addGroupMember,
  removeGroupMemberLocal,
  addGroupMessage,
  clearGroupMessages,
  clearError,
} = groupSlice.actions

// Selectors
export const selectAllGroups = (state) => state.groups.groups
export const selectActiveGroup = (state) => state.groups.activeGroup
export const selectGroupById = (groupId) => (state) => 
  state.groups.groups.find(g => g._id === groupId)
export const selectGroupMembers = (groupId) => (state) => 
  state.groups.groupMembers[groupId] || []
export const selectGroupMessages = (groupId) => (state) => 
  state.groups.groupMessages[groupId] || []
export const selectGroupSuggestions = (state) => state.groups.suggestions
export const selectGroupsLoading = (state) => state.groups.loading
export const selectGroupsError = (state) => state.groups.error

export default groupSlice.reducer
