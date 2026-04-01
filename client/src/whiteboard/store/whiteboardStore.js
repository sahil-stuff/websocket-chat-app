/**
 * Whiteboard State Management - Zustand Store
 * Central source of truth for all whiteboard state
 */

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { Tools } from '../types/elements';

const useWhiteboardStore = create(
  devtools(
    (set, get) => ({
      // ============ STATE ============
      
      // Elements storage (Map for O(1) lookups)
      elements: new Map(),
      
      // Selection state
      selectedIds: new Set(),
      
      // Current tool
      tool: Tools.SELECT,
      
      // Tool options
      toolOptions: {
        eraserSize: 20,
        brushSize: 2,
        color: '#3576f8',
        shapeType: 'rectangle',
        fontFamily: 'Inter',
        fontSize: 16,
        fontWeight: 'normal',
      },
      
      // Canvas configuration
      canvas: {
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: '#0f1623',
        zoom: 1,
      },
      
      // History for undo/redo (stores canvas JSON snapshots)
      history: {
        past: [],
        future: [],
        maxSize: 50,
      },
      
      // Collaboration state
      collaboration: {
        users: new Map(),
        cursors: new Map(),
      },
      
      // UI state
      ui: {
        showGrid: true,
        showToolbar: true,
        showProperties: false,
        isTextEditing: false,
        activeTextId: null,
      },

      // ============ ACTIONS ============
      
      /**
       * Add a new element
       */
      addElement: (element) => {
        set((state) => {
          const newElements = new Map(state.elements);
          newElements.set(element.id, element);
          
          // Save to history
          const newPast = [...state.history.past, { elements: state.elements }];
          
          return {
            elements: newElements,
            history: {
              past: newPast.slice(-50), // Keep last 50 states
              future: [],
            },
          };
        });
      },
      
      /**
       * Update an existing element
       */
      updateElement: (id, updates) => {
        set((state) => {
          const element = state.elements.get(id);
          if (!element) return state;
          
          const newElements = new Map(state.elements);
          newElements.set(id, {
            ...element,
            ...updates,
            metadata: {
              ...element.metadata,
              modifiedAt: Date.now(),
            },
          });
          
          return { elements: newElements };
        });
      },
      
      /**
       * Delete an element
       */
      deleteElement: (id) => {
        set((state) => {
          const newElements = new Map(state.elements);
          newElements.delete(id);
          
          const newSelectedIds = new Set(state.selectedIds);
          newSelectedIds.delete(id);
          
          // Save to history
          const newPast = [...state.history.past, { elements: state.elements }];
          
          return {
            elements: newElements,
            selectedIds: newSelectedIds,
            history: {
              past: newPast.slice(-50),
              future: [],
            },
          };
        });
      },
      
      /**
       * Delete multiple elements
       */
      deleteElements: (ids) => {
        set((state) => {
          const newElements = new Map(state.elements);
          const newSelectedIds = new Set(state.selectedIds);
          
          ids.forEach(id => {
            newElements.delete(id);
            newSelectedIds.delete(id);
          });
          
          // Save to history
          const newPast = [...state.history.past, { elements: state.elements }];
          
          return {
            elements: newElements,
            selectedIds: newSelectedIds,
            history: {
              past: newPast.slice(-50),
              future: [],
            },
          };
        });
      },
      
      /**
       * Clear all elements
       */
      clearElements: () => {
        set((state) => ({
          elements: new Map(),
          selectedIds: new Set(),
          history: {
            past: [...state.history.past, { elements: state.elements }].slice(-50),
            future: [],
          },
        }));
      },
      
      /**
       * Select elements
       */
      selectElements: (ids) => {
        set({ selectedIds: new Set(ids) });
      },
      
      /**
       * Add to selection
       */
      addToSelection: (id) => {
        set((state) => {
          const newSelectedIds = new Set(state.selectedIds);
          newSelectedIds.add(id);
          return { selectedIds: newSelectedIds };
        });
      },
      
      /**
       * Remove from selection
       */
      removeFromSelection: (id) => {
        set((state) => {
          const newSelectedIds = new Set(state.selectedIds);
          newSelectedIds.delete(id);
          return { selectedIds: newSelectedIds };
        });
      },
      
      /**
       * Clear selection
       */
      clearSelection: () => {
        set({ selectedIds: new Set() });
      },
      
      /**
       * Set current tool
       */
      setTool: (tool) => {
        set({ tool });
      },
      
      /**
       * Update tool options
       */
      setToolOption: (key, value) => {
        set((state) => ({
          toolOptions: {
            ...state.toolOptions,
            [key]: value,
          },
        }));
      },
      
      /**
       * Update canvas configuration
       */
      setCanvasConfig: (config) => {
        set((state) => ({
          canvas: {
            ...state.canvas,
            ...config,
          },
        }));
      },
      
      /**
       * Save canvas state to history (for undo/redo)
       * Should be called with Fabric canvas JSON
       */
      saveHistory: (canvasJSON) => {
        set((state) => {
          const newPast = [...state.history.past, canvasJSON];
          
          return {
            history: {
              ...state.history,
              past: newPast.slice(-state.history.maxSize),
              future: [], // Clear future when new action is performed
            },
          };
        });
      },
      
      /**
       * Undo last action
       * Returns the previous canvas state
       */
      undo: () => {
        const state = get();
        
        if (state.history.past.length === 0) {
          return null; // Nothing to undo
        }
        
        const previous = state.history.past[state.history.past.length - 1];
        const newPast = state.history.past.slice(0, -1);
        
        // Get current state before undo (for redo)
        const current = state.history.current || null;
        
        set({
          history: {
            ...state.history,
            past: newPast,
            future: current ? [current, ...state.history.future] : state.history.future,
            current: previous,
          },
        });
        
        return previous; // Return canvas state to restore
      },
      
      /**
       * Redo last undone action
       * Returns the next canvas state
       */
      redo: () => {
        const state = get();
        
        if (state.history.future.length === 0) {
          return null; // Nothing to redo
        }
        
        const next = state.history.future[0];
        const newFuture = state.history.future.slice(1);
        
        // Get current state before redo (for undo)
        const current = state.history.current || null;
        
        set({
          history: {
            ...state.history,
            past: current ? [...state.history.past, current] : state.history.past,
            future: newFuture,
            current: next,
          },
        });
        
        return next; // Return canvas state to restore
      },
      
      /**
       * Set text editing state
       */
      setTextEditing: (isEditing, textId = null) => {
        set((state) => ({
          ui: {
            ...state.ui,
            isTextEditing: isEditing,
            activeTextId: textId,
          },
        }));
      },
      
      /**
       * Toggle UI element
       */
      toggleUI: (key) => {
        set((state) => ({
          ui: {
            ...state.ui,
            [key]: !state.ui[key],
          },
        }));
      },
      
      /**
       * Update collaboration state
       */
      updateCollaborationUser: (userId, data) => {
        set((state) => {
          const newUsers = new Map(state.collaboration.users);
          newUsers.set(userId, data);
          return {
            collaboration: {
              ...state.collaboration,
              users: newUsers,
            },
          };
        });
      },
      
      /**
       * Update cursor position
       */
      updateCursor: (userId, position) => {
        set((state) => {
          const newCursors = new Map(state.collaboration.cursors);
          newCursors.set(userId, position);
          return {
            collaboration: {
              ...state.collaboration,
              cursors: newCursors,
            },
          };
        });
      },
      
      /**
       * Get element by ID
       */
      getElement: (id) => {
        return get().elements.get(id);
      },
      
      /**
       * Get selected elements
       */
      getSelectedElements: () => {
        const { elements, selectedIds } = get();
        return Array.from(selectedIds).map(id => elements.get(id)).filter(Boolean);
      },
      
      /**
       * Get all elements as array
       */
      getAllElements: () => {
        return Array.from(get().elements.values());
      },
    }),
    { name: 'WhiteboardStore' }
  )
);

export default useWhiteboardStore;
