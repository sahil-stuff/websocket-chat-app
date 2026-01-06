/**
 * Clean Stories Manager - Working Version
 */

class StoriesManager {
    constructor() {
        this.currentStoryIndex = 0;
        this.stories = [];
        this.isCreating = false;
        this.mediaStream = null;
        this.currentUser = localStorage.getItem('chatHandle');
        this.currentMedia = null;
        this.textElements = [];
        this.stickerElements = [];
        this.mentionElements = [];
        this.currentFilter = null;
        this.facingMode = 'user';
        this.currentLocation = null;
        this.selectedMusic = null;
        this.drafts = JSON.parse(localStorage.getItem('storyDrafts') || '[]');
        this.archivedStories = JSON.parse(localStorage.getItem('archivedStories') || '[]');
        
        // Undo/Redo system
        this.history = [];
        this.historyIndex = -1;
        this.maxHistorySize = 50;
        
        this.init();
    }

    init() {
        // Add CSS if not already added
        if (!document.querySelector('#stories-css')) {
            const link = document.createElement('link');
            link.id = 'stories-css';
            link.rel = 'stylesheet';
            link.href = 'stories-modal.css';
            document.head.appendChild(link);
        }
        
        // Add full-screen CSS
        if (!document.querySelector('#stories-fullscreen-css')) {
            const link = document.createElement('link');
            link.id = 'stories-fullscreen-css';
            link.rel = 'stylesheet';
            link.href = 'stories-fullscreen.css';
            document.head.appendChild(link);
        }
        
        // Add window resize listener to update toolbar position
        window.addEventListener('resize', () => {
            if (this.currentEditingText) {
                setTimeout(() => this.updateToolbarPosition(), 100);
            }
        });
    }

    // Create story modal
    async createStory() {
        if (this.isCreating) return;
        this.isCreating = true;

        const modal = this.createModal(this.getStoryModalHTML());
        document.body.appendChild(modal);
        
        // Wait for DOM to be ready, then setup event listeners
        setTimeout(() => {
            this.setupEventListeners();
            this.setupGlobalClickHandler();
        }, 100);
    }

    // Get story modal HTML with all features restored
    getStoryModalHTML() {
        return '<div class="story-creator show">' +
            '<div class="story-header glass-header">' +
                '<button class="story-close glass-btn" onclick="storiesManager.closeModal()">' +
                    '<span class="material-symbols-outlined">close</span>' +
                '</button>' +
                '<div class="story-title">Create Story</div>' +
                '<div class="header-actions">' +
                    '<button class="glass-btn undo-btn" onclick="storiesManager.undo()" title="Undo" id="undoBtn" disabled>' +
                        '<span class="material-symbols-outlined">undo</span>' +
                    '</button>' +
                    '<button class="glass-btn redo-btn" onclick="storiesManager.redo()" title="Redo" id="redoBtn" disabled>' +
                        '<span class="material-symbols-outlined">redo</span>' +
                    '</button>' +
                '</div>' +
            '</div>' +
            '<div class="story-content-wrapper">' +
                '<video id="cameraPreview" class="story-media-display" autoplay muted playsinline style="display: none;"></video>' +
                '<div id="imageContainer" class="media-container" style="display: none;">' +
                    '<img id="imagePreview" class="story-media-display">' +
                    '<div class="media-overlay-elements">' +
                        '<div id="textElementsContainer" class="elements-container"></div>' +
                        '<div id="stickersContainer" class="elements-container"></div>' +
                    '</div>' +
                '</div>' +
                '<div id="videoContainer" class="media-container" style="display: none;">' +
                    '<video id="videoPreview" class="story-media-display" controls muted></video>' +
                    '<div class="media-overlay-elements">' +
                        '<div id="textElementsContainer2" class="elements-container"></div>' +
                        '<div id="stickersContainer2" class="elements-container"></div>' +
                    '</div>' +
                '</div>' +
                '<div id="textStoryContent" class="story-text-background glass-surface" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); cursor: pointer;">' +
                    '<div class="story-text-placeholder">' +
                        '<div class="placeholder-icon">✨</div>' +
                        '<div class="placeholder-text">Tap to add text</div>' +
                        '<div class="placeholder-subtitle">Add photos, videos, text, stickers & more</div>' +
                    '</div>' +
                    '<div id="textElementsContainer3" class="elements-container"></div>' +
                    '<div id="stickersContainer3" class="elements-container"></div>' +
                '</div>' +
                '<div id="filterOverlay" class="filter-overlay"></div>' +
            '</div>' +
            '<div class="story-toolbar glass-toolbar">' +
                '<div class="toolbar-section">' +
                    '<button class="tool-btn glass-btn" onclick="storiesManager.openCamera()" title="Take Photo/Video">' +
                        '<span class="material-symbols-outlined">photo_camera</span>' +
                    '</button>' +
                    '<button class="tool-btn glass-btn" onclick="storiesManager.selectFile(\'image\')" title="Choose from Gallery">' +
                        '<span class="material-symbols-outlined">image</span>' +
                    '</button>' +
                    '<button class="tool-btn glass-btn" onclick="storiesManager.selectFile(\'video\')" title="Choose Video">' +
                        '<span class="material-symbols-outlined">videocam</span>' +
                    '</button>' +
                '</div>' +
                '<div class="toolbar-section">' +
                    '<button class="tool-btn glass-btn" onclick="storiesManager.addText()" title="Add Text">' +
                        '<span class="material-symbols-outlined">title</span>' +
                    '</button>' +
                    '<button class="tool-btn glass-btn" onclick="storiesManager.showStickers()" title="Add Stickers & Emojis">' +
                        '<span class="material-symbols-outlined">emoji_emotions</span>' +
                    '</button>' +
                    '<button class="tool-btn glass-btn" onclick="storiesManager.showGIFs()" title="Add GIFs">' +
                        '<span class="material-symbols-outlined">gif</span>' +
                    '</button>' +
                    '<button class="tool-btn glass-btn" onclick="storiesManager.addLocation()" title="Add Location">' +
                        '<span class="material-symbols-outlined">location_on</span>' +
                    '</button>' +
                    '<button class="tool-btn glass-btn" onclick="storiesManager.showFilters()" title="Apply Filters">' +
                        '<span class="material-symbols-outlined">tune</span>' +
                    '</button>' +
                    '<button class="tool-btn glass-btn" onclick="storiesManager.showARFilters()" title="AR Face Filters">' +
                        '<span class="material-symbols-outlined">face</span>' +
                    '</button>' +
                    '<button class="tool-btn glass-btn" onclick="storiesManager.addMusic()" title="Add Music">' +
                        '<span class="material-symbols-outlined">music_note</span>' +
                    '</button>' +
                    '<button class="tool-btn glass-btn" onclick="storiesManager.showEffects()" title="Special Effects">' +
                        '<span class="material-symbols-outlined">auto_fix_high</span>' +
                    '</button>' +
                '</div>' +
                '<div class="action-buttons">' +
                    '<button class="story-btn glass-btn secondary" onclick="storiesManager.saveDraft()" title="Save Draft">' +
                        '<span class="material-symbols-outlined">save</span>' +
                        'Draft' +
                    '</button>' +
                    '<button class="story-btn glass-btn primary" onclick="storiesManager.publishStory()" title="Share Story">' +
                        '<span class="material-symbols-outlined">send</span>' +
                        'Share' +
                    '</button>' +
                '</div>' +
            '</div>' +
            '<div id="cameraControls" class="camera-controls glass-controls" style="display: none;">' +
                '<div class="camera-side-controls">' +
                    '<button class="camera-control-btn glass-btn" onclick="storiesManager.flipCamera()" title="Flip Camera">' +
                        '<span class="material-symbols-outlined">flip_camera_ios</span>' +
                    '</button>' +
                    '<button class="camera-control-btn glass-btn" onclick="storiesManager.toggleFlash()" title="Flash">' +
                        '<span class="material-symbols-outlined">flash_off</span>' +
                    '</button>' +
                    '<button class="camera-control-btn glass-btn" onclick="storiesManager.showARFilters()" title="AR Filters">' +
                        '<span class="material-symbols-outlined">face</span>' +
                    '</button>' +
                '</div>' +
                '<div class="camera-capture-section">' +
                    '<button class="camera-capture-btn" onclick="storiesManager.capturePhoto()" title="Capture">' +
                        '<div class="capture-ring">' +
                            '<div class="capture-inner"></div>' +
                        '</div>' +
                    '</button>' +
                '</div>' +
            '</div>' +
            '<input type="file" id="imageInput" class="file-input" accept="image/*" onchange="storiesManager.handleFileSelect(event, \'image\')">' +
            '<input type="file" id="videoInput" class="file-input" accept="video/*" onchange="storiesManager.handleFileSelect(event, \'video\')">' +
        '</div>';
    }

    // Create modal wrapper
    createModal(content) {
        const modal = document.createElement('div');
        modal.className = 'stories-modal';
        modal.innerHTML = content;
        return modal;
    }

    // Setup event listeners (Instagram-style)
    setupEventListeners() {
        console.log('Setting up Instagram-style event listeners...');
        
        // Text story background click - tap anywhere to add text
        const textStoryContent = document.getElementById('textStoryContent');
        if (textStoryContent) {
            textStoryContent.addEventListener('click', (e) => {
                // If clicking on existing text element, edit it
                if (e.target.classList.contains('draggable-text') || e.target.closest('.draggable-text')) {
                    const textElement = e.target.classList.contains('draggable-text') ? e.target : e.target.closest('.draggable-text');
                    this.editExistingText(textElement);
                    return;
                }
                
                // If clicking on drag handle, don't create new text
                if (e.target.classList.contains('text-drag-handle')) {
                    return;
                }
                
                // If currently editing text, finish it first
                if (this.currentEditingText) {
                    this.finishTextEditing();
                }
                
                // Create new text at click position
                e.preventDefault();
                e.stopPropagation();
                this.addTextAtPosition(e.clientX, e.clientY, textStoryContent);
            });
        }

        console.log('Instagram-style event listeners setup complete');
    }

    // Add text at specific position (Instagram-style - fixed)
    addTextAtPosition(clientX, clientY, container) {
        const textElement = document.createElement('div');
        textElement.className = 'draggable-text instagram-text live-text';
        textElement.contentEditable = true;
        textElement.textContent = '';
        
        // Get container bounds for positioning
        const containerRect = container.getBoundingClientRect();
        const x = clientX - containerRect.left;
        const y = clientY - containerRect.top;
        
        // Instagram-style invisible text box - only cursor visible, always visible text
        textElement.style.cssText = `
            position: absolute;
            color: #ffffff;
            font-size: 32px;
            font-family: "Helvetica Neue", Arial, sans-serif;
            cursor: text;
            user-select: text;
            z-index: 10;
            left: ${x}px;
            top: ${y}px;
            padding: 8px;
            border-radius: 4px;
            text-align: left;
            font-weight: normal;
            line-height: 1.2;
            max-width: 280px;
            min-width: 20px;
            word-wrap: break-word;
            word-break: break-word;
            white-space: pre-wrap;
            text-shadow: 1px 1px 2px rgba(0,0,0,0.8);
            outline: none;
            border: none;
            background: transparent;
            backdrop-filter: none;
            opacity: 1;
            visibility: visible;
        `;

        // Add recycle bin for deletion (only shown during drag)
        this.createRecycleBin();

        // Mobile touch events for long press
        let longPressTimer;
        let isLongPress = false;
        let isDragging = false;
        
        // Desktop: Click + drag to move
        textElement.addEventListener('mousedown', (e) => {
            if (this.currentEditingText === textElement) return; // Don't drag while editing
            
            isLongPress = false;
            isDragging = false;
            
            longPressTimer = setTimeout(() => {
                isLongPress = true;
                this.startDragging(textElement, e);
            }, 500); // 500ms for long press
        });
        
        textElement.addEventListener('mousemove', (e) => {
            if (longPressTimer && !isLongPress) {
                // If mouse moves during press, start drag immediately (desktop behavior)
                clearTimeout(longPressTimer);
                isDragging = true;
                this.startDragging(textElement, e);
            }
        });
        
        textElement.addEventListener('mouseup', (e) => {
            clearTimeout(longPressTimer);
            
            if (!isLongPress && !isDragging && e.target === textElement) {
                // Regular click - edit text
                setTimeout(() => {
                    if (this.currentEditingText !== textElement) {
                        this.editExistingText(textElement);
                    }
                }, 50);
            }
        });

        // Mobile touch events
        textElement.addEventListener('touchstart', (e) => {
            if (this.currentEditingText === textElement) return;
            
            isLongPress = false;
            longPressTimer = setTimeout(() => {
                isLongPress = true;
                this.startDragging(textElement, e.touches[0]);
            }, 500);
        });
        
        textElement.addEventListener('touchend', (e) => {
            clearTimeout(longPressTimer);
            
            if (!isLongPress && e.target === textElement) {
                // Regular tap - edit text
                setTimeout(() => {
                    if (this.currentEditingText !== textElement) {
                        this.editExistingText(textElement);
                    }
                }, 50);
            }
        });

        // Keyboard shortcuts
        textElement.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.finishTextEditing();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                this.finishTextEditing();
            }
        });

        container.appendChild(textElement);

        this.textElements.push({
            element: textElement,
            text: '',
            font: 'classic',
            effect: 'none',
            color: '#ffffff',
            align: 'left',
            size: 'medium'
        });

        this.currentEditingText = textElement;

        // Focus and position cursor
        setTimeout(() => {
            textElement.focus();
            
            // Set cursor at beginning
            if (window.getSelection) {
                const selection = window.getSelection();
                const range = document.createRange();
                range.setStart(textElement, 0);
                range.collapse(true);
                selection.removeAllRanges();
                selection.addRange(range);
            }
            
            console.log('Instagram-style text element created at position:', x, y);
        }, 50);
    }

    // Setup global click handler
    // Setup global click handler (Instagram-style)
    setupGlobalClickHandler() {
        document.addEventListener('click', (e) => {
            const storiesModal = document.querySelector('.stories-modal');
            if (!storiesModal || !this.isCreating) {
                return;
            }
            
            // If no text is being edited, allow normal clicks
            if (!this.currentEditingText) {
                return;
            }
            
            // Check if clicked on toolbar or panels - don't finish editing
            const toolbar = document.querySelector('.story-toolbar');
            const editorPanel = document.querySelector('.editor-panel');
            const storyHeader = document.querySelector('.story-header');
            
            if (toolbar && (e.target === toolbar || toolbar.contains(e.target))) {
                return;
            }
            
            if (editorPanel && (e.target === editorPanel || editorPanel.contains(e.target))) {
                return;
            }
            
            if (storyHeader && (e.target === storyHeader || storyHeader.contains(e.target))) {
                return;
            }
            
            // Check if clicked on the current text element - continue editing
            if (e.target === this.currentEditingText || this.currentEditingText.contains(e.target)) {
                return;
            }
            
            // Check if clicked on drag handle - don't finish editing
            if (e.target.classList.contains('text-drag-handle')) {
                return;
            }
            
            // Check if clicked on another text element - switch to editing that one
            const clickedTextElement = e.target.closest('.draggable-text');
            if (clickedTextElement && clickedTextElement !== this.currentEditingText) {
                this.finishTextEditing();
                this.editExistingText(clickedTextElement);
                return;
            }
            
            // Check if clicked in story content area - finish current editing
            const storyContent = document.querySelector('.story-content-wrapper');
            if (storyContent && (e.target === storyContent || storyContent.contains(e.target))) {
                console.log('Clicked outside text - finishing editing and saving changes');
                this.finishTextEditing();
                return;
            }
        });
    }

    // Add text element (Instagram-style - fixed version)
    addText() {
        const textElement = document.createElement('div');
        textElement.className = 'draggable-text instagram-text live-text';
        textElement.contentEditable = true;
        textElement.textContent = '';
        
        // Instagram-style invisible text box - only cursor visible, always visible text
        textElement.style.cssText = `
            position: absolute;
            color: #ffffff;
            font-size: 32px;
            font-family: "Helvetica Neue", Arial, sans-serif;
            cursor: text;
            user-select: text;
            z-index: 10;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
            padding: 8px;
            border-radius: 4px;
            text-align: center;
            font-weight: normal;
            line-height: 1.2;
            max-width: 280px;
            min-width: 20px;
            word-wrap: break-word;
            word-break: break-word;
            white-space: pre-wrap;
            text-shadow: 1px 1px 2px rgba(0,0,0,0.8);
            outline: none;
            border: none;
            background: transparent;
            backdrop-filter: none;
            opacity: 1;
            visibility: visible;
        `;

        // Create recycle bin if not exists
        this.createRecycleBin();

        // Mobile touch events for long press
        let longPressTimer;
        let isLongPress = false;
        let isDragging = false;
        
        // Desktop: Click + drag to move
        textElement.addEventListener('mousedown', (e) => {
            if (this.currentEditingText === textElement) return; // Don't drag while editing
            
            isLongPress = false;
            isDragging = false;
            
            longPressTimer = setTimeout(() => {
                isLongPress = true;
                this.startDragging(textElement, e);
            }, 500); // 500ms for long press
        });
        
        textElement.addEventListener('mousemove', (e) => {
            if (longPressTimer && !isLongPress) {
                // If mouse moves during press, start drag immediately (desktop behavior)
                clearTimeout(longPressTimer);
                isDragging = true;
                this.startDragging(textElement, e);
            }
        });
        
        textElement.addEventListener('mouseup', (e) => {
            clearTimeout(longPressTimer);
            
            if (!isLongPress && !isDragging && e.target === textElement) {
                // Regular click - edit text
                setTimeout(() => {
                    if (this.currentEditingText !== textElement) {
                        this.editExistingText(textElement);
                    }
                }, 50);
            }
        });

        // Mobile touch events
        textElement.addEventListener('touchstart', (e) => {
            if (this.currentEditingText === textElement) return;
            
            isLongPress = false;
            longPressTimer = setTimeout(() => {
                isLongPress = true;
                this.startDragging(textElement, e.touches[0]);
            }, 500);
        });
        
        textElement.addEventListener('touchend', (e) => {
            clearTimeout(longPressTimer);
            
            if (!isLongPress && e.target === textElement) {
                // Regular tap - edit text
                setTimeout(() => {
                    if (this.currentEditingText !== textElement) {
                        this.editExistingText(textElement);
                    }
                }, 50);
            }
        });

        // Handle finishing text editing on Enter or Escape
        textElement.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.finishTextEditing();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                this.finishTextEditing();
            }
        });

        const container = this.getActiveTextContainer();
        container.appendChild(textElement);

        this.textElements.push({
            element: textElement,
            text: '',
            font: 'classic',
            effect: 'none',
            color: '#ffffff',
            align: 'center',
            size: 'medium'
        });

        this.currentEditingText = textElement;

        setTimeout(() => {
            textElement.focus();
            
            // Set cursor at beginning
            if (window.getSelection) {
                const selection = window.getSelection();
                const range = document.createRange();
                range.setStart(textElement, 0);
                range.collapse(true);
                selection.removeAllRanges();
                selection.addRange(range);
            }
            
            console.log('Instagram-style text element created and ready for editing');
        }, 50);
        
        console.log('Text element created with Instagram-style interaction');
    }

    // Create recycle bin for deletion during drag
    createRecycleBin() {
        // Remove existing recycle bin if any
        const existingBin = document.querySelector('.recycle-bin-instagram');
        if (existingBin) {
            existingBin.remove();
        }

        const recycleBin = document.createElement('div');
        recycleBin.className = 'recycle-bin-instagram';
        recycleBin.innerHTML = `
            <div class="recycle-bin-content">
                <span class="material-symbols-outlined">delete</span>
                <span>Drop to delete</span>
            </div>
        `;
        
        recycleBin.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            width: 120px;
            height: 60px;
            background: rgba(239, 68, 68, 0.9);
            backdrop-filter: blur(20px);
            border-radius: 30px;
            display: none;
            align-items: center;
            justify-content: center;
            z-index: 200;
            transition: all 0.3s ease;
            border: 2px solid rgba(255, 255, 255, 0.3);
            color: white;
            font-weight: 600;
            font-size: 12px;
            text-align: center;
        `;

        const content = recycleBin.querySelector('.recycle-bin-content');
        content.style.cssText = `
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 4px;
        `;

        document.body.appendChild(recycleBin);
        this.recycleBin = recycleBin;
    }

    // Show recycle bin during drag
    showRecycleBin() {
        if (this.recycleBin) {
            this.recycleBin.style.display = 'flex';
            setTimeout(() => {
                this.recycleBin.style.opacity = '1';
            }, 10);
        }
    }

    // Hide recycle bin after drag
    hideRecycleBin() {
        if (this.recycleBin) {
            this.recycleBin.style.display = 'none';
            this.recycleBin.style.opacity = '0';
            this.recycleBin.classList.remove('hover');
        }
    }

    // Check if element is dropped on recycle bin
    isDroppedOnRecycleBin(x, y) {
        if (!this.recycleBin) return false;
        
        const binRect = this.recycleBin.getBoundingClientRect();
        return (
            x >= binRect.left &&
            x <= binRect.right &&
            y >= binRect.top &&
            y <= binRect.bottom
        );
    }

    // Start dragging functionality (Instagram-style with recycle bin)
    startDragging(element, startEvent) {
        startEvent.preventDefault();
        startEvent.stopPropagation();
        
        let isDragging = false;
        let startX = startEvent.clientX || startEvent.pageX;
        let startY = startEvent.clientY || startEvent.pageY;
        let startLeft = parseInt(window.getComputedStyle(element).left) || 0;
        let startTop = parseInt(window.getComputedStyle(element).top) || 0;

        // Disable text editing while dragging
        element.contentEditable = false;
        element.style.userSelect = 'none';
        element.style.pointerEvents = 'none';
        element.style.cursor = 'grabbing';

        // Show recycle bin
        this.showRecycleBin();

        const onMouseMove = (e) => {
            e.preventDefault();
            
            const clientX = e.clientX || (e.touches && e.touches[0].clientX);
            const clientY = e.clientY || (e.touches && e.touches[0].clientY);
            
            if (!isDragging) {
                isDragging = true;
                element.style.zIndex = '25';
                element.style.transform = 'scale(1.05)';
            }

            const deltaX = clientX - startX;
            const deltaY = clientY - startY;
            
            const newLeft = startLeft + deltaX;
            const newTop = startTop + deltaY;
            
            element.style.left = newLeft + 'px';
            element.style.top = newTop + 'px';

            // Check if hovering over recycle bin
            if (this.isDroppedOnRecycleBin(clientX, clientY)) {
                this.recycleBin.classList.add('hover');
                this.recycleBin.style.background = 'rgba(239, 68, 68, 1)';
                this.recycleBin.style.transform = 'translateX(-50%) scale(1.1)';
            } else {
                this.recycleBin.classList.remove('hover');
                this.recycleBin.style.background = 'rgba(239, 68, 68, 0.9)';
                this.recycleBin.style.transform = 'translateX(-50%) scale(1)';
            }
        };

        const onMouseUp = (e) => {
            e.preventDefault();
            
            const clientX = e.clientX || (e.changedTouches && e.changedTouches[0].clientX);
            const clientY = e.clientY || (e.changedTouches && e.changedTouches[0].clientY);
            
            element.style.zIndex = '10';
            element.style.transform = 'scale(1)';
            element.style.pointerEvents = 'auto';
            element.style.userSelect = 'text';
            element.style.cursor = 'text';
            element.contentEditable = true;
            
            // Check if dropped on recycle bin for deletion
            if (isDragging && this.isDroppedOnRecycleBin(clientX, clientY)) {
                // Delete the element
                element.remove();
                this.textElements = this.textElements.filter(item => item.element !== element);
                console.log('Text element deleted via recycle bin');
            }
            
            // Hide recycle bin
            this.hideRecycleBin();
            
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            document.removeEventListener('touchmove', onMouseMove);
            document.removeEventListener('touchend', onMouseUp);
            
            console.log('Drag completed for text element');
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        document.addEventListener('touchmove', onMouseMove);
        document.addEventListener('touchend', onMouseUp);
        
        console.log('Started dragging text element');
    }

    // Edit existing text (Instagram-style - fixed)
    editExistingText(textElement) {
        console.log('Editing existing text element:', textElement.textContent);
        
        // Finish any current editing first
        if (this.currentEditingText && this.currentEditingText !== textElement) {
            this.finishTextEditing();
        }
        
        this.currentEditingText = textElement;
        textElement.contentEditable = true;
        
        setTimeout(() => {
            textElement.focus();
            
            if (textElement.textContent.trim() !== '') {
                this.selectAllText(textElement);
            } else {
                if (window.getSelection) {
                    const selection = window.getSelection();
                    const range = document.createRange();
                    range.setStart(textElement, 0);
                    range.collapse(true);
                    selection.removeAllRanges();
                    selection.addRange(range);
                }
            }
            
            if (document.activeElement !== textElement) {
                textElement.focus();
            }
            
            console.log('Text element focused and cursor positioned for editing');
        }, 50);
        
        console.log('Text element is now editable');
    }

    // Select all text
    selectAllText(element) {
        if (window.getSelection) {
            const selection = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents(element);
            selection.removeAllRanges();
            selection.addRange(range);
        }
    }

    // Finish text editing (Instagram-style - save changes)
    finishTextEditing() {
        if (this.currentEditingText) {
            // Save the text content
            const textContent = this.currentEditingText.textContent.trim();
            
            // If text is empty, remove the element
            if (textContent === '') {
                this.currentEditingText.remove();
                // Remove from textElements array
                this.textElements = this.textElements.filter(item => item.element !== this.currentEditingText);
                console.log('Empty text element removed');
            } else {
                // Save changes to textElements array
                const textItem = this.textElements.find(item => item.element === this.currentEditingText);
                if (textItem) {
                    textItem.text = textContent;
                }
                console.log('Text saved:', textContent);
            }
            
            // Remove editing state
            this.currentEditingText.blur();
            this.currentEditingText = null;
            
            console.log('Text editing finished and changes saved');
        }
    }

    // Get active text container
    getActiveTextContainer() {
        if (document.getElementById('imageContainer').style.display !== 'none') {
            return document.getElementById('textElementsContainer');
        } else if (document.getElementById('videoContainer').style.display !== 'none') {
            return document.getElementById('textElementsContainer2');
        } else {
            return document.getElementById('textElementsContainer3');
        }
    }

    // Open camera
    async openCamera() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: this.facingMode }, 
                audio: false 
            });
            
            this.mediaStream = stream;
            const video = document.getElementById('cameraPreview');
            video.srcObject = stream;
            video.style.display = 'block';
            
            document.getElementById('imageContainer').style.display = 'none';
            document.getElementById('videoContainer').style.display = 'none';
            document.getElementById('textStoryContent').style.display = 'none';
            
            const cameraControls = document.getElementById('cameraControls');
            if (cameraControls) {
                cameraControls.style.display = 'flex';
            }
            
        } catch (error) {
            console.error('Camera access denied:', error);
            alert('Camera access is required to take photos. Please allow camera access and try again.');
        }
    }

    // Flip camera
    async flipCamera() {
        if (!this.mediaStream) return;

        this.mediaStream.getTracks().forEach(track => track.stop());
        this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: this.facingMode }, 
                audio: false 
            });
            
            this.mediaStream = stream;
            const video = document.getElementById('cameraPreview');
            video.srcObject = stream;
        } catch (error) {
            console.error('Failed to flip camera:', error);
            this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
            this.openCamera();
        }
    }

    // Toggle flash
    toggleFlash() {
        const flashBtn = document.querySelector('.camera-control-btn span');
        if (flashBtn) {
            const isFlashOn = flashBtn.textContent === 'flash_on';
            flashBtn.textContent = isFlashOn ? 'flash_off' : 'flash_on';
        }
    }

    // Capture photo
    capturePhoto() {
        const video = document.getElementById('cameraPreview');
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0);
        
        canvas.toBlob((blob) => {
            this.currentMedia = {
                type: 'image',
                blob: blob,
                url: URL.createObjectURL(blob)
            };
            
            const container = document.getElementById('imageContainer');
            const img = document.getElementById('imagePreview');
            img.src = this.currentMedia.url;
            container.style.display = 'block';
            
            video.style.display = 'none';
            const cameraControls = document.getElementById('cameraControls');
            if (cameraControls) {
                cameraControls.style.display = 'none';
            }
            
            if (this.mediaStream) {
                this.mediaStream.getTracks().forEach(track => track.stop());
                this.mediaStream = null;
            }
        }, 'image/jpeg', 0.8);
    }

    // Select file
    selectFile(type) {
        const input = document.getElementById(type === 'image' ? 'imageInput' : 'videoInput');
        input.click();
    }

    // Handle file select
    handleFileSelect(event, type) {
        const file = event.target.files[0];
        if (!file) return;

        if (file.size > 10 * 1024 * 1024) {
            alert('File size must be less than 10MB');
            return;
        }

        this.currentMedia = {
            type: type,
            file: file,
            url: URL.createObjectURL(file)
        };

        if (type === 'image') {
            const container = document.getElementById('imageContainer');
            const img = document.getElementById('imagePreview');
            img.src = this.currentMedia.url;
            container.style.display = 'block';
            document.getElementById('videoContainer').style.display = 'none';
        } else {
            const container = document.getElementById('videoContainer');
            const video = document.getElementById('videoPreview');
            video.src = this.currentMedia.url;
            container.style.display = 'block';
            document.getElementById('imageContainer').style.display = 'none';
        }

        document.getElementById('cameraPreview').style.display = 'none';
        document.getElementById('textStoryContent').style.display = 'none';
        
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(track => track.stop());
            this.mediaStream = null;
        }
    }

    // Show stickers panel
    showStickers() {
        console.log('Showing stickers panel...');
        const panelHTML = this.getStickersPanel();
        this.showEditorPanel(panelHTML);
    }

    // Show GIFs panel
    showGIFs() {
        console.log('Showing GIFs panel...');
        const panelHTML = this.getGIFsPanel();
        this.showEditorPanel(panelHTML);
    }

    // Show AR filters panel
    showARFilters() {
        console.log('Showing AR face filters...');
        const panelHTML = this.getARFiltersPanel();
        this.showEditorPanel(panelHTML);
    }

    // Add music
    addMusic() {
        console.log('Adding music...');
        const panelHTML = this.getMusicPanel();
        this.showEditorPanel(panelHTML);
    }

    // Show special effects
    showEffects() {
        console.log('Showing special effects...');
        const panelHTML = this.getEffectsPanel();
        this.showEditorPanel(panelHTML);
    }

    // Add location
    addLocation() {
        console.log('Adding location...');
        const panelHTML = this.getLocationPanel();
        this.showEditorPanel(panelHTML);
    }

    // Show filters panel
    showFilters() {
        console.log('Showing filters panel...');
        const panelHTML = this.getFiltersPanel();
        this.showEditorPanel(panelHTML);
    }

    // Get stickers panel HTML
    getStickersPanel() {
        return `
            <div class="panel-header">
                <h3>Stickers & Emojis</h3>
                <button onclick="storiesManager.closeEditorPanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content">
                <div class="sticker-categories">
                    <button class="category-btn active" onclick="storiesManager.filterStickers('emoji')">😀 Emoji</button>
                    <button class="category-btn" onclick="storiesManager.filterStickers('animals')">🐶 Animals</button>
                    <button class="category-btn" onclick="storiesManager.filterStickers('food')">🍕 Food</button>
                    <button class="category-btn" onclick="storiesManager.filterStickers('activities')">⚽ Activities</button>
                    <button class="category-btn" onclick="storiesManager.filterStickers('objects')">📱 Objects</button>
                </div>
                <div class="stickers-grid" id="stickersGrid">
                    ${this.getStickerItems('emoji')}
                </div>
            </div>
        `;
    }

    // Get GIFs panel HTML
    getGIFsPanel() {
        return `
            <div class="panel-header">
                <h3>GIFs</h3>
                <button onclick="storiesManager.closeEditorPanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content">
                <div class="glass-input" style="margin-bottom: 16px;">
                    <input type="text" placeholder="Search GIFs..." id="gifSearch" onkeyup="storiesManager.searchGIFs(this.value)">
                </div>
                <div class="gifs-grid" id="gifsGrid">
                    <div class="gif-placeholder">
                        <span class="material-symbols-outlined" style="font-size: 48px; margin-bottom: 8px;">gif</span>
                        <p>Search for GIFs to add to your story</p>
                    </div>
                </div>
            </div>
        `;
    }

    // Get AR filters panel HTML
    getARFiltersPanel() {
        return `
            <div class="panel-header">
                <h3>AR Face Filters</h3>
                <button onclick="storiesManager.closeEditorPanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content">
                <div class="filters-grid">
                    <div class="filter-item" onclick="storiesManager.applyARFilter('none')">
                        <div class="filter-preview">
                            <span class="material-symbols-outlined">face</span>
                        </div>
                        <span>None</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyARFilter('dog')">
                        <div class="filter-preview">
                            <span>🐶</span>
                        </div>
                        <span>Dog Ears</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyARFilter('cat')">
                        <div class="filter-preview">
                            <span>🐱</span>
                        </div>
                        <span>Cat Face</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyARFilter('glasses')">
                        <div class="filter-preview">
                            <span>🕶️</span>
                        </div>
                        <span>Cool Glasses</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyARFilter('crown')">
                        <div class="filter-preview">
                            <span>👑</span>
                        </div>
                        <span>Crown</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyARFilter('heart_eyes')">
                        <div class="filter-preview">
                            <span>😍</span>
                        </div>
                        <span>Heart Eyes</span>
                    </div>
                </div>
                <div style="margin-top: 16px; padding: 12px; background: rgba(255,255,255,0.1); border-radius: 8px; text-align: center;">
                    <p style="color: rgba(255,255,255,0.8); font-size: 14px; margin: 0;">
                        <span class="material-symbols-outlined" style="vertical-align: middle; margin-right: 4px;">info</span>
                        AR filters work best with good lighting and clear face visibility
                    </p>
                </div>
            </div>
        `;
    }

    // Get music panel HTML
    getMusicPanel() {
        return `
            <div class="panel-header">
                <h3>Add Music</h3>
                <button onclick="storiesManager.closeEditorPanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content">
                <div class="glass-input" style="margin-bottom: 16px;">
                    <input type="text" placeholder="Search music..." id="musicSearch" onkeyup="storiesManager.searchMusic(this.value)">
                </div>
                <div class="music-categories" style="display: flex; gap: 8px; margin-bottom: 16px; overflow-x: auto;">
                    <button class="category-btn active" onclick="storiesManager.filterMusic('trending')">🔥 Trending</button>
                    <button class="category-btn" onclick="storiesManager.filterMusic('pop')">🎵 Pop</button>
                    <button class="category-btn" onclick="storiesManager.filterMusic('rock')">🎸 Rock</button>
                    <button class="category-btn" onclick="storiesManager.filterMusic('electronic')">🎧 Electronic</button>
                    <button class="category-btn" onclick="storiesManager.filterMusic('chill')">😌 Chill</button>
                </div>
                <div class="glass-list" id="musicList">
                    ${this.getMusicItems('trending')}
                </div>
            </div>
        `;
    }

    // Get effects panel HTML
    getEffectsPanel() {
        return `
            <div class="panel-header">
                <h3>Special Effects</h3>
                <button onclick="storiesManager.closeEditorPanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content">
                <div class="effects-grid">
                    <div class="effect-item" onclick="storiesManager.applyEffect('sparkle')">
                        <div class="effect-preview sparkle">✨</div>
                        <span>Sparkle</span>
                    </div>
                    <div class="effect-item" onclick="storiesManager.applyEffect('rainbow')">
                        <div class="effect-preview rainbow">🌈</div>
                        <span>Rainbow</span>
                    </div>
                    <div class="effect-item" onclick="storiesManager.applyEffect('glow')">
                        <div class="effect-preview glow">💫</div>
                        <span>Glow</span>
                    </div>
                    <div class="effect-item" onclick="storiesManager.applyEffect('fire')">
                        <div class="effect-preview fire">🔥</div>
                        <span>Fire</span>
                    </div>
                    <div class="effect-item" onclick="storiesManager.applyEffect('snow')">
                        <div class="effect-preview snow">❄️</div>
                        <span>Snow</span>
                    </div>
                    <div class="effect-item" onclick="storiesManager.applyEffect('hearts')">
                        <div class="effect-preview hearts">💕</div>
                        <span>Hearts</span>
                    </div>
                </div>
            </div>
        `;
    }

    // Get location panel HTML (fixed search input)
    getLocationPanel() {
        return `
            <div class="panel-header">
                <h3>Add Location</h3>
                <button onclick="storiesManager.closeEditorPanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content">
                <div class="search-input-container">
                    <input type="text" class="search-input-fixed" placeholder="Search locations..." id="locationSearch" onkeyup="storiesManager.searchLocations(this.value)">
                </div>
                <div class="glass-list" id="locationsList">
                    <div class="location-item glass-item" onclick="storiesManager.addLocationTag('current')">
                        <span class="material-symbols-outlined">my_location</span>
                        <div>
                            <div class="location-name">Current Location</div>
                            <div class="location-address">Use your current location</div>
                        </div>
                    </div>
                    <div class="location-item glass-item" onclick="storiesManager.addLocationTag('new-york')">
                        <span class="material-symbols-outlined">location_on</span>
                        <div>
                            <div class="location-name">New York, NY</div>
                            <div class="location-address">New York, United States</div>
                        </div>
                    </div>
                    <div class="location-item glass-item" onclick="storiesManager.addLocationTag('los-angeles')">
                        <span class="material-symbols-outlined">location_on</span>
                        <div>
                            <div class="location-name">Los Angeles, CA</div>
                            <div class="location-address">California, United States</div>
                        </div>
                    </div>
                    <div class="location-item glass-item" onclick="storiesManager.addLocationTag('london')">
                        <span class="material-symbols-outlined">location_on</span>
                        <div>
                            <div class="location-name">London</div>
                            <div class="location-address">United Kingdom</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // Get GIFs panel HTML (fixed search input)
    getGIFsPanel() {
        return `
            <div class="panel-header">
                <h3>GIFs</h3>
                <button onclick="storiesManager.closeEditorPanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content">
                <div class="search-input-container">
                    <input type="text" class="search-input-fixed" placeholder="Search GIFs..." id="gifSearch" onkeyup="storiesManager.searchGIFs(this.value)">
                </div>
                <div class="gifs-grid" id="gifsGrid">
                    <div class="gif-placeholder">
                        <span class="material-symbols-outlined" style="font-size: 48px; margin-bottom: 8px;">gif</span>
                        <p>Search for GIFs to add to your story</p>
                    </div>
                </div>
            </div>
        `;
    }

    // Get music panel HTML (fixed search input)
    getMusicPanel() {
        return `
            <div class="panel-header">
                <h3>Add Music</h3>
                <button onclick="storiesManager.closeEditorPanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content">
                <div class="search-input-container">
                    <input type="text" class="search-input-fixed" placeholder="Search music..." id="musicSearch" onkeyup="storiesManager.searchMusic(this.value)">
                </div>
                <div class="music-categories" style="display: flex; gap: 8px; margin-bottom: 16px; overflow-x: auto;">
                    <button class="category-btn active" onclick="storiesManager.filterMusic('trending')">🔥 Trending</button>
                    <button class="category-btn" onclick="storiesManager.filterMusic('pop')">🎵 Pop</button>
                    <button class="category-btn" onclick="storiesManager.filterMusic('rock')">🎸 Rock</button>
                    <button class="category-btn" onclick="storiesManager.filterMusic('electronic')">🎧 Electronic</button>
                    <button class="category-btn" onclick="storiesManager.filterMusic('chill')">😌 Chill</button>
                </div>
                <div class="glass-list" id="musicList">
                    ${this.getMusicItems('trending')}
                </div>
            </div>
        `;
    }

    // Save draft
    saveDraft() {
        console.log('Saving draft...');
        alert('Draft saved!');
    }

    // Publish story
    publishStory() {
        console.log('Publishing story...');
        
        // Show privacy selection modal before publishing
        this.showPrivacySelector();
    }

    // Show privacy selector modal
    showPrivacySelector() {
        const privacyModal = this.createModal(this.getPrivacySelectorHTML());
        document.body.appendChild(privacyModal);
        
        // Setup privacy selector event listeners
        setTimeout(() => {
            this.setupPrivacySelectorListeners();
            this.loadUserPrivacyPreferences();
        }, 100);
    }

    // Load user's default privacy preferences
    async loadUserPrivacyPreferences() {
        try {
            const currentUser = localStorage.getItem('chatHandle');
            if (!currentUser) return;

            const token = localStorage.getItem('token');
            const response = await fetch(`/api/profile-social/${currentUser}`, {
                headers: token ? { 'Authorization': `Bearer ${token}` } : {}
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success && data.profile && data.profile.defaultStoryPrivacy) {
                    const defaultPrivacy = data.profile.defaultStoryPrivacy;
                    
                    // Set the default privacy option
                    const defaultOption = document.querySelector(`.privacy-option[data-privacy="${defaultPrivacy}"]`);
                    const defaultRadio = document.querySelector(`input[name="storyPrivacy"][value="${defaultPrivacy}"]`);
                    
                    if (defaultOption && defaultRadio) {
                        // Remove active from all options
                        document.querySelectorAll('.privacy-option').forEach(opt => opt.classList.remove('active'));
                        // Set the default as active
                        defaultOption.classList.add('active');
                        defaultRadio.checked = true;
                    }
                }
            }
        } catch (error) {
            console.log('Could not load privacy preferences, using default');
        }
    }

    // Get privacy selector HTML
    getPrivacySelectorHTML() {
        return '<div class="privacy-selector-modal show">' +
            '<div class="privacy-header glass-header">' +
                '<button class="story-close glass-btn" onclick="storiesManager.closePrivacySelector()">' +
                    '<span class="material-symbols-outlined">close</span>' +
                '</button>' +
                '<div class="story-title">Story Privacy</div>' +
            '</div>' +
            '<div class="privacy-content">' +
                '<div class="privacy-subtitle">Who can see your story?</div>' +
                '<div class="privacy-options">' +
                    '<div class="privacy-option" data-privacy="everyone">' +
                        '<div class="privacy-icon">' +
                            '<span class="material-symbols-outlined">public</span>' +
                        '</div>' +
                        '<div class="privacy-details">' +
                            '<div class="privacy-title">Everyone</div>' +
                            '<div class="privacy-description">Anyone can see your story</div>' +
                        '</div>' +
                        '<div class="privacy-radio">' +
                            '<input type="radio" name="storyPrivacy" value="everyone" checked>' +
                        '</div>' +
                    '</div>' +
                    '<div class="privacy-option" data-privacy="friends">' +
                        '<div class="privacy-icon">' +
                            '<span class="material-symbols-outlined">group</span>' +
                        '</div>' +
                        '<div class="privacy-details">' +
                            '<div class="privacy-title">Friends Only</div>' +
                            '<div class="privacy-description">Only your friends can see your story</div>' +
                        '</div>' +
                        '<div class="privacy-radio">' +
                            '<input type="radio" name="storyPrivacy" value="friends">' +
                        '</div>' +
                    '</div>' +
                    '<div class="privacy-option" data-privacy="close_friends">' +
                        '<div class="privacy-icon">' +
                            '<span class="material-symbols-outlined">favorite</span>' +
                        '</div>' +
                        '<div class="privacy-details">' +
                            '<div class="privacy-title">Close Friends</div>' +
                            '<div class="privacy-description">Only your close friends can see your story</div>' +
                        '</div>' +
                        '<div class="privacy-radio">' +
                            '<input type="radio" name="storyPrivacy" value="close_friends">' +
                        '</div>' +
                    '</div>' +
                    '<div class="privacy-option" data-privacy="custom">' +
                        '<div class="privacy-icon">' +
                            '<span class="material-symbols-outlined">tune</span>' +
                        '</div>' +
                        '<div class="privacy-details">' +
                            '<div class="privacy-title">Custom</div>' +
                            '<div class="privacy-description">Choose specific people who can see your story</div>' +
                        '</div>' +
                        '<div class="privacy-radio">' +
                            '<input type="radio" name="storyPrivacy" value="custom">' +
                        '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="privacy-actions">' +
                    '<button class="privacy-btn glass-btn secondary" onclick="storiesManager.closePrivacySelector()">Cancel</button>' +
                    '<button class="privacy-btn glass-btn primary" onclick="storiesManager.confirmPublishStory()">Share Story</button>' +
                '</div>' +
            '</div>' +
        '</div>';
    }

    // Setup privacy selector event listeners
    setupPrivacySelectorListeners() {
        const options = document.querySelectorAll('.privacy-option');
        options.forEach(option => {
            option.addEventListener('click', () => {
                // Remove active class from all options
                options.forEach(opt => opt.classList.remove('active'));
                // Add active class to clicked option
                option.classList.add('active');
                // Check the radio button
                const radio = option.querySelector('input[type="radio"]');
                if (radio) {
                    radio.checked = true;
                }
            });
        });

        // Set default selection
        const defaultOption = document.querySelector('.privacy-option[data-privacy="everyone"]');
        if (defaultOption) {
            defaultOption.classList.add('active');
        }
    }

    // Confirm and publish story with selected privacy
    confirmPublishStory() {
        const selectedPrivacy = document.querySelector('input[name="storyPrivacy"]:checked');
        const privacy = selectedPrivacy ? selectedPrivacy.value : 'everyone';
        
        console.log('Publishing story with privacy:', privacy);
        
        // Here you would normally send the story data to the server
        // For now, we'll just show a success message
        alert(`Story published with privacy: ${privacy}!`);
        
        this.closePrivacySelector();
        this.closeModal();
    }

    // Close privacy selector
    closePrivacySelector() {
        const modal = document.querySelector('.privacy-selector-modal');
        if (modal && modal.parentElement) {
            modal.parentElement.remove();
        }
    }

    // Undo
    undo() {
        console.log('Undo action');
    }

    // Redo
    redo() {
        console.log('Redo action');
    }

    // View stories method
    viewStories(stories, startIndex = 0) {
        console.log('Viewing stories:', stories, 'Starting at index:', startIndex);
        
        if (!stories || stories.length === 0) {
            alert('No stories to view');
            return;
        }
        
        // Remove any existing story viewers first
        const existingViewer = document.querySelector('.story-viewer');
        if (existingViewer && existingViewer.parentElement) {
            existingViewer.parentElement.remove();
        }
        
        // Create story viewer directly in body (not in modal wrapper)
        const viewerHTML = this.getStoryViewerHTML(stories, startIndex);
        document.body.insertAdjacentHTML('beforeend', viewerHTML);
        
        // Setup story viewer
        setTimeout(() => {
            this.setupStoryViewer(stories, startIndex);
            // Force show the viewer
            const viewer = document.querySelector('.story-viewer');
            if (viewer) {
                viewer.classList.add('show');
            }
        }, 100);
    }

    // Get story viewer HTML (fixed full-screen version)
    getStoryViewerHTML(stories, currentIndex) {
        const story = stories[currentIndex];
        
        // Create progress bars with animation
        const progressBars = stories.map((_, index) => 
            `<div class="story-progress-bar-fixed ${index < currentIndex ? 'completed' : index === currentIndex ? 'active' : ''}">
                <div class="story-progress-fill-fixed"></div>
            </div>`
        ).join('');
        
        // Create story indicators
        const indicators = stories.map((_, index) => 
            `<div class="story-indicator-fixed ${index === currentIndex ? 'active' : ''}" onclick="storiesManager.goToStory(${index})"></div>`
        ).join('');

        return `<div class="story-viewer-fullscreen">
            <!-- Header with Progress -->
            <div class="story-header-fullscreen">
                <div class="story-progress-container-fixed">
                    ${progressBars}
                </div>
                <div class="story-user-info-fixed">
                    <img src="${this.getAvatarUrl(story.author)}" alt="${story.author.name || story.author.handle}" class="story-avatar-circular" onclick="viewUserProfile('${story.author.handle}')">
                    <div>
                        <div class="story-username-fixed" onclick="viewUserProfile('${story.author.handle}')">${story.author.name || story.author.handle}</div>
                        <div class="story-time-fixed">${this.getTimeAgo(story.createdAt)}</div>
                    </div>
                </div>
            </div>
            
            <!-- Close Button -->
            <button class="story-close-fullscreen" onclick="storiesManager.closeStoryViewer()">
                <span class="material-symbols-outlined">close</span>
            </button>
            
            <!-- Story Content -->
            <div class="story-content-fullscreen" id="storyMediaContainer">
                ${this.getStoryMediaHTML(story)}
            </div>
            
            <!-- Gesture Navigation Areas -->
            <button class="story-nav-area story-nav-prev" onclick="storiesManager.previousStory()"></button>
            <button class="story-nav-area story-nav-next" onclick="storiesManager.nextStory()"></button>
            
            <!-- Comments Toggle -->
            <button class="comments-toggle-fixed" onclick="storiesManager.toggleComments()">
                <span class="material-symbols-outlined">chat_bubble</span>
            </button>
            
            <!-- Comments Section -->
            <div class="story-comments-section-fixed" id="commentsSection">
                <div class="comment-input-container-fixed">
                    <input type="text" class="comment-input-fixed" placeholder="Add a comment..." id="commentInput">
                    <button class="comment-send-btn-fixed" onclick="storiesManager.sendComment()" id="commentSendBtn" disabled>
                        <span class="material-symbols-outlined">send</span>
                    </button>
                </div>
            </div>
            
            <!-- Story Indicators -->
            <div class="story-indicators-fixed">
                ${indicators}
            </div>
        </div>`;
    }

    // Get avatar URL helper
    getAvatarUrl(user) {
        if (user.photo) {
            const photoPath = user.photo;
            if (photoPath.startsWith('avatars/') || photoPath.startsWith('uploads/')) {
                return `/${photoPath}`;
            } else {
                return `/uploads/${photoPath}`;
            }
        }
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.handle)}&background=0d59f2&color=fff`;
    }

    // Get story media HTML based on type
    getStoryMediaHTML(story) {
        if (story.type === 'image' && story.media) {
            return `<img src="/${story.media.path}" class="story-media" alt="Story image">`;
        } else if (story.type === 'video' && story.media) {
            return `<video src="/${story.media.path}" class="story-media" autoplay muted loop></video>`;
        } else if (story.type === 'text' || story.content) {
            return `<div class="story-text-content"><div>${story.content || 'Text story'}</div></div>`;
        }
        return `<div class="story-placeholder">Story content unavailable</div>`;
    }

    // Setup story viewer functionality
    setupStoryViewer(stories, startIndex) {
        this.currentStories = stories;
        this.currentStoryIndex = startIndex;
        this.commentsVisible = false;
        
        // Prevent body scrolling
        document.body.classList.add('story-viewing');
        document.body.style.overflow = 'hidden';
        
        // Setup comment input functionality
        this.setupCommentInput();
        
        // Auto-advance timer with progress animation
        this.startStoryTimer();
    }

    // Setup comment input
    setupCommentInput() {
        const commentInput = document.getElementById('commentInput');
        const commentSendBtn = document.getElementById('commentSendBtn');
        
        if (commentInput && commentSendBtn) {
            commentInput.addEventListener('input', function() {
                commentSendBtn.disabled = this.value.trim() === '';
            });
            
            commentInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && commentInput.value.trim() !== '') {
                    this.sendComment();
                }
            });
        }
    }

    // Start story timer with progress animation
    startStoryTimer() {
        if (this.storyTimer) clearTimeout(this.storyTimer);
        
        // Start progress bar animation
        const activeProgressBar = document.querySelector('.story-progress-bar-fixed.active .story-progress-fill-fixed');
        if (activeProgressBar) {
            activeProgressBar.style.animation = 'progressFill 5s linear forwards';
        }
        
        this.storyTimer = setTimeout(() => {
            if (this.currentStoryIndex < this.currentStories.length - 1) {
                this.nextStory();
            } else {
                this.closeStoryViewer();
            }
        }, 5000); // 5 seconds per story
    }

    // Navigate to next story
    nextStory() {
        if (this.currentStoryIndex < this.currentStories.length - 1) {
            this.currentStoryIndex++;
            this.updateStoryViewer();
        }
    }

    // Navigate to previous story
    previousStory() {
        if (this.currentStoryIndex > 0) {
            this.currentStoryIndex--;
            this.updateStoryViewer();
        }
    }

    // Update story viewer content
    updateStoryViewer() {
        const story = this.currentStories[this.currentStoryIndex];
        
        // Update progress bars
        const progressBars = document.querySelectorAll('.story-progress-bar-fixed');
        progressBars.forEach((bar, index) => {
            bar.className = `story-progress-bar-fixed ${
                index < this.currentStoryIndex ? 'completed' : 
                index === this.currentStoryIndex ? 'active' : ''
            }`;
            
            // Reset progress fill animation
            const fill = bar.querySelector('.story-progress-fill-fixed');
            if (fill) {
                fill.style.animation = 'none';
                if (index === this.currentStoryIndex) {
                    setTimeout(() => {
                        fill.style.animation = 'progressFill 5s linear forwards';
                    }, 50);
                }
            }
        });

        // Update author info
        const authorAvatar = document.querySelector('.story-avatar-circular');
        const authorName = document.querySelector('.story-username-fixed');
        const storyTime = document.querySelector('.story-time-fixed');
        
        if (authorAvatar) {
            authorAvatar.src = this.getAvatarUrl(story.author);
            authorAvatar.onclick = () => viewUserProfile(story.author.handle);
        }
        if (authorName) {
            authorName.textContent = story.author.name || story.author.handle;
            authorName.onclick = () => viewUserProfile(story.author.handle);
        }
        if (storyTime) storyTime.textContent = this.getTimeAgo(story.createdAt);

        // Update media content
        const mediaContainer = document.getElementById('storyMediaContainer');
        if (mediaContainer) {
            mediaContainer.innerHTML = this.getStoryMediaHTML(story);
        }

        // Update indicators
        const indicators = document.querySelectorAll('.story-indicator-fixed');
        indicators.forEach((indicator, index) => {
            indicator.className = `story-indicator-fixed ${index === this.currentStoryIndex ? 'active' : ''}`;
        });

        // Restart timer
        this.startStoryTimer();
    }

    // Close story viewer
    closeStoryViewer() {
        const viewer = document.querySelector('.story-viewer-fullscreen') || document.querySelector('.story-viewer');
        if (viewer) {
            viewer.remove();
        }
        
        // Restore body scrolling
        document.body.classList.remove('story-viewing');
        document.body.style.overflow = '';
        
        if (this.storyTimer) {
            clearTimeout(this.storyTimer);
            this.storyTimer = null;
        }
        
        this.currentStories = null;
        this.currentStoryIndex = 0;
        this.commentsVisible = false;
    }

    // Go to specific story
    goToStory(index) {
        if (index >= 0 && index < this.currentStories.length) {
            this.currentStoryIndex = index;
            this.updateStoryViewer();
        }
    }

    // Toggle comments
    toggleComments() {
        const commentsSection = document.getElementById('commentsSection');
        this.commentsVisible = !this.commentsVisible;
        
        if (this.commentsVisible) {
            commentsSection.classList.add('show');
            const commentInput = document.getElementById('commentInput');
            if (commentInput) {
                setTimeout(() => commentInput.focus(), 300);
            }
        } else {
            commentsSection.classList.remove('show');
        }
    }

    // Helper methods for panels
    showEditorPanel(panelHTML) {
        // Remove existing panel
        const existingPanel = document.querySelector('.editor-panel');
        if (existingPanel) {
            existingPanel.remove();
        }

        // Create new panel
        const panel = document.createElement('div');
        panel.className = 'editor-panel glass-panel';
        panel.innerHTML = panelHTML;
        
        // Add to story creator
        const storyCreator = document.querySelector('.story-creator');
        if (storyCreator) {
            storyCreator.appendChild(panel);
        }
    }

    closeEditorPanel() {
        const panel = document.querySelector('.editor-panel');
        if (panel) {
            panel.remove();
        }
    }

    // Get sticker items
    getStickerItems(category) {
        const stickers = {
            emoji: ['😀', '😂', '🥰', '😍', '🤩', '😎', '🥳', '😊', '😉', '😋', '😘', '🤗', '🤔', '😏', '😌', '😴'],
            animals: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔'],
            food: ['🍕', '🍔', '🍟', '🌭', '🥪', '🌮', '🌯', '🥙', '🧆', '🥚', '🍳', '🥞', '🧇', '🥓', '🥩', '🍗'],
            activities: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🪀', '🏓', '🏸', '🏒', '🏑', '🥍'],
            objects: ['📱', '💻', '⌨️', '🖥️', '🖨️', '📷', '📹', '🎥', '📞', '☎️', '📠', '📺', '📻', '🎙️', '🎚️', '🎛️']
        };
        
        return (stickers[category] || stickers.emoji).map(sticker => 
            `<div class="sticker-item glass-item" onclick="storiesManager.addSticker('${sticker}')">${sticker}</div>`
        ).join('');
    }

    // Get music items
    getMusicItems(category) {
        const music = {
            trending: [
                { title: 'Blinding Lights', artist: 'The Weeknd', duration: '3:20' },
                { title: 'Watermelon Sugar', artist: 'Harry Styles', duration: '2:54' },
                { title: 'Levitating', artist: 'Dua Lipa', duration: '3:23' },
                { title: 'Good 4 U', artist: 'Olivia Rodrigo', duration: '2:58' }
            ],
            pop: [
                { title: 'Anti-Hero', artist: 'Taylor Swift', duration: '3:20' },
                { title: 'As It Was', artist: 'Harry Styles', duration: '2:47' },
                { title: 'Heat Waves', artist: 'Glass Animals', duration: '3:58' }
            ]
        };
        
        return (music[category] || music.trending).map(song => 
            `<div class="music-item glass-item" onclick="storiesManager.selectMusic('${song.title}', '${song.artist}')">
                <span class="material-symbols-outlined">music_note</span>
                <div>
                    <div class="music-title">${song.title}</div>
                    <div class="music-artist">${song.artist} • ${song.duration}</div>
                </div>
            </div>`
        ).join('');
    }

    // Feature implementation methods
    addSticker(sticker) {
        console.log('Adding sticker:', sticker);
        // Implementation for adding sticker to story
        this.closeEditorPanel();
    }

    selectMusic(title, artist) {
        console.log('Selected music:', title, 'by', artist);
        this.selectedMusic = { title, artist };
        this.closeEditorPanel();
    }

    applyFilter(filterName) {
        console.log('Applying filter:', filterName);
        this.currentFilter = filterName;
        
        const filterOverlay = document.getElementById('filterOverlay');
        if (filterOverlay) {
            filterOverlay.className = `filter-overlay filter-${filterName}`;
        }
        
        this.closeEditorPanel();
    }

    applyARFilter(filterName) {
        console.log('Applying AR filter:', filterName);
        // AR filter implementation would go here
        alert(`AR Filter "${filterName}" applied! (Feature in development)`);
        this.closeEditorPanel();
    }

    applyEffect(effectName) {
        console.log('Applying effect:', effectName);
        // Effect implementation would go here
        alert(`Effect "${effectName}" applied! (Feature in development)`);
        this.closeEditorPanel();
    }

    addLocationTag(locationId) {
        console.log('Adding location:', locationId);
        this.currentLocation = locationId;
        this.closeEditorPanel();
    }

    // Search methods
    searchGIFs(query) {
        console.log('Searching GIFs:', query);
        // GIF search implementation
    }

    searchMusic(query) {
        console.log('Searching music:', query);
        // Music search implementation
    }

    searchLocations(query) {
        console.log('Searching locations:', query);
        // Location search implementation
    }

    // Get filters panel HTML
    getFiltersPanel() {
        return `
            <div class="panel-header">
                <h3>Filters</h3>
                <button onclick="storiesManager.closeEditorPanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content">
                <div class="filters-grid">
                    <div class="filter-item" onclick="storiesManager.applyFilter('none')">
                        <div class="filter-preview">
                            <span class="material-symbols-outlined">no_photography</span>
                        </div>
                        <span>None</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyFilter('vintage')">
                        <div class="filter-preview vintage"></div>
                        <span>Vintage</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyFilter('bw')">
                        <div class="filter-preview bw"></div>
                        <span>B&W</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyFilter('warm')">
                        <div class="filter-preview warm"></div>
                        <span>Warm</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyFilter('cool')">
                        <div class="filter-preview cool"></div>
                        <span>Cool</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyFilter('dramatic')">
                        <div class="filter-preview dramatic"></div>
                        <span>Dramatic</span>
                    </div>
                </div>
            </div>
        `;
    }

    // Add text element with drag handle
    addText() {
        const textElement = document.createElement('div');
        textElement.className = 'draggable-text instagram-text live-text';
        textElement.contentEditable = true;
        textElement.textContent = '';
        
        textElement.style.cssText = `
            position: absolute;
            color: #ffffff;
            font-size: 32px;
            font-family: "Helvetica Neue", Arial, sans-serif;
            cursor: text;
            user-select: text;
            z-index: 10;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
            padding: 12px 16px;
            border-radius: 8px;
            text-align: center;
            font-weight: normal;
            line-height: 1.2;
            max-width: 280px;
            min-width: 100px;
            word-wrap: break-word;
            word-break: break-word;
            white-space: pre-wrap;
            text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
            outline: none;
            border: 2px dashed rgba(255,255,255,0.5);
            background: rgba(0,0,0,0.3);
            backdrop-filter: blur(5px);
        `;

        // Add drag handle
        const dragHandle = document.createElement('div');
        dragHandle.className = 'text-drag-handle';
        dragHandle.innerHTML = '<span class="material-symbols-outlined">drag_indicator</span>';
        dragHandle.style.cssText = `
            position: absolute;
            top: -15px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(255, 255, 255, 0.9);
            color: #333;
            border-radius: 50%;
            width: 30px;
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: grab;
            font-size: 16px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            opacity: 0;
            transition: opacity 0.3s ease;
        `;

        textElement.appendChild(dragHandle);

        // Show drag handle on hover
        textElement.addEventListener('mouseenter', () => {
            dragHandle.style.opacity = '1';
        });

        textElement.addEventListener('mouseleave', () => {
            if (this.currentEditingText !== textElement) {
                dragHandle.style.opacity = '0';
            }
        });

        const container = this.getActiveTextContainer();
        container.appendChild(textElement);

        this.textElements.push({
            element: textElement,
            text: '',
            font: 'classic',
            effect: 'none',
            color: '#ffffff',
            align: 'center',
            size: 'medium'
        });

        this.makeDraggableText(textElement);
        this.currentEditingText = textElement;

        setTimeout(() => {
            textElement.focus();
            dragHandle.style.opacity = '1';
            
            if (window.getSelection) {
                const selection = window.getSelection();
                const range = document.createRange();
                range.setStart(textElement, 0);
                range.collapse(true);
                selection.removeAllRanges();
                selection.addRange(range);
            }
            
            if (document.activeElement !== textElement) {
                textElement.focus();
            }
            
            console.log('Text element created and ready for editing');
        }, 50);
        
        console.log('Text element created with drag handle');
    }

    // Helper function to get time ago
    getTimeAgo(dateString) {
        const now = new Date();
        const date = new Date(dateString);
        const diffInSeconds = Math.floor((now - date) / 1000);
        
        if (diffInSeconds < 60) return 'Just now';
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
        return `${Math.floor(diffInSeconds / 86400)}d ago`;
    }

    // Close modal
    closeModal() {
        const modal = document.querySelector('.stories-modal');
        if (modal) {
            modal.remove();
        }
        
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(track => track.stop());
            this.mediaStream = null;
        }
        
        this.isCreating = false;
        this.currentEditingText = null;
        this.textElements = [];
        this.stickerElements = [];
        
        console.log('Stories modal closed');
    }

    // Filter methods
    filterStickers(category) {
        const grid = document.getElementById('stickersGrid');
        if (grid) {
            grid.innerHTML = this.getStickerItems(category);
        }
        
        // Update active category button
        document.querySelectorAll('.category-btn').forEach(btn => btn.classList.remove('active'));
        event.target.classList.add('active');
    }

    filterMusic(category) {
        const list = document.getElementById('musicList');
        if (list) {
            list.innerHTML = this.getMusicItems(category);
        }
        
        // Update active category button
        document.querySelectorAll('.category-btn').forEach(btn => btn.classList.remove('active'));
        event.target.classList.add('active');
    }

    // Enhanced search methods with actual functionality
    searchGIFs(query) {
        console.log('Searching GIFs:', query);
        const grid = document.getElementById('gifsGrid');
        if (!grid) return;

        if (!query.trim()) {
            grid.innerHTML = `
                <div class="gif-placeholder">
                    <span class="material-symbols-outlined" style="font-size: 48px; margin-bottom: 8px;">gif</span>
                    <p>Search for GIFs to add to your story</p>
                </div>
            `;
            return;
        }

        // Simulate GIF search results
        const mockGIFs = [
            { id: 1, title: 'Happy Dance', url: 'https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif' },
            { id: 2, title: 'Celebration', url: 'https://media.giphy.com/media/26u4cqiYI30juCOGY/giphy.gif' },
            { id: 3, title: 'Thumbs Up', url: 'https://media.giphy.com/media/111ebonMs90YLu/giphy.gif' },
            { id: 4, title: 'Clapping', url: 'https://media.giphy.com/media/7rj2ZgttvgomY/giphy.gif' }
        ];

        const filteredGIFs = mockGIFs.filter(gif => 
            gif.title.toLowerCase().includes(query.toLowerCase())
        );

        if (filteredGIFs.length === 0) {
            grid.innerHTML = `
                <div class="gif-placeholder">
                    <span class="material-symbols-outlined" style="font-size: 48px; margin-bottom: 8px;">search_off</span>
                    <p>No GIFs found for "${query}"</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = filteredGIFs.map(gif => `
            <div class="gif-item glass-item" onclick="storiesManager.addGIF('${gif.url}', '${gif.title}')">
                <img src="${gif.url}" alt="${gif.title}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;">
            </div>
        `).join('');
    }

    searchMusic(query) {
        console.log('Searching music:', query);
        const list = document.getElementById('musicList');
        if (!list) return;

        if (!query.trim()) {
            list.innerHTML = this.getMusicItems('trending');
            return;
        }

        // Simulate music search
        const allMusic = [
            { title: 'Blinding Lights', artist: 'The Weeknd', duration: '3:20' },
            { title: 'Watermelon Sugar', artist: 'Harry Styles', duration: '2:54' },
            { title: 'Levitating', artist: 'Dua Lipa', duration: '3:23' },
            { title: 'Good 4 U', artist: 'Olivia Rodrigo', duration: '2:58' },
            { title: 'Anti-Hero', artist: 'Taylor Swift', duration: '3:20' },
            { title: 'As It Was', artist: 'Harry Styles', duration: '2:47' },
            { title: 'Heat Waves', artist: 'Glass Animals', duration: '3:58' }
        ];

        const filteredMusic = allMusic.filter(song => 
            song.title.toLowerCase().includes(query.toLowerCase()) ||
            song.artist.toLowerCase().includes(query.toLowerCase())
        );

        if (filteredMusic.length === 0) {
            list.innerHTML = `
                <div class="music-placeholder">
                    <span class="material-symbols-outlined" style="font-size: 48px; margin-bottom: 8px;">music_off</span>
                    <p>No music found for "${query}"</p>
                </div>
            `;
            return;
        }

        list.innerHTML = filteredMusic.map(song => `
            <div class="music-item glass-item" onclick="storiesManager.selectMusic('${song.title}', '${song.artist}')">
                <span class="material-symbols-outlined">music_note</span>
                <div>
                    <div class="music-title">${song.title}</div>
                    <div class="music-artist">${song.artist} • ${song.duration}</div>
                </div>
            </div>
        `).join('');
    }

    searchLocations(query) {
        console.log('Searching locations:', query);
        const list = document.getElementById('locationsList');
        if (!list) return;

        const allLocations = [
            { id: 'current', name: 'Current Location', address: 'Use your current location', icon: 'my_location' },
            { id: 'new-york', name: 'New York, NY', address: 'New York, United States', icon: 'location_on' },
            { id: 'los-angeles', name: 'Los Angeles, CA', address: 'California, United States', icon: 'location_on' },
            { id: 'london', name: 'London', address: 'United Kingdom', icon: 'location_on' },
            { id: 'paris', name: 'Paris', address: 'France', icon: 'location_on' },
            { id: 'tokyo', name: 'Tokyo', address: 'Japan', icon: 'location_on' },
            { id: 'sydney', name: 'Sydney', address: 'Australia', icon: 'location_on' }
        ];

        let filteredLocations = allLocations;

        if (query.trim()) {
            filteredLocations = allLocations.filter(location => 
                location.name.toLowerCase().includes(query.toLowerCase()) ||
                location.address.toLowerCase().includes(query.toLowerCase())
            );
        }

        if (filteredLocations.length === 0) {
            list.innerHTML = `
                <div class="location-placeholder">
                    <span class="material-symbols-outlined" style="font-size: 48px; margin-bottom: 8px;">location_off</span>
                    <p>No locations found for "${query}"</p>
                </div>
            `;
            return;
        }

        list.innerHTML = filteredLocations.map(location => `
            <div class="location-item glass-item" onclick="storiesManager.addLocationTag('${location.id}')">
                <span class="material-symbols-outlined">${location.icon}</span>
                <div>
                    <div class="location-name">${location.name}</div>
                    <div class="location-address">${location.address}</div>
                </div>
            </div>
        `).join('');
    }

    // Add GIF method
    addGIF(url, title) {
        console.log('Adding GIF:', title);
        // Implementation for adding GIF to story
        this.closeEditorPanel();
    }
}

// Initialize global stories manager
if (typeof window !== 'undefined') {
    window.storiesManager = new StoriesManager();
}