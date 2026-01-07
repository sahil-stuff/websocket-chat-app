/**
 * Stories Manager - Redesigned UI Version
 * Matches reference screens with HD quality and all functionality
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
        // Add redesigned CSS
        if (!document.querySelector('#stories-redesigned-css')) {
            const link = document.createElement('link');
            link.id = 'stories-redesigned-css';
            link.rel = 'stylesheet';
            link.href = 'stories-redesigned.css';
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

    // Create story modal - Redesigned to match reference screens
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

    // Get story modal HTML - Redesigned to match reference screens
    getStoryModalHTML() {
        return '<div class="story-creator-redesigned">' +
            // Top Header (Screen 3 style)
            '<div class="story-header-redesigned">' +
                '<div class="header-left">' +
                    '<button class="close-btn-redesigned" onclick="storiesManager.closeModal()">' +
                        '×' +
                    '</button>' +
                    '<button class="privacy-selector-redesigned" onclick="storiesManager.togglePrivacyDropdown()">' +
                        '<span class="material-symbols-outlined">public</span>' +
                        '<span id="privacyText">Public</span>' +
                        '<span class="material-symbols-outlined">keyboard_arrow_down</span>' +
                        '<div class="privacy-dropdown" id="privacyDropdown">' +
                            '<div class="privacy-dropdown-title">Set as</div>' +
                            '<div class="privacy-option-item selected" onclick="storiesManager.selectPrivacy(\'public\', \'Public\')">' +
                                '<div class="privacy-option-icon"><span class="material-symbols-outlined">public</span></div>' +
                                '<div class="privacy-option-text">Public</div>' +
                            '</div>' +
                            '<div class="privacy-option-item" onclick="storiesManager.selectPrivacy(\'friends\', \'Friends Only\')">' +
                                '<div class="privacy-option-icon"><span class="material-symbols-outlined">group</span></div>' +
                                '<div class="privacy-option-text">Friends Only</div>' +
                            '</div>' +
                            '<div class="privacy-option-item" onclick="storiesManager.selectPrivacy(\'close_friends\', \'Close Friends\')">' +
                                '<div class="privacy-option-icon"><span class="material-symbols-outlined">favorite</span></div>' +
                                '<div class="privacy-option-text">Close Friends</div>' +
                            '</div>' +
                        '</div>' +
                    '</button>' +
                '</div>' +
                '<div class="draft-indicator" id="draftIndicator" style="display: none;">DRAFT SAVED</div>' +
                '<button class="text-tool-btn" onclick="storiesManager.addText()" title="Add Text">' +
                    'Tt' +
                '</button>' +
            '</div>' +
            
            // Main Content Area
            '<div class="story-content-redesigned">' +
                '<video id="cameraPreview" class="camera-preview-redesigned" autoplay muted playsinline style="display: none;"></video>' +
                '<div id="imageContainer" class="media-container" style="display: none;">' +
                    '<img id="imagePreview" class="media-preview-redesigned">' +
                    '<div class="media-overlay-elements">' +
                        '<div id="textElementsContainer" class="elements-container"></div>' +
                        '<div id="stickersContainer" class="elements-container"></div>' +
                    '</div>' +
                '</div>' +
                '<div id="videoContainer" class="media-container" style="display: none;">' +
                    '<video id="videoPreview" class="media-preview-redesigned" controls muted></video>' +
                    '<div class="media-overlay-elements">' +
                        '<div id="textElementsContainer2" class="elements-container"></div>' +
                        '<div id="stickersContainer2" class="elements-container"></div>' +
                    '</div>' +
                '</div>' +
                '<div id="textStoryContent" class="text-story-canvas" style="display: block;">' +
                    '<div id="textElementsContainer3" class="elements-container"></div>' +
                    '<div id="stickersContainer3" class="elements-container"></div>' +
                '</div>' +
            '</div>' +
            
            // Right Side Tools Panel (Screen 3 style)
            '<div class="tools-panel-redesigned">' +
                '<button class="tool-btn-redesigned" onclick="storiesManager.showStickers()" title="Stickers & Emojis">' +
                    '<span class="material-symbols-outlined">emoji_emotions</span>' +
                '</button>' +
                '<button class="tool-btn-redesigned" onclick="storiesManager.showEffects()" title="Effects">' +
                    '<span class="material-symbols-outlined">auto_fix_high</span>' +
                '</button>' +
                '<button class="tool-btn-redesigned" onclick="storiesManager.addMusic()" title="Music">' +
                    '<span class="material-symbols-outlined">music_note</span>' +
                '</button>' +
                '<button class="tool-btn-redesigned" onclick="storiesManager.showARFilters()" title="AR Filters">' +
                    '<span class="material-symbols-outlined">face</span>' +
                '</button>' +
                '<button class="tool-btn-redesigned" onclick="storiesManager.addLocation()" title="Location">' +
                    '<span class="material-symbols-outlined">location_on</span>' +
                '</button>' +
                '<button class="tool-btn-redesigned" onclick="storiesManager.showGIFs()" title="GIFs">' +
                    '<span class="material-symbols-outlined">gif</span>' +
                '</button>' +
                '<button class="tool-btn-redesigned" onclick="storiesManager.showMoreOptions()" title="More">' +
                    '<span class="material-symbols-outlined">more_horiz</span>' +
                '</button>' +
            '</div>' +
            
            // Bottom Controls (Screen 3 style)
            '<div class="bottom-controls-redesigned">' +
                // Filter Carousel
                '<div class="filters-carousel">' +
                    '<div class="filter-option active" data-filter="normal" onclick="storiesManager.applyFilter(\'normal\')">' +
                        '<div class="filter-preview-circle filter-normal"></div>' +
                        '<div class="filter-name">NORMAL</div>' +
                    '</div>' +
                    '<div class="filter-option" data-filter="vintage" onclick="storiesManager.applyFilter(\'vintage\')">' +
                        '<div class="filter-preview-circle filter-vintage"></div>' +
                        '<div class="filter-name">VINTAGE</div>' +
                    '</div>' +
                    '<div class="filter-option" data-filter="vivid" onclick="storiesManager.applyFilter(\'vivid\')">' +
                        '<div class="filter-preview-circle filter-vivid"></div>' +
                        '<div class="filter-name">VIVID</div>' +
                    '</div>' +
                    '<div class="filter-option" data-filter="mono" onclick="storiesManager.applyFilter(\'mono\')">' +
                        '<div class="filter-preview-circle filter-mono"></div>' +
                        '<div class="filter-name">MONO</div>' +
                    '</div>' +
                    '<div class="filter-option" data-filter="warm" onclick="storiesManager.applyFilter(\'warm\')">' +
                        '<div class="filter-preview-circle filter-warm"></div>' +
                        '<div class="filter-name">WARM</div>' +
                    '</div>' +
                '</div>' +
                
                // Capture Controls
                '<div class="capture-controls">' +
                    '<button class="gallery-btn" onclick="storiesManager.selectFile(\'image\')" title="Gallery">' +
                        '<div class="gallery-preview" style="background: linear-gradient(45deg, #667eea, #764ba2);"></div>' +
                    '</button>' +
                    '<button class="capture-button-redesigned" onclick="storiesManager.handleCaptureAction()" title="Capture">' +
                        '<div class="capture-ring-redesigned">' +
                            '<div class="capture-inner-redesigned"></div>' +
                        '</div>' +
                    '</button>' +
                    '<button class="flip-camera-btn" onclick="storiesManager.flipCamera()" title="Flip Camera">' +
                        '<span class="material-symbols-outlined">flip_camera_ios</span>' +
                    '</button>' +
                '</div>' +
                
                // Mode Selector
                '<div class="mode-selector">' +
                    '<button class="mode-btn" onclick="storiesManager.setMode(\'post\')">Post</button>' +
                    '<button class="mode-btn active" onclick="storiesManager.setMode(\'story\')">Story</button>' +
                    '<button class="mode-btn" onclick="storiesManager.setMode(\'live\')">Live</button>' +
                '</div>' +
                
                // Share Button
                '<div class="share-controls" style="margin-top: 15px; text-align: center;">' +
                    '<button class="share-story-btn" onclick="storiesManager.shareStory()" style="background: linear-gradient(135deg, #8A2BE2 0%, #7B68EE 100%); border: none; border-radius: 25px; color: white; padding: 12px 30px; font-size: 16px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; transition: all 0.3s ease;">' +
                        '<span class="material-symbols-outlined">share</span>' +
                        '<span>Share Story</span>' +
                    '</button>' +
                '</div>' +
            '</div>' +
            
            '<input type="file" id="imageInput" class="file-input" accept="image/*" onchange="storiesManager.handleFileSelect(event, \'image\')">' +
            '<input type="file" id="videoInput" class="file-input" accept="video/*" onchange="storiesManager.handleFileSelect(event, \'video\')">' +
        '</div>';
    }
    // Create modal wrapper - Redesigned
    createModal(content) {
        const modal = document.createElement('div');
        modal.className = 'stories-modal-redesigned';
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

    // Setup global click handler (Instagram-style)
    setupGlobalClickHandler() {
        document.addEventListener('click', (e) => {
            const storiesModal = document.querySelector('.stories-modal-redesigned');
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
            const storyHeader = document.querySelector('.story-header-redesigned');
            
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
            const storyContent = document.querySelector('.story-content-redesigned');
            if (storyContent && (e.target === storyContent || storyContent.contains(e.target))) {
                console.log('Clicked outside text - finishing editing and saving changes');
                this.finishTextEditing();
                return;
            }
        });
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

    // Add text element (Instagram-style - enhanced for better UX)
    addText() {
        // If there's already a text being edited, just open the panel for it
        if (this.currentEditingText) {
            console.log('Text already being edited, opening panel for current text');
            this.showTextEditingPanel();
            return;
        }
        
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
                // Regular click - edit text and open panel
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
                // Regular tap - edit text and open panel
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
            font: 'Helvetica Neue',
            effect: 'normal',
            color: '#ffffff',
            align: 'center',
            size: '32'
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
            
            // Show text editing panel automatically for new text
            this.showTextEditingPanel();
            
            console.log('New text element created with panel open');
        }, 50);
        
        console.log('Text element created with Instagram-style interaction');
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

    // Get active sticker container
    getActiveStickerContainer() {
        if (document.getElementById('imageContainer').style.display !== 'none') {
            return document.getElementById('stickersContainer');
        } else if (document.getElementById('videoContainer').style.display !== 'none') {
            return document.getElementById('stickersContainer2');
        } else {
            return document.getElementById('stickersContainer3');
        }
    }

    // Make sticker/GIF draggable
    makeDraggableSticker(element) {
        let isDragging = false;
        let startX, startY, startLeft, startTop;
        
        element.addEventListener('mousedown', (e) => {
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            startLeft = parseInt(window.getComputedStyle(element).left) || 0;
            startTop = parseInt(window.getComputedStyle(element).top) || 0;
            
            element.style.cursor = 'grabbing';
            element.style.zIndex = '25';
            
            e.preventDefault();
        });
        
        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            
            element.style.left = (startLeft + deltaX) + 'px';
            element.style.top = (startTop + deltaY) + 'px';
        });
        
        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                element.style.cursor = 'move';
                element.style.zIndex = '15';
            }
        });
        
        // Touch events for mobile
        element.addEventListener('touchstart', (e) => {
            const touch = e.touches[0];
            isDragging = true;
            startX = touch.clientX;
            startY = touch.clientY;
            startLeft = parseInt(window.getComputedStyle(element).left) || 0;
            startTop = parseInt(window.getComputedStyle(element).top) || 0;
            
            element.style.zIndex = '25';
            e.preventDefault();
        });
        
        element.addEventListener('touchmove', (e) => {
            if (!isDragging) return;
            
            const touch = e.touches[0];
            const deltaX = touch.clientX - startX;
            const deltaY = touch.clientY - startY;
            
            element.style.left = (startLeft + deltaX) + 'px';
            element.style.top = (startTop + deltaY) + 'px';
            
            e.preventDefault();
        });
        
        element.addEventListener('touchend', () => {
            if (isDragging) {
                isDragging = false;
                element.style.zIndex = '15';
            }
        });
        
        // Double-click to remove
        element.addEventListener('dblclick', () => {
            element.remove();
            this.stickerElements = this.stickerElements.filter(item => item.element !== element);
            console.log('Sticker removed');
        });
    }

    // Make general element draggable (for location tags, etc.)
    makeDraggableElement(element) {
        let isDragging = false;
        let startX, startY, startLeft, startTop;
        
        element.addEventListener('mousedown', (e) => {
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            startLeft = parseInt(window.getComputedStyle(element).left) || 0;
            startTop = parseInt(window.getComputedStyle(element).top) || 0;
            
            element.style.cursor = 'grabbing';
            e.preventDefault();
        });
        
        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            
            element.style.left = (startLeft + deltaX) + 'px';
            element.style.top = (startTop + deltaY) + 'px';
        });
        
        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                element.style.cursor = 'move';
            }
        });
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

    // Edit existing text (Instagram-style) - Enhanced with panel opening
    editExistingText(textElement) {
        console.log('Editing existing text element:', textElement.textContent);
        
        // Finish any current editing first
        if (this.currentEditingText && this.currentEditingText !== textElement) {
            this.finishTextEditing();
        }
        
        this.currentEditingText = textElement;
        textElement.contentEditable = true;
        
        // Automatically open text editing panel when clicking on text
        this.showTextEditingPanel();
        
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
            
            console.log('Text element focused and text editor panel opened');
        }, 50);
        
        console.log('Text element is now editable with panel open');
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

    // Finish text editing (Instagram-style - save changes and close panel)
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
    // Toggle privacy dropdown
    togglePrivacyDropdown() {
        const dropdown = document.getElementById('privacyDropdown');
        if (dropdown) {
            dropdown.classList.toggle('show');
        }
        
        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.privacy-selector-redesigned')) {
                dropdown?.classList.remove('show');
            }
        }, { once: true });
    }

    // Select privacy option
    selectPrivacy(value, text) {
        const privacyText = document.getElementById('privacyText');
        const dropdown = document.getElementById('privacyDropdown');
        
        if (privacyText) {
            privacyText.textContent = text;
        }
        
        // Update selected state
        document.querySelectorAll('.privacy-option-item').forEach(item => {
            item.classList.remove('selected');
        });
        event.target.closest('.privacy-option-item').classList.add('selected');
        
        // Close dropdown
        dropdown?.classList.remove('show');
        
        console.log('Privacy set to:', value);
    }

    // Apply filter
    applyFilter(filterName) {
        // Remove active class from all filter options
        document.querySelectorAll('.filter-option').forEach(option => option.classList.remove('active'));
        
        // Add active class to selected filter
        const selectedFilter = document.querySelector(`.filter-option[data-filter="${filterName}"]`);
        if (selectedFilter) {
            selectedFilter.classList.add('active');
        }
        
        // Apply filter to content
        const contentArea = document.querySelector('.story-content-redesigned');
        if (contentArea) {
            // Remove existing filter classes
            contentArea.classList.remove('filter-normal', 'filter-vintage', 'filter-vivid', 'filter-mono', 'filter-warm');
            
            // Add new filter class
            if (filterName !== 'normal') {
                contentArea.classList.add(`filter-${filterName}`);
            }
        }
        
        console.log('Filter applied:', filterName);
    }

    // Handle capture action based on current mode
    handleCaptureAction() {
        const activeMode = document.querySelector('.mode-btn.active');
        const mode = activeMode ? activeMode.textContent.toLowerCase() : 'story';
        
        if (mode === 'story') {
            this.openCamera();
        } else if (mode === 'post') {
            this.createPost();
        } else if (mode === 'live') {
            this.startLive();
        }
    }

    // Set capture mode
    setMode(mode) {
        // Remove active class from all mode buttons
        document.querySelectorAll('.mode-btn').forEach(btn => btn.classList.remove('active'));
        
        // Add active class to selected mode
        const selectedBtn = document.querySelector(`.mode-btn[onclick*="${mode}"]`);
        if (selectedBtn) {
            selectedBtn.classList.add('active');
        }
        
        console.log('Mode set to:', mode);
    }

    // Show slide panel - RESTORED WITH PROPER STYLING
    showSlidePanel(content) {
        console.log('🔧 showSlidePanel called with content length:', content ? content.length : 0);
        
        // Remove existing panel
        const existingPanel = document.querySelector('.slide-panel') || document.querySelector('.slide-panel-debug');
        if (existingPanel) {
            console.log('🔧 Removing existing panel');
            existingPanel.remove();
        }
        
        // Create new panel with PROPER styling
        const panel = document.createElement('div');
        panel.className = 'slide-panel';
        panel.innerHTML = content;
        
        // Proper glassmorphism styling
        panel.style.cssText = `
            position: fixed !important;
            bottom: 0 !important;
            left: 0 !important;
            right: 0 !important;
            background: rgba(0,0,0,0.95) !important;
            backdrop-filter: blur(20px) !important;
            border-radius: 20px 20px 0 0 !important;
            z-index: 999999 !important;
            max-height: 70vh !important;
            overflow-y: auto !important;
            transform: translateY(0) !important;
            transition: transform 0.3s ease !important;
            border: 1px solid rgba(255,255,255,0.1) !important;
        `;
        
        document.body.appendChild(panel);
        console.log('🔧 Panel created with proper styling');
    }

    // Close slide panel
    closeSlidePanel() {
        const panel = document.querySelector('.slide-panel');
        if (panel) {
            console.log('🔧 Closing panel');
            panel.style.transform = 'translateY(100%)';
            setTimeout(() => {
                panel.remove();
            }, 300);
        }
    }

    // Placeholder methods for tools (to be implemented)
    showStickers() {
        console.log('Showing stickers panel...');
        const panelHTML = `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">Stickers & Emojis</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
                <div class="sticker-categories">
                    <button class="category-btn active">Faces</button>
                    <button class="category-btn">Hearts</button>
                    <button class="category-btn">Animals</button>
                    <button class="category-btn">Food</button>
                </div>
                <div class="stickers-grid">
                    <div class="sticker-item" onclick="storiesManager.addSticker('😀')">😀</div>
                    <div class="sticker-item" onclick="storiesManager.addSticker('😂')">😂</div>
                    <div class="sticker-item" onclick="storiesManager.addSticker('🥰')">🥰</div>
                    <div class="sticker-item" onclick="storiesManager.addSticker('😍')">😍</div>
                    <div class="sticker-item" onclick="storiesManager.addSticker('🤩')">🤩</div>
                    <div class="sticker-item" onclick="storiesManager.addSticker('😎')">😎</div>
                    <div class="sticker-item" onclick="storiesManager.addSticker('🔥')">🔥</div>
                    <div class="sticker-item" onclick="storiesManager.addSticker('💯')">💯</div>
                    <div class="sticker-item" onclick="storiesManager.addSticker('❤️')">❤️</div>
                    <div class="sticker-item" onclick="storiesManager.addSticker('💕')">💕</div>
                    <div class="sticker-item" onclick="storiesManager.addSticker('✨')">✨</div>
                    <div class="sticker-item" onclick="storiesManager.addSticker('🎉')">🎉</div>
                </div>
            </div>
        `;
        this.showSlidePanel(panelHTML);
    }

    showEffects() {
        console.log('Showing effects panel...');
        const panelHTML = `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">Effects</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
                <div class="effects-grid">
                    <div class="effect-item" onclick="storiesManager.applyEffect('none')">
                        <div class="effect-preview">✨</div>
                        <span>None</span>
                    </div>
                    <div class="effect-item" onclick="storiesManager.applyEffect('sparkle')">
                        <div class="effect-preview">✨</div>
                        <span>Sparkle</span>
                    </div>
                    <div class="effect-item" onclick="storiesManager.applyEffect('rainbow')">
                        <div class="effect-preview">🌈</div>
                        <span>Rainbow</span>
                    </div>
                    <div class="effect-item" onclick="storiesManager.applyEffect('glow')">
                        <div class="effect-preview">💫</div>
                        <span>Glow</span>
                    </div>
                </div>
            </div>
        `;
        this.showSlidePanel(panelHTML);
    }

    addMusic() {
        console.log('Adding music...');
        const panelHTML = `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">Music</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
                <div class="search-input-container">
                    <input type="text" class="search-input-fixed" placeholder="Search music..." onkeyup="storiesManager.searchMusic(this.value)">
                </div>
                <div class="music-categories">
                    <button class="category-btn active">Trending</button>
                    <button class="category-btn">Pop</button>
                    <button class="category-btn">Hip Hop</button>
                    <button class="category-btn">Electronic</button>
                </div>
                <div class="glass-list">
                    <div class="music-item" onclick="storiesManager.selectMusic('Trending Song 1')">
                        <span class="material-symbols-outlined">music_note</span>
                        <div>
                            <div class="music-title">Trending Song 1</div>
                            <div class="music-artist">Popular Artist</div>
                        </div>
                    </div>
                    <div class="music-item" onclick="storiesManager.selectMusic('Viral Hit')">
                        <span class="material-symbols-outlined">music_note</span>
                        <div>
                            <div class="music-title">Viral Hit</div>
                            <div class="music-artist">Famous Singer</div>
                        </div>
                    </div>
                    <div class="music-item" onclick="storiesManager.selectMusic('Chill Vibes')">
                        <span class="material-symbols-outlined">music_note</span>
                        <div>
                            <div class="music-title">Chill Vibes</div>
                            <div class="music-artist">Relaxing Beats</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        this.showSlidePanel(panelHTML);
    }

    showARFilters() {
        console.log('Showing AR filters...');
        const panelHTML = `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">AR Filters</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
                <div class="filters-grid">
                    <div class="filter-item" onclick="storiesManager.applyARFilter('none')">
                        <div class="filter-preview">
                            <span style="font-size: 32px;">👤</span>
                        </div>
                        <span>None</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyARFilter('dog')">
                        <div class="filter-preview">
                            <span style="font-size: 32px;">🐶</span>
                        </div>
                        <span>Dog Ears</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyARFilter('cat')">
                        <div class="filter-preview">
                            <span style="font-size: 32px;">🐱</span>
                        </div>
                        <span>Cat Face</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyARFilter('crown')">
                        <div class="filter-preview">
                            <span style="font-size: 32px;">👑</span>
                        </div>
                        <span>Crown</span>
                    </div>
                </div>
            </div>
        `;
        this.showSlidePanel(panelHTML);
    }

    addLocation() {
        console.log('Adding location...');
        const panelHTML = `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">Location</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
                <div class="search-input-container">
                    <input type="text" class="search-input-fixed" placeholder="Search locations..." onkeyup="storiesManager.searchLocations(this.value)">
                </div>
                <div class="glass-list">
                    <div class="location-item" onclick="storiesManager.selectLocation('Current Location')">
                        <span class="material-symbols-outlined">my_location</span>
                        <div>
                            <div class="location-name">Current Location</div>
                            <div class="location-address">Use GPS location</div>
                        </div>
                    </div>
                    <div class="location-item" onclick="storiesManager.selectLocation('New York, NY')">
                        <span class="material-symbols-outlined">location_on</span>
                        <div>
                            <div class="location-name">New York, NY</div>
                            <div class="location-address">New York, United States</div>
                        </div>
                    </div>
                    <div class="location-item" onclick="storiesManager.selectLocation('Los Angeles, CA')">
                        <span class="material-symbols-outlined">location_on</span>
                        <div>
                            <div class="location-name">Los Angeles, CA</div>
                            <div class="location-address">California, United States</div>
                        </div>
                    </div>
                    <div class="location-item" onclick="storiesManager.selectLocation('London, UK')">
                        <span class="material-symbols-outlined">location_on</span>
                        <div>
                            <div class="location-name">London, UK</div>
                            <div class="location-address">England, United Kingdom</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        this.showSlidePanel(panelHTML);
    }

    showGIFs() {
        console.log('🔧 showGIFs called - GIF button clicked!');
        const panelHTML = `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">GIFs</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
                <div class="search-input-container" style="margin-bottom: 20px;">
                    <input type="text" placeholder="Search GIFs..." style="width: 100%; background: rgba(255,255,255,0.2); border: none; border-radius: 8px; color: white; padding: 12px; font-size: 16px;" onkeyup="storiesManager.searchGIFs(this.value)">
                </div>
                <div class="gifs-grid" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px;">
                    <div class="gif-item" onclick="storiesManager.addGIF('happy')" style="background: linear-gradient(45deg, #ff6b6b, #4ecdc4); height: 100px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; cursor: pointer;">😊 Happy</div>
                    <div class="gif-item" onclick="storiesManager.addGIF('party')" style="background: linear-gradient(45deg, #a8e6cf, #dcedc1); height: 100px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #333; font-weight: bold; cursor: pointer;">🎉 Party</div>
                    <div class="gif-item" onclick="storiesManager.addGIF('love')" style="background: linear-gradient(45deg, #ffd93d, #6bcf7f); height: 100px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; cursor: pointer;">❤️ Love</div>
                    <div class="gif-item" onclick="storiesManager.addGIF('cool')" style="background: linear-gradient(45deg, #667eea, #764ba2); height: 100px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; cursor: pointer;">😎 Cool</div>
                </div>
            </div>
        `;
        this.showSlidePanel(panelHTML);
    }

    showMoreOptions() {
        console.log('🔧 showMoreOptions called - More button clicked!');
        const panelHTML = `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">More Options</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
                <div class="options-grid" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px;">
                    <div class="option-item" onclick="storiesManager.saveDraft()" style="background: rgba(255,255,255,0.1); border-radius: 12px; padding: 20px; text-align: center; cursor: pointer; transition: all 0.3s ease; border: 1px solid rgba(255,255,255,0.2);">
                        <span class="material-symbols-outlined" style="font-size: 32px; margin-bottom: 8px; display: block;">save</span>
                        <span style="color: white; font-weight: 600;">Save Draft</span>
                    </div>
                    <div class="option-item" onclick="storiesManager.showTimer()" style="background: rgba(255,255,255,0.1); border-radius: 12px; padding: 20px; text-align: center; cursor: pointer; transition: all 0.3s ease; border: 1px solid rgba(255,255,255,0.2);">
                        <span class="material-symbols-outlined" style="font-size: 32px; margin-bottom: 8px; display: block;">timer</span>
                        <span style="color: white; font-weight: 600;">Timer</span>
                    </div>
                    <div class="option-item" onclick="storiesManager.addPoll()" style="background: rgba(255,255,255,0.1); border-radius: 12px; padding: 20px; text-align: center; cursor: pointer; transition: all 0.3s ease; border: 1px solid rgba(255,255,255,0.2);">
                        <span class="material-symbols-outlined" style="font-size: 32px; margin-bottom: 8px; display: block;">poll</span>
                        <span style="color: white; font-weight: 600;">Poll</span>
                    </div>
                    <div class="option-item" onclick="storiesManager.addQuestion()" style="background: rgba(255,255,255,0.1); border-radius: 12px; padding: 20px; text-align: center; cursor: pointer; transition: all 0.3s ease; border: 1px solid rgba(255,255,255,0.2);">
                        <span class="material-symbols-outlined" style="font-size: 32px; margin-bottom: 8px; display: block;">help</span>
                        <span style="color: white; font-weight: 600;">Question</span>
                    </div>
                </div>
            </div>
        `;
        this.showSlidePanel(panelHTML);
    }

    // Search functionality
    searchMusic(query) {
        console.log('Searching music for:', query);
        // Placeholder for music search functionality
        if (query.trim()) {
            console.log('Music search functionality would be implemented here');
        }
    }

    searchLocations(query) {
        console.log('Searching locations for:', query);
        // Placeholder for location search functionality
        if (query.trim()) {
            console.log('Location search functionality would be implemented here');
        }
    }

    // Additional More Options functionality
    showTimer() {
        console.log('Adding timer...');
        const timerElement = document.createElement('div');
        timerElement.className = 'story-timer';
        timerElement.innerHTML = `
            <span class="material-symbols-outlined">timer</span>
            <span>10s</span>
        `;
        timerElement.style.cssText = `
            position: absolute;
            top: 120px;
            right: 20px;
            background: rgba(0,0,0,0.7);
            color: white;
            padding: 8px 12px;
            border-radius: 20px;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 6px;
            z-index: 20;
        `;
        
        const storyContent = document.querySelector('.story-content-redesigned');
        if (storyContent) {
            // Remove existing timer
            const existingTimer = document.querySelector('.story-timer');
            if (existingTimer) existingTimer.remove();
            
            storyContent.appendChild(timerElement);
        }
        
        this.closeSlidePanel();
        console.log('Timer added to story');
    }

    addPoll() {
        console.log('Adding poll...');
        const pollElement = document.createElement('div');
        pollElement.className = 'story-poll';
        pollElement.innerHTML = `
            <div style="background: rgba(0,0,0,0.8); border-radius: 15px; padding: 15px; color: white; max-width: 250px;">
                <div style="font-weight: 600; margin-bottom: 10px;">What's your favorite?</div>
                <div style="display: flex; flex-direction: column; gap: 8px;">
                    <div style="background: rgba(255,255,255,0.2); padding: 8px 12px; border-radius: 20px; cursor: pointer;">Option A</div>
                    <div style="background: rgba(255,255,255,0.2); padding: 8px 12px; border-radius: 20px; cursor: pointer;">Option B</div>
                </div>
            </div>
        `;
        pollElement.style.cssText = `
            position: absolute;
            bottom: 200px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 20;
            cursor: move;
        `;
        
        this.makeDraggableElement(pollElement);
        
        const storyContent = document.querySelector('.story-content-redesigned');
        if (storyContent) {
            storyContent.appendChild(pollElement);
        }
        
        this.closeSlidePanel();
        console.log('Poll added to story');
    }

    addQuestion() {
        console.log('Adding question sticker...');
        const questionElement = document.createElement('div');
        questionElement.className = 'story-question';
        questionElement.innerHTML = `
            <div style="background: linear-gradient(135deg, #8A2BE2 0%, #7B68EE 100%); border-radius: 15px; padding: 15px; color: white; max-width: 250px; text-align: center;">
                <div style="font-weight: 600; margin-bottom: 8px;">Ask me a question</div>
                <div style="font-size: 12px; opacity: 0.8;">Tap to ask anonymously</div>
            </div>
        `;
        questionElement.style.cssText = `
            position: absolute;
            bottom: 250px;
            right: 20px;
            z-index: 20;
            cursor: move;
        `;
        
        this.makeDraggableElement(questionElement);
        
        const storyContent = document.querySelector('.story-content-redesigned');
        if (storyContent) {
            storyContent.appendChild(questionElement);
        }
        
        this.closeSlidePanel();
        console.log('Question sticker added to story');
    }

    // FIXED: Add sticker with enhanced visibility and feedback
    addSticker(sticker) {
        console.log('🎯 Adding sticker:', sticker);
        
        // Create sticker element with enhanced styling
        const stickerElement = document.createElement('div');
        stickerElement.className = 'draggable-sticker story-element';
        stickerElement.textContent = sticker;
        
        // Enhanced styling for better visibility
        stickerElement.style.cssText = `
            position: absolute;
            font-size: 64px;
            cursor: move;
            user-select: none;
            z-index: 25;
            left: 50%;
            top: 40%;
            transform: translate(-50%, -50%);
            padding: 12px;
            transition: all 0.3s ease;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
            filter: drop-shadow(0 4px 8px rgba(0,0,0,0.3));
            animation: stickerAppear 0.5s ease-out;
        `;
        
        // Add CSS animation for appearance
        if (!document.querySelector('#sticker-animations')) {
            const style = document.createElement('style');
            style.id = 'sticker-animations';
            style.textContent = `
                @keyframes stickerAppear {
                    0% { transform: translate(-50%, -50%) scale(0) rotate(180deg); opacity: 0; }
                    50% { transform: translate(-50%, -50%) scale(1.2) rotate(0deg); opacity: 1; }
                    100% { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; }
                }
                .draggable-sticker:hover {
                    transform: translate(-50%, -50%) scale(1.1) !important;
                    filter: drop-shadow(0 6px 12px rgba(0,0,0,0.4)) !important;
                }
            `;
            document.head.appendChild(style);
        }
        
        // Make it draggable
        this.makeDraggableSticker(stickerElement);
        
        // Add to active container
        const container = this.getActiveStickerContainer();
        if (container) {
            container.appendChild(stickerElement);
            console.log('✅ Sticker added to container:', container.id);
        } else {
            console.error('❌ No active sticker container found');
            return;
        }
        
        // Store in stickers array
        this.stickerElements.push({
            element: stickerElement,
            sticker: sticker,
            x: 50,
            y: 40
        });
        
        // Show success feedback
        this.showElementAddedFeedback('Sticker', sticker);
        
        this.closeSlidePanel();
        console.log('✅ Sticker successfully added to story:', sticker);
    }

    // FIXED: Apply effect with enhanced visual feedback
    applyEffect(effect) {
        console.log('🎯 Applying effect:', effect);
        
        // Apply visual effect to the story content
        const contentArea = document.querySelector('.story-content-redesigned');
        if (contentArea) {
            // Remove existing effect classes
            contentArea.classList.remove('effect-sparkle', 'effect-rainbow', 'effect-glow', 'effect-fire', 'effect-snow', 'effect-hearts');
            
            // Add new effect class
            if (effect !== 'none') {
                contentArea.classList.add(`effect-${effect}`);
                console.log('✅ Effect class added:', `effect-${effect}`);
            }
            
            // Show visual confirmation
            this.showEffectPreview(effect);
        } else {
            console.error('❌ Story content area not found');
        }
        
        // Show success feedback
        this.showElementAddedFeedback('Effect', effect);
        
        this.closeSlidePanel();
        console.log('✅ Effect applied successfully:', effect);
    }

    // FIXED: Select music with enhanced indicator visibility
    selectMusic(music) {
        console.log('🎯 Selected music:', music);
        
        // Store selected music
        this.selectedMusic = music;
        
        // Create enhanced music indicator
        const musicIndicator = document.createElement('div');
        musicIndicator.className = 'music-indicator story-element';
        musicIndicator.innerHTML = `
            <span class="material-symbols-outlined">music_note</span>
            <span>${music}</span>
        `;
        musicIndicator.style.cssText = `
            position: absolute;
            top: 100px;
            left: 20px;
            background: rgba(138, 43, 226, 0.9);
            backdrop-filter: blur(10px);
            color: white;
            padding: 12px 16px;
            border-radius: 25px;
            font-size: 14px;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 8px;
            z-index: 30;
            border: 2px solid rgba(255,255,255,0.3);
            box-shadow: 0 4px 15px rgba(138, 43, 226, 0.4);
            animation: musicIndicatorAppear 0.5s ease-out;
            cursor: move;
        `;
        
        // Add CSS animation for music indicator
        if (!document.querySelector('#music-animations')) {
            const style = document.createElement('style');
            style.id = 'music-animations';
            style.textContent = `
                @keyframes musicIndicatorAppear {
                    0% { transform: translateX(-100px); opacity: 0; }
                    100% { transform: translateX(0); opacity: 1; }
                }
                .music-indicator:hover {
                    transform: scale(1.05);
                    box-shadow: 0 6px 20px rgba(138, 43, 226, 0.6);
                }
            `;
            document.head.appendChild(style);
        }
        
        // Make it draggable
        this.makeDraggableElement(musicIndicator);
        
        // Remove existing music indicator
        const existingIndicator = document.querySelector('.music-indicator');
        if (existingIndicator) {
            existingIndicator.remove();
        }
        
        // Add to story content
        const storyContent = document.querySelector('.story-content-redesigned');
        if (storyContent) {
            storyContent.appendChild(musicIndicator);
            console.log('✅ Music indicator added to story content');
        } else {
            console.error('❌ Story content area not found');
        }
        
        // Show success feedback
        this.showElementAddedFeedback('Music', music);
        
        this.closeSlidePanel();
        console.log('✅ Music selected and indicator added:', music);
    }

    // FIXED: Apply AR filter with enhanced visual feedback
    applyARFilter(filter) {
        console.log('🎯 Applying AR filter:', filter);
        
        // Apply AR filter effect to camera preview and story content
        const cameraPreview = document.getElementById('cameraPreview');
        const storyContent = document.querySelector('.story-content-redesigned');
        
        if (cameraPreview) {
            // Remove existing filter classes
            cameraPreview.classList.remove('ar-filter-dog', 'ar-filter-cat', 'ar-filter-crown');
            
            // Add new filter class
            if (filter !== 'none') {
                cameraPreview.classList.add(`ar-filter-${filter}`);
                console.log('✅ AR filter applied to camera:', `ar-filter-${filter}`);
            }
        }
        
        // Also apply to story content for text stories
        if (storyContent) {
            storyContent.classList.remove('ar-filter-dog', 'ar-filter-cat', 'ar-filter-crown');
            if (filter !== 'none') {
                storyContent.classList.add(`ar-filter-${filter}`);
            }
        }
        
        // Show AR filter indicator
        if (filter !== 'none') {
            this.showARFilterIndicator(filter);
        } else {
            // Remove existing AR filter indicator
            const existingIndicator = document.querySelector('.ar-filter-indicator');
            if (existingIndicator) {
                existingIndicator.remove();
            }
        }
        
        // Show success feedback
        this.showElementAddedFeedback('AR Filter', filter);
        
        this.closeSlidePanel();
        console.log('✅ AR filter applied successfully:', filter);
    }

    // FIXED: Select location with enhanced tag visibility
    selectLocation(location) {
        console.log('🎯 Selected location:', location);
        
        // Store selected location
        this.currentLocation = location;
        
        // Create enhanced location tag
        const locationTag = document.createElement('div');
        locationTag.className = 'location-tag story-element';
        locationTag.innerHTML = `
            <span class="material-symbols-outlined">location_on</span>
            <span>${location}</span>
        `;
        locationTag.style.cssText = `
            position: absolute;
            bottom: 140px;
            left: 20px;
            background: rgba(76, 175, 80, 0.9);
            backdrop-filter: blur(10px);
            color: white;
            padding: 12px 16px;
            border-radius: 25px;
            font-size: 14px;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 8px;
            z-index: 30;
            cursor: move;
            border: 2px solid rgba(255,255,255,0.3);
            box-shadow: 0 4px 15px rgba(76, 175, 80, 0.4);
            animation: locationTagAppear 0.5s ease-out;
        `;
        
        // Add CSS animation for location tag
        if (!document.querySelector('#location-animations')) {
            const style = document.createElement('style');
            style.id = 'location-animations';
            style.textContent = `
                @keyframes locationTagAppear {
                    0% { transform: translateY(50px); opacity: 0; }
                    100% { transform: translateY(0); opacity: 1; }
                }
                .location-tag:hover {
                    transform: scale(1.05);
                    box-shadow: 0 6px 20px rgba(76, 175, 80, 0.6);
                }
            `;
            document.head.appendChild(style);
        }
        
        // Make location tag draggable
        this.makeDraggableElement(locationTag);
        
        // Remove existing location tag
        const existingTag = document.querySelector('.location-tag');
        if (existingTag) {
            existingTag.remove();
        }
        
        // Add to story content
        const storyContent = document.querySelector('.story-content-redesigned');
        if (storyContent) {
            storyContent.appendChild(locationTag);
            console.log('✅ Location tag added to story content');
        } else {
            console.error('❌ Story content area not found');
        }
        
        // Show success feedback
        this.showElementAddedFeedback('Location', location);
        
        this.closeSlidePanel();
        console.log('✅ Location tag added successfully:', location);
    }

    // FIXED: Add GIF with enhanced visibility and feedback
    addGIF(gif) {
        console.log('🎯 Adding GIF:', gif);
        
        // Create enhanced GIF element
        const gifElement = document.createElement('div');
        gifElement.className = 'draggable-gif story-element';
        gifElement.innerHTML = `
            <div style="
                width: 140px;
                height: 140px;
                background: linear-gradient(45deg, #ff6b6b, #4ecdc4);
                border-radius: 15px;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-weight: bold;
                font-size: 16px;
                text-align: center;
                box-shadow: 0 4px 15px rgba(0,0,0,0.3);
                border: 3px solid rgba(255,255,255,0.3);
            ">
                ${gif.toUpperCase()}<br>GIF
            </div>
        `;
        
        // Enhanced styling for better visibility
        gifElement.style.cssText = `
            position: absolute;
            cursor: move;
            user-select: none;
            z-index: 25;
            left: 60%;
            top: 30%;
            transform: translate(-50%, -50%);
            transition: all 0.3s ease;
            animation: gifAppear 0.5s ease-out;
        `;
        
        // Add CSS animation for GIF appearance
        if (!document.querySelector('#gif-animations')) {
            const style = document.createElement('style');
            style.id = 'gif-animations';
            style.textContent = `
                @keyframes gifAppear {
                    0% { transform: translate(-50%, -50%) scale(0) rotate(-180deg); opacity: 0; }
                    50% { transform: translate(-50%, -50%) scale(1.1) rotate(0deg); opacity: 1; }
                    100% { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; }
                }
                .draggable-gif:hover {
                    transform: translate(-50%, -50%) scale(1.05) !important;
                    filter: drop-shadow(0 6px 12px rgba(0,0,0,0.4));
                }
            `;
            document.head.appendChild(style);
        }
        
        // Make it draggable
        this.makeDraggableSticker(gifElement);
        
        // Add to active container
        const container = this.getActiveStickerContainer();
        if (container) {
            container.appendChild(gifElement);
            console.log('✅ GIF added to container:', container.id);
        } else {
            console.error('❌ No active sticker container found');
            return;
        }
        
        // Store in stickers array
        this.stickerElements.push({
            element: gifElement,
            type: 'gif',
            gif: gif,
            x: 60,
            y: 30
        });
        
        // Show success feedback
        this.showElementAddedFeedback('GIF', gif);
        
        this.closeSlidePanel();
        console.log('✅ GIF successfully added to story:', gif);
    }

    // Helper method to show element added feedback
    showElementAddedFeedback(type, value) {
        const feedback = document.createElement('div');
        feedback.className = 'element-feedback';
        feedback.innerHTML = `
            <span class="material-symbols-outlined">check_circle</span>
            <span>${type} "${value}" added!</span>
        `;
        feedback.style.cssText = `
            position: fixed;
            top: 120px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(76, 175, 80, 0.95);
            backdrop-filter: blur(10px);
            color: white;
            padding: 12px 20px;
            border-radius: 25px;
            font-size: 14px;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 8px;
            z-index: 999999;
            box-shadow: 0 4px 15px rgba(76, 175, 80, 0.4);
            animation: feedbackAppear 0.3s ease-out;
        `;
        
        // Add CSS animation for feedback
        if (!document.querySelector('#feedback-animations')) {
            const style = document.createElement('style');
            style.id = 'feedback-animations';
            style.textContent = `
                @keyframes feedbackAppear {
                    0% { transform: translateX(-50%) translateY(-20px); opacity: 0; }
                    100% { transform: translateX(-50%) translateY(0); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }
        
        document.body.appendChild(feedback);
        
        // Remove after 3 seconds
        setTimeout(() => {
            if (feedback.parentNode) {
                feedback.style.opacity = '0';
                feedback.style.transform = 'translateX(-50%) translateY(-20px)';
                setTimeout(() => feedback.remove(), 300);
            }
        }, 3000);
    }

    // Helper method to show effect preview
    showEffectPreview(effect) {
        const preview = document.createElement('div');
        preview.className = 'effect-preview';
        
        let effectIcon = '✨';
        switch(effect) {
            case 'sparkle': effectIcon = '✨'; break;
            case 'rainbow': effectIcon = '🌈'; break;
            case 'glow': effectIcon = '💫'; break;
            case 'fire': effectIcon = '🔥'; break;
            case 'snow': effectIcon = '❄️'; break;
            case 'hearts': effectIcon = '💕'; break;
            default: effectIcon = '✨';
        }
        
        preview.innerHTML = `
            <span style="font-size: 48px;">${effectIcon}</span>
            <span>Effect Applied!</span>
        `;
        preview.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0,0,0,0.8);
            backdrop-filter: blur(10px);
            color: white;
            padding: 20px;
            border-radius: 20px;
            font-size: 16px;
            font-weight: 600;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 10px;
            z-index: 999999;
            animation: effectPreviewShow 2s ease-out;
        `;
        
        // Add CSS animation for effect preview
        if (!document.querySelector('#effect-preview-animations')) {
            const style = document.createElement('style');
            style.id = 'effect-preview-animations';
            style.textContent = `
                @keyframes effectPreviewShow {
                    0% { transform: translate(-50%, -50%) scale(0); opacity: 0; }
                    20% { transform: translate(-50%, -50%) scale(1.2); opacity: 1; }
                    80% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
                    100% { transform: translate(-50%, -50%) scale(0.8); opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }
        
        document.body.appendChild(preview);
        
        // Remove after animation
        setTimeout(() => {
            if (preview.parentNode) {
                preview.remove();
            }
        }, 2000);
    }

    // Helper method to show AR filter indicator
    showARFilterIndicator(filter) {
        // Remove existing AR filter indicator
        const existingIndicator = document.querySelector('.ar-filter-indicator');
        if (existingIndicator) {
            existingIndicator.remove();
        }
        
        let filterEmoji = '👤';
        switch(filter) {
            case 'dog': filterEmoji = '🐶'; break;
            case 'cat': filterEmoji = '🐱'; break;
            case 'crown': filterEmoji = '👑'; break;
        }
        
        const indicator = document.createElement('div');
        indicator.className = 'ar-filter-indicator story-element';
        indicator.innerHTML = `
            <span style="font-size: 20px;">${filterEmoji}</span>
            <span>AR Filter</span>
        `;
        indicator.style.cssText = `
            position: absolute;
            top: 100px;
            right: 20px;
            background: rgba(255, 87, 34, 0.9);
            backdrop-filter: blur(10px);
            color: white;
            padding: 12px 16px;
            border-radius: 25px;
            font-size: 14px;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 8px;
            z-index: 30;
            border: 2px solid rgba(255,255,255,0.3);
            box-shadow: 0 4px 15px rgba(255, 87, 34, 0.4);
            animation: arFilterAppear 0.5s ease-out;
        `;
        
        // Add CSS animation for AR filter indicator
        if (!document.querySelector('#ar-filter-animations')) {
            const style = document.createElement('style');
            style.id = 'ar-filter-animations';
            style.textContent = `
                @keyframes arFilterAppear {
                    0% { transform: translateX(100px); opacity: 0; }
                    100% { transform: translateX(0); opacity: 1; }
                }
                .ar-filter-indicator:hover {
                    transform: scale(1.05);
                    box-shadow: 0 6px 20px rgba(255, 87, 34, 0.6);
                }
            `;
            document.head.appendChild(style);
        }
        
        // Add to story content
        const storyContent = document.querySelector('.story-content-redesigned');
        if (storyContent) {
            storyContent.appendChild(indicator);
        }
    }

    saveDraft() {
        console.log('Saving draft...');
        this.closeSlidePanel();
    }

    showSettings() {
        console.log('Showing settings...');
        this.closeSlidePanel();
    }

    // Basic camera and file methods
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
            
            console.log('Camera opened successfully');
            
        } catch (error) {
            console.error('Camera access denied:', error);
            alert('Camera access is required to take photos. Please allow camera access and try again.');
        }
    }

    async flipCamera() {
        if (!this.mediaStream) {
            this.openCamera();
            return;
        }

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
            
            console.log('Camera flipped to:', this.facingMode);
        } catch (error) {
            console.error('Failed to flip camera:', error);
            this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
            this.openCamera();
        }
    }

    selectFile(type) {
        const input = document.getElementById(type === 'image' ? 'imageInput' : 'videoInput');
        if (input) {
            input.click();
        }
    }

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
            if (container && img) {
                img.src = this.currentMedia.url;
                container.style.display = 'block';
                document.getElementById('videoContainer').style.display = 'none';
                document.getElementById('textStoryContent').style.display = 'none';
            }
        } else {
            const container = document.getElementById('videoContainer');
            const video = document.getElementById('videoPreview');
            if (container && video) {
                video.src = this.currentMedia.url;
                container.style.display = 'block';
                document.getElementById('imageContainer').style.display = 'none';
                document.getElementById('textStoryContent').style.display = 'none';
            }
        }

        // Hide camera preview
        const cameraPreview = document.getElementById('cameraPreview');
        if (cameraPreview) {
            cameraPreview.style.display = 'none';
        }
        
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(track => track.stop());
            this.mediaStream = null;
        }

        console.log(`${type} file selected:`, file.name);
    }

    async shareStory() {
        console.log('Sharing story...');
        
        try {
            // Check authentication first
            if (!isAuthenticated()) {
                alert('Please log in to share stories');
                return;
            }
            
            const currentUser = localStorage.getItem('chatHandle');
            console.log('Current user:', currentUser);
            
            // Prepare story data
            const formData = new FormData();
            
            // Add text content if any text elements exist
            let textContent = '';
            if (this.textElements && this.textElements.length > 0) {
                textContent = this.textElements.map(item => {
                    const text = item.text || item.element.textContent || '';
                    return text.trim();
                }).filter(text => text.length > 0).join(' ');
            }
            
            // Determine story type and content
            if (this.currentMedia) {
                // Story with media (image/video)
                formData.append('media', this.currentMedia.file);
                formData.append('type', this.currentMedia.type);
                formData.append('content', textContent);
                console.log('Sharing media story:', this.currentMedia.type, 'with text:', textContent);
            } else if (textContent.trim()) {
                // Text-only story
                formData.append('type', 'text');
                formData.append('content', textContent);
                console.log('Sharing text story:', textContent);
            } else {
                alert('Please add some content to your story (text, image, or video)');
                return;
            }
            
            // Show loading state
            const shareBtn = document.querySelector('.share-story-btn');
            if (shareBtn) {
                shareBtn.innerHTML = '<span class="material-symbols-outlined">hourglass_empty</span><span>Sharing...</span>';
                shareBtn.disabled = true;
            }
            
            console.log('Sending story to backend...');
            
            // Send to backend using auth helper
            const response = await postFormDataWithAuth('/api/stories/create', formData);
            
            console.log('Backend response status:', response.status);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Backend error response:', errorText);
                throw new Error(`HTTP ${response.status}: ${errorText}`);
            }
            
            const result = await response.json();
            console.log('Backend response:', result);
            
            if (result.success) {
                console.log('Story created successfully:', result.story);
                
                // Show success message
                alert('Story shared successfully!');
                
                // Close the stories modal
                this.closeModal();
                
                // If we're on the profile page, refresh stories
                if (window.location.pathname.includes('profile-social.html')) {
                    console.log('Refreshing stories on profile page...');
                    if (typeof window.loadStories === 'function') {
                        setTimeout(() => {
                            window.loadStories();
                        }, 1000); // Small delay to ensure backend processing
                    }
                } else {
                    // If we're on a test page, offer to go to profile
                    if (confirm('Story shared! Would you like to view your profile to see it?')) {
                        window.location.href = '/profile-social.html';
                    }
                }
                
            } else {
                console.error('Failed to create story:', result.message);
                alert('Failed to share story: ' + (result.message || 'Unknown error'));
            }
            
        } catch (error) {
            console.error('Error sharing story:', error);
            
            // More specific error messages
            let errorMessage = 'Failed to share story: ';
            if (error.message.includes('Authentication')) {
                errorMessage += 'Please log in again';
            } else if (error.message.includes('Network')) {
                errorMessage += 'Check your internet connection';
            } else {
                errorMessage += error.message;
            }
            
            alert(errorMessage + '\n\nPlease check the browser console for more details.');
        } finally {
            // Reset button state
            const shareBtn = document.querySelector('.share-story-btn');
            if (shareBtn) {
                shareBtn.innerHTML = '<span class="material-symbols-outlined">share</span><span>Share Story</span>';
                shareBtn.disabled = false;
            }
        }
    }

    createPost() {
        console.log('Creating post...');
        alert('Post creation coming soon!');
    }

    startLive() {
        console.log('Starting live...');
        alert('Live streaming coming soon!');
    }

    // Close modal
    closeModal() {
        const modal = document.querySelector('.stories-modal-redesigned');
        if (modal) {
            modal.remove();
        }
        
        // Stop camera if active
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(track => track.stop());
            this.mediaStream = null;
        }
        
        // Reset state
        this.isCreating = false;
        this.currentEditingText = null;
        this.textElements = [];
        this.stickerElements = [];
        this.currentMedia = null;
        
        console.log('Stories modal closed');
    }

    // Show text editing panel
    showTextEditingPanel() {
        console.log('Showing text editing panel...');
        
        // Get current text element properties
        let currentSize = '32';
        let currentFont = 'Helvetica Neue';
        let currentColor = '#ffffff';
        let currentAlign = 'center';
        let currentStyle = 'normal';
        
        if (this.currentEditingText) {
            const computedStyle = window.getComputedStyle(this.currentEditingText);
            currentSize = parseInt(computedStyle.fontSize) || 32;
            currentFont = computedStyle.fontFamily.replace(/['"]/g, '') || 'Helvetica Neue';
            currentColor = this.rgbToHex(computedStyle.color) || '#ffffff';
            currentAlign = computedStyle.textAlign || 'center';
            
            // Determine current style
            if (computedStyle.fontWeight === 'bold' || parseInt(computedStyle.fontWeight) >= 600) {
                currentStyle = 'bold';
            } else if (computedStyle.fontStyle === 'italic') {
                currentStyle = 'italic';
            } else if (computedStyle.webkitTextStroke && computedStyle.webkitTextStroke !== 'none') {
                currentStyle = 'outline';
            } else {
                currentStyle = 'normal';
            }
        }
        
        const panelHTML = `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">Text Editor</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
                <div class="text-styles" style="display: flex; gap: 10px; margin-bottom: 20px;">
                    <button class="style-btn ${currentStyle === 'normal' ? 'active' : ''}" onclick="storiesManager.applyTextStyle('normal')" style="background: rgba(255,255,255,${currentStyle === 'normal' ? '0.4' : '0.2'}); border: none; border-radius: 8px; color: white; padding: 8px 16px; cursor: pointer;">Normal</button>
                    <button class="style-btn ${currentStyle === 'bold' ? 'active' : ''}" onclick="storiesManager.applyTextStyle('bold')" style="background: rgba(255,255,255,${currentStyle === 'bold' ? '0.4' : '0.2'}); border: none; border-radius: 8px; color: white; padding: 8px 16px; cursor: pointer; font-weight: bold;">Bold</button>
                    <button class="style-btn ${currentStyle === 'italic' ? 'active' : ''}" onclick="storiesManager.applyTextStyle('italic')" style="background: rgba(255,255,255,${currentStyle === 'italic' ? '0.4' : '0.2'}); border: none; border-radius: 8px; color: white; padding: 8px 16px; cursor: pointer; font-style: italic;">Italic</button>
                    <button class="style-btn ${currentStyle === 'outline' ? 'active' : ''}" onclick="storiesManager.applyTextStyle('outline')" style="background: rgba(255,255,255,${currentStyle === 'outline' ? '0.4' : '0.2'}); border: none; border-radius: 8px; color: white; padding: 8px 16px; cursor: pointer; -webkit-text-stroke: 1px white;">Outline</button>
                </div>
                
                <div class="color-palette" style="display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-bottom: 20px;">
                    <div class="color-option ${currentColor === '#ffffff' ? 'selected' : ''}" style="width: 40px; height: 40px; background: #ffffff; border-radius: 50%; cursor: pointer; border: ${currentColor === '#ffffff' ? '3px solid #8A2BE2' : '2px solid rgba(255,255,255,0.3)'};" onclick="storiesManager.applyTextColor('#ffffff')"></div>
                    <div class="color-option ${currentColor === '#000000' ? 'selected' : ''}" style="width: 40px; height: 40px; background: #000000; border-radius: 50%; cursor: pointer; border: ${currentColor === '#000000' ? '3px solid #8A2BE2' : '2px solid rgba(255,255,255,0.3)'};" onclick="storiesManager.applyTextColor('#000000')"></div>
                    <div class="color-option ${currentColor === '#ff6b6b' ? 'selected' : ''}" style="width: 40px; height: 40px; background: #ff6b6b; border-radius: 50%; cursor: pointer; border: ${currentColor === '#ff6b6b' ? '3px solid #8A2BE2' : '2px solid rgba(255,255,255,0.3)'};" onclick="storiesManager.applyTextColor('#ff6b6b')"></div>
                    <div class="color-option ${currentColor === '#4ecdc4' ? 'selected' : ''}" style="width: 40px; height: 40px; background: #4ecdc4; border-radius: 50%; cursor: pointer; border: ${currentColor === '#4ecdc4' ? '3px solid #8A2BE2' : '2px solid rgba(255,255,255,0.3)'};" onclick="storiesManager.applyTextColor('#4ecdc4')"></div>
                    <div class="color-option ${currentColor === '#45b7d1' ? 'selected' : ''}" style="width: 40px; height: 40px; background: #45b7d1; border-radius: 50%; cursor: pointer; border: ${currentColor === '#45b7d1' ? '3px solid #8A2BE2' : '2px solid rgba(255,255,255,0.3)'};" onclick="storiesManager.applyTextColor('#45b7d1')"></div>
                    <div class="color-option ${currentColor === '#96ceb4' ? 'selected' : ''}" style="width: 40px; height: 40px; background: #96ceb4; border-radius: 50%; cursor: pointer; border: ${currentColor === '#96ceb4' ? '3px solid #8A2BE2' : '2px solid rgba(255,255,255,0.3)'};" onclick="storiesManager.applyTextColor('#96ceb4')"></div>
                    <div class="color-option ${currentColor === '#ffeaa7' ? 'selected' : ''}" style="width: 40px; height: 40px; background: #ffeaa7; border-radius: 50%; cursor: pointer; border: ${currentColor === '#ffeaa7' ? '3px solid #8A2BE2' : '2px solid rgba(255,255,255,0.3)'};" onclick="storiesManager.applyTextColor('#ffeaa7')"></div>
                    <div class="color-option ${currentColor === '#dda0dd' ? 'selected' : ''}" style="width: 40px; height: 40px; background: #dda0dd; border-radius: 50%; cursor: pointer; border: ${currentColor === '#dda0dd' ? '3px solid #8A2BE2' : '2px solid rgba(255,255,255,0.3)'};" onclick="storiesManager.applyTextColor('#dda0dd')"></div>
                    <div class="color-option ${currentColor === '#98d8c8' ? 'selected' : ''}" style="width: 40px; height: 40px; background: #98d8c8; border-radius: 50%; cursor: pointer; border: ${currentColor === '#98d8c8' ? '3px solid #8A2BE2' : '2px solid rgba(255,255,255,0.3)'};" onclick="storiesManager.applyTextColor('#98d8c8')"></div>
                    <div class="color-option ${currentColor === '#f7dc6f' ? 'selected' : ''}" style="width: 40px; height: 40px; background: #f7dc6f; border-radius: 50%; cursor: pointer; border: ${currentColor === '#f7dc6f' ? '3px solid #8A2BE2' : '2px solid rgba(255,255,255,0.3)'};" onclick="storiesManager.applyTextColor('#f7dc6f')"></div>
                    <div class="color-option ${currentColor === '#bb8fce' ? 'selected' : ''}" style="width: 40px; height: 40px; background: #bb8fce; border-radius: 50%; cursor: pointer; border: ${currentColor === '#bb8fce' ? '3px solid #8A2BE2' : '2px solid rgba(255,255,255,0.3)'};" onclick="storiesManager.applyTextColor('#bb8fce')"></div>
                    <div class="color-option ${currentColor === '#85c1e9' ? 'selected' : ''}" style="width: 40px; height: 40px; background: #85c1e9; border-radius: 50%; cursor: pointer; border: ${currentColor === '#85c1e9' ? '3px solid #8A2BE2' : '2px solid rgba(255,255,255,0.3)'};" onclick="storiesManager.applyTextColor('#85c1e9')"></div>
                </div>
                
                <div class="control-group" style="margin-bottom: 20px;">
                    <label style="color: white; display: block; margin-bottom: 8px;">Font Size: <span id="fontSizeValue">${currentSize}px</span></label>
                    <input type="range" class="glass-slider" min="16" max="72" value="${currentSize}" oninput="storiesManager.applyTextSize(this.value); document.getElementById('fontSizeValue').textContent = this.value + 'px'" onchange="storiesManager.applyTextSize(this.value)" style="width: 100%; accent-color: #8A2BE2;">
                </div>
                
                <div class="control-group" style="margin-bottom: 20px;">
                    <label style="color: white; display: block; margin-bottom: 8px;">Font Family</label>
                    <select class="glass-select" onchange="storiesManager.applyTextFont(this.value)" style="width: 100%; background: rgba(255,255,255,0.2); border: none; border-radius: 8px; color: white; padding: 8px; cursor: pointer;">
                        <option value="Helvetica Neue" ${currentFont.includes('Helvetica') ? 'selected' : ''} style="background: #333;">Helvetica</option>
                        <option value="Arial" ${currentFont.includes('Arial') ? 'selected' : ''} style="background: #333;">Arial</option>
                        <option value="Georgia" ${currentFont.includes('Georgia') ? 'selected' : ''} style="background: #333;">Georgia</option>
                        <option value="Times New Roman" ${currentFont.includes('Times') ? 'selected' : ''} style="background: #333;">Times</option>
                        <option value="Courier New" ${currentFont.includes('Courier') ? 'selected' : ''} style="background: #333;">Courier</option>
                        <option value="Impact" ${currentFont.includes('Impact') ? 'selected' : ''} style="background: #333;">Impact</option>
                    </select>
                </div>
                
                <div class="control-group">
                    <label style="color: white; display: block; margin-bottom: 8px;">Text Alignment</label>
                    <div class="align-buttons" style="display: flex; gap: 10px;">
                        <button class="align-btn ${currentAlign === 'left' ? 'active' : ''}" onclick="storiesManager.applyTextAlign('left')" style="background: rgba(255,255,255,${currentAlign === 'left' ? '0.4' : '0.2'}); border: none; border-radius: 8px; color: white; padding: 8px 12px; cursor: pointer;">
                            <span class="material-symbols-outlined">format_align_left</span>
                        </button>
                        <button class="align-btn ${currentAlign === 'center' ? 'active' : ''}" onclick="storiesManager.applyTextAlign('center')" style="background: rgba(255,255,255,${currentAlign === 'center' ? '0.4' : '0.2'}); border: none; border-radius: 8px; color: white; padding: 8px 12px; cursor: pointer;">
                            <span class="material-symbols-outlined">format_align_center</span>
                        </button>
                        <button class="align-btn ${currentAlign === 'right' ? 'active' : ''}" onclick="storiesManager.applyTextAlign('right')" style="background: rgba(255,255,255,${currentAlign === 'right' ? '0.4' : '0.2'}); border: none; border-radius: 8px; color: white; padding: 8px 12px; cursor: pointer;">
                            <span class="material-symbols-outlined">format_align_right</span>
                        </button>
                    </div>
                </div>
                
                <button class="apply-text-btn" onclick="storiesManager.finishTextEditing()" style="width: 100%; background: linear-gradient(135deg, #8A2BE2 0%, #7B68EE 100%); border: none; border-radius: 12px; color: white; padding: 12px; font-size: 16px; font-weight: 600; cursor: pointer; margin-top: 20px;">
                    Done
                </button>
            </div>
        `;
        this.showSlidePanel(panelHTML);
    }

    // Apply text style
    applyTextStyle(style) {
        if (!this.currentEditingText) return;
        
        // Update button states
        document.querySelectorAll('.style-btn').forEach(btn => btn.classList.remove('active'));
        event.target.classList.add('active');
        
        // Apply style immediately
        switch(style) {
            case 'bold':
                this.currentEditingText.style.fontWeight = 'bold';
                this.currentEditingText.style.fontStyle = 'normal';
                this.currentEditingText.style.webkitTextStroke = 'none';
                this.currentEditingText.style.textShadow = '1px 1px 2px rgba(0,0,0,0.8)';
                break;
            case 'italic':
                this.currentEditingText.style.fontStyle = 'italic';
                this.currentEditingText.style.fontWeight = 'normal';
                this.currentEditingText.style.webkitTextStroke = 'none';
                this.currentEditingText.style.textShadow = '1px 1px 2px rgba(0,0,0,0.8)';
                break;
            case 'outline':
                this.currentEditingText.style.webkitTextStroke = '2px black';
                this.currentEditingText.style.textShadow = 'none';
                this.currentEditingText.style.fontWeight = 'normal';
                this.currentEditingText.style.fontStyle = 'normal';
                break;
            default: // normal
                this.currentEditingText.style.fontWeight = 'normal';
                this.currentEditingText.style.fontStyle = 'normal';
                this.currentEditingText.style.webkitTextStroke = 'none';
                this.currentEditingText.style.textShadow = '1px 1px 2px rgba(0,0,0,0.8)';
        }
        
        // Update the text element data
        const textItem = this.textElements.find(item => item.element === this.currentEditingText);
        if (textItem) {
            textItem.effect = style;
        }
        
        console.log('Text style applied:', style);
    }

    // Apply text color
    applyTextColor(color) {
        if (!this.currentEditingText) return;
        
        // Update color selection visually
        document.querySelectorAll('.color-option').forEach(opt => {
            opt.classList.remove('selected');
            opt.style.border = '2px solid rgba(255,255,255,0.3)';
        });
        event.target.classList.add('selected');
        event.target.style.border = '3px solid #8A2BE2';
        
        // Apply color immediately
        this.currentEditingText.style.color = color;
        
        // Update the text element data
        const textItem = this.textElements.find(item => item.element === this.currentEditingText);
        if (textItem) {
            textItem.color = color;
        }
        
        console.log('Text color applied:', color);
    }

    // Apply text size
    applyTextSize(size) {
        if (!this.currentEditingText) return;
        
        // Apply size immediately for real-time feedback
        this.currentEditingText.style.fontSize = size + 'px';
        
        // Update the text element data
        const textItem = this.textElements.find(item => item.element === this.currentEditingText);
        if (textItem) {
            textItem.size = size;
        }
        
        console.log('Font size applied in real-time:', size + 'px');
    }

    // Apply text font
    applyTextFont(font) {
        if (!this.currentEditingText) return;
        
        // Apply font immediately
        this.currentEditingText.style.fontFamily = font;
        
        // Update the text element data
        const textItem = this.textElements.find(item => item.element === this.currentEditingText);
        if (textItem) {
            textItem.font = font;
        }
        
        console.log('Font family applied:', font);
    }

    // Apply text alignment
    applyTextAlign(align) {
        if (!this.currentEditingText) return;
        
        // Update button states
        document.querySelectorAll('.align-btn').forEach(btn => btn.classList.remove('active'));
        event.target.closest('.align-btn').classList.add('active');
        
        // Apply alignment immediately
        this.currentEditingText.style.textAlign = align;
        
        // Update the text element data
        const textItem = this.textElements.find(item => item.element === this.currentEditingText);
        if (textItem) {
            textItem.align = align;
        }
        
        console.log('Text alignment applied:', align);
    }

    // Search GIFs
    searchGIFs(query) {
        console.log('Searching GIFs for:', query);
        // Placeholder for GIF search functionality
        if (query.trim()) {
            console.log('GIF search functionality would be implemented here');
        }
    }

    // Show help
    showHelp() {
        console.log('Showing help...');
        this.closeSlidePanel();
        alert('Help documentation coming soon!');
    }

    // View stories (Story Viewer Interface - Screen 1 from reference)
    viewStories(stories, startIndex = 0) {
        console.log('Opening story viewer with', stories.length, 'stories, starting at index', startIndex);
        
        if (!stories || stories.length === 0) {
            alert('No stories to view');
            return;
        }
        
        this.currentStories = stories;
        this.currentStoryIndex = startIndex;
        
        // Create story viewer modal - directly append to body for full screen
        const modal = document.createElement('div');
        modal.className = 'stories-modal-redesigned';
        modal.innerHTML = this.getStoryViewerHTML();
        document.body.appendChild(modal);
        
        // Setup story viewer
        this.setupStoryViewer();
        this.displayCurrentStory();
        
        console.log('Story viewer opened');
    }

    // Get story viewer HTML (Screen 1 from reference)
    getStoryViewerHTML() {
        return '<div class="story-viewer-redesigned">' +
            // Story Progress Bars
            '<div class="story-progress-redesigned" id="storyProgress">' +
                // Progress segments will be generated dynamically
            '</div>' +
            
            // Story Header Info
            '<div class="story-header-info">' +
                '<img id="storyAvatar" class="story-avatar" src="" alt="User Avatar">' +
                '<div class="story-user-info">' +
                    '<div id="storyUsername" class="story-username"></div>' +
                    '<div id="storyTimestamp" class="story-timestamp"></div>' +
                '</div>' +
            '</div>' +
            
            // Story Controls (Top Right)
            '<div class="story-controls-top">' +
                '<button class="mute-btn" onclick="storiesManager.toggleStorySound()" title="Mute/Unmute">' +
                    '<span class="material-symbols-outlined" id="soundIcon">volume_up</span>' +
                '</button>' +
                '<button class="close-story-btn" onclick="storiesManager.closeStoryViewer()" title="Close">' +
                    '<span class="material-symbols-outlined">close</span>' +
                '</button>' +
            '</div>' +
            
            // Story Content
            '<div class="story-content-area" id="storyContent">' +
                // Story media/content will be inserted here
            '</div>' +
            
            // Navigation Areas (invisible click areas)
            '<div class="nav-area prev" onclick="storiesManager.previousStory()"></div>' +
            '<div class="nav-area next" onclick="storiesManager.nextStory()"></div>' +
            
            // Story Reactions
            '<div class="story-reactions">' +
                '<button class="reaction-btn" onclick="storiesManager.reactToStory(\'❤️\')" title="Love">' +
                    '❤️' +
                '</button>' +
                '<button class="reaction-btn" onclick="storiesManager.reactToStory(\'😂\')" title="Laugh">' +
                    '😂' +
                '</button>' +
                '<button class="reaction-btn" onclick="storiesManager.reactToStory(\'😮\')" title="Wow">' +
                    '😮' +
                '</button>' +
            '</div>' +
            
            // Story Input Area
            '<div class="story-input-area">' +
                '<input type="text" class="story-message-input" placeholder="Send message..." id="storyMessageInput" onkeypress="if(event.key===\'Enter\') storiesManager.sendStoryMessage()">' +
                '<div class="story-action-btns">' +
                    '<button class="heart-btn" onclick="storiesManager.reactToStory(\'❤️\')" title="Like">' +
                        '<span class="material-symbols-outlined">favorite</span>' +
                    '</button>' +
                    '<button class="send-btn" onclick="storiesManager.sendStoryMessage()" title="Send">' +
                        '<span class="material-symbols-outlined">send</span>' +
                    '</button>' +
                '</div>' +
            '</div>' +
        '</div>';
    }

    // Setup story viewer functionality
    setupStoryViewer() {
        // Create progress segments
        this.createProgressSegments();
        
        // Setup keyboard navigation
        document.addEventListener('keydown', this.handleStoryKeydown.bind(this));
        
        // Setup touch/swipe navigation for mobile
        this.setupStorySwipeNavigation();
        
        // Auto-advance timer
        this.storyTimer = null;
        this.storyDuration = 5000; // 5 seconds per story
        this.isMuted = false;
    }

    // Create progress segments for stories
    createProgressSegments() {
        const progressContainer = document.getElementById('storyProgress');
        if (!progressContainer || !this.currentStories) return;
        
        progressContainer.innerHTML = this.currentStories.map((story, index) => 
            `<div class="progress-segment ${index < this.currentStoryIndex ? 'completed' : ''} ${index === this.currentStoryIndex ? 'active' : ''}" data-index="${index}">
                <div class="progress-fill-redesigned"></div>
            </div>`
        ).join('');
    }

    // Display current story
    displayCurrentStory() {
        if (!this.currentStories || this.currentStoryIndex >= this.currentStories.length) {
            this.closeStoryViewer();
            return;
        }
        
        const story = this.currentStories[this.currentStoryIndex];
        console.log('Displaying story:', story);
        
        // Update header info
        const avatar = document.getElementById('storyAvatar');
        const username = document.getElementById('storyUsername');
        const timestamp = document.getElementById('storyTimestamp');
        
        if (avatar) avatar.src = story.author.avatar || '/default-avatar.png';
        if (username) username.textContent = story.author.name || story.author.handle;
        if (timestamp) timestamp.textContent = this.formatStoryTime(story.createdAt);
        
        // Update story content
        const contentArea = document.getElementById('storyContent');
        if (contentArea) {
            if (story.type === 'image' && story.media) {
                contentArea.innerHTML = `<img src="/${story.media.path}" class="story-media-redesigned" alt="Story">`;
            } else if (story.type === 'video' && story.media) {
                contentArea.innerHTML = `<video src="/${story.media.path}" class="story-media-redesigned" autoplay muted playsinline></video>`;
            } else {
                // Text story
                contentArea.innerHTML = `<div class="text-story-content">${story.content}</div>`;
            }
        }
        
        // Update progress
        this.updateStoryProgress();
        
        // Start auto-advance timer
        this.startStoryTimer();
    }

    // Update story progress
    updateStoryProgress() {
        const segments = document.querySelectorAll('.progress-segment');
        segments.forEach((segment, index) => {
            segment.classList.remove('completed', 'active');
            if (index < this.currentStoryIndex) {
                segment.classList.add('completed');
            } else if (index === this.currentStoryIndex) {
                segment.classList.add('active');
            }
        });
    }

    // Start story auto-advance timer
    startStoryTimer() {
        this.stopStoryTimer();
        
        const activeSegment = document.querySelector('.progress-segment.active .progress-fill-redesigned');
        if (activeSegment) {
            activeSegment.style.animation = `progressAnimation ${this.storyDuration}ms linear forwards`;
        }
        
        this.storyTimer = setTimeout(() => {
            this.nextStory();
        }, this.storyDuration);
    }

    // Stop story timer
    stopStoryTimer() {
        if (this.storyTimer) {
            clearTimeout(this.storyTimer);
            this.storyTimer = null;
        }
        
        const activeSegment = document.querySelector('.progress-segment.active .progress-fill-redesigned');
        if (activeSegment) {
            activeSegment.style.animation = 'none';
        }
    }

    // Navigate to next story
    nextStory() {
        if (this.currentStoryIndex < this.currentStories.length - 1) {
            this.currentStoryIndex++;
            this.displayCurrentStory();
        } else {
            this.closeStoryViewer();
        }
    }

    // Navigate to previous story
    previousStory() {
        if (this.currentStoryIndex > 0) {
            this.currentStoryIndex--;
            this.displayCurrentStory();
        }
    }

    // Handle keyboard navigation
    handleStoryKeydown(e) {
        if (!document.querySelector('.story-viewer-redesigned')) return;
        
        switch(e.key) {
            case 'ArrowRight':
            case ' ':
                e.preventDefault();
                this.nextStory();
                break;
            case 'ArrowLeft':
                e.preventDefault();
                this.previousStory();
                break;
            case 'Escape':
                e.preventDefault();
                this.closeStoryViewer();
                break;
        }
    }

    // Setup swipe navigation for mobile
    setupStorySwipeNavigation() {
        const viewer = document.querySelector('.story-viewer-redesigned');
        if (!viewer) return;
        
        let startX = 0;
        let startY = 0;
        
        viewer.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
        });
        
        viewer.addEventListener('touchend', (e) => {
            const endX = e.changedTouches[0].clientX;
            const endY = e.changedTouches[0].clientY;
            
            const deltaX = endX - startX;
            const deltaY = endY - startY;
            
            // Horizontal swipe
            if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 50) {
                if (deltaX > 0) {
                    this.previousStory();
                } else {
                    this.nextStory();
                }
            }
            // Vertical swipe down to close
            else if (deltaY > 100) {
                this.closeStoryViewer();
            }
        });
    }

    // Close story viewer
    closeStoryViewer() {
        this.stopStoryTimer();
        
        const modal = document.querySelector('.stories-modal-redesigned');
        if (modal) {
            modal.remove();
        }
        
        // Remove keyboard listener
        document.removeEventListener('keydown', this.handleStoryKeydown);
        
        console.log('Story viewer closed');
    }

    // Toggle story sound
    toggleStorySound() {
        this.isMuted = !this.isMuted;
        const soundIcon = document.getElementById('soundIcon');
        const video = document.querySelector('.story-media-redesigned');
        
        if (soundIcon) {
            soundIcon.textContent = this.isMuted ? 'volume_off' : 'volume_up';
        }
        
        if (video && video.tagName === 'VIDEO') {
            video.muted = this.isMuted;
        }
    }

    // React to story
    reactToStory(emoji) {
        console.log('Reacting to story with:', emoji);
        
        if (!this.currentStories || !this.currentStories[this.currentStoryIndex]) {
            console.error('No current story to react to');
            return;
        }
        
        const currentStory = this.currentStories[this.currentStoryIndex];
        
        // Show reaction animation immediately
        this.showReactionAnimation(emoji);
        
        // TODO: Send reaction to backend
        try {
            // For now, just log the reaction
            console.log(`Sent ${emoji} reaction to story ${currentStory._id} by ${currentStory.author.handle}`);
            
            // You can implement backend call here:
            // await postWithAuth('/api/stories/react', {
            //     storyId: currentStory._id,
            //     reaction: emoji
            // });
            
        } catch (error) {
            console.error('Failed to send reaction:', error);
        }
    }

    // Show reaction animation
    showReactionAnimation(emoji) {
        const viewer = document.querySelector('.story-viewer-redesigned');
        if (!viewer) return;
        
        // Create reaction element
        const reaction = document.createElement('div');
        reaction.textContent = emoji;
        reaction.style.cssText = `
            position: absolute;
            font-size: 48px;
            z-index: 1000;
            pointer-events: none;
            animation: reactionFloat 2s ease-out forwards;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
        `;
        
        viewer.appendChild(reaction);
        
        // Remove after animation
        setTimeout(() => {
            if (reaction.parentNode) {
                reaction.remove();
            }
        }, 2000);
        
        console.log('Reaction animation shown:', emoji);
    }

    // Send story message
    sendStoryMessage() {
        const input = document.getElementById('storyMessageInput');
        if (!input || !input.value.trim()) {
            console.log('No message to send');
            return;
        }
        
        const message = input.value.trim();
        
        if (!this.currentStories || !this.currentStories[this.currentStoryIndex]) {
            console.error('No current story to send message to');
            return;
        }
        
        const currentStory = this.currentStories[this.currentStoryIndex];
        
        console.log('Sending story message:', message, 'to story by', currentStory.author.handle);
        
        // TODO: Send message to backend
        try {
            // For now, just show success
            console.log(`Sent message "${message}" to story ${currentStory._id} by ${currentStory.author.handle}`);
            
            // You can implement backend call here:
            // await postWithAuth('/api/stories/message', {
            //     storyId: currentStory._id,
            //     message: message
            // });
            
            // Clear input and show feedback
            input.value = '';
            
            // Show temporary success message
            const successMsg = document.createElement('div');
            successMsg.textContent = 'Message sent!';
            successMsg.style.cssText = `
                position: absolute;
                bottom: 100px;
                left: 50%;
                transform: translateX(-50%);
                background: rgba(0,0,0,0.8);
                color: white;
                padding: 8px 16px;
                border-radius: 20px;
                font-size: 14px;
                z-index: 1001;
                animation: fadeIn 0.3s ease;
            `;
            
            const viewer = document.querySelector('.story-viewer-redesigned');
            if (viewer) {
                viewer.appendChild(successMsg);
                setTimeout(() => {
                    if (successMsg.parentNode) {
                        successMsg.remove();
                    }
                }, 2000);
            }
            
        } catch (error) {
            console.error('Failed to send message:', error);
            alert('Failed to send message. Please try again.');
        }
    }

    // Format story timestamp
    formatStoryTime(timestamp) {
        const now = new Date();
        const storyTime = new Date(timestamp);
        const diffMs = now - storyTime;
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        
        if (diffHours < 1) {
            const diffMins = Math.floor(diffMs / (1000 * 60));
            return diffMins < 1 ? 'now' : `${diffMins}m`;
        } else if (diffHours < 24) {
            return `${diffHours}h`;
        } else {
            return storyTime.toLocaleDateString();
        }
    }

    // Make text draggable (Instagram-style)
    makeDraggableText(textElement) {
        console.log('Making text element draggable...');
        
        // This functionality is already handled in addText() and addTextAtPosition()
        // The dragging is set up with event listeners in those methods
        // This method exists for compatibility with any existing calls
        
        return textElement;
    }

    // Helper method to convert RGB to Hex
    rgbToHex(rgb) {
        if (!rgb || rgb === 'transparent') return '#ffffff';
        
        // Handle hex colors
        if (rgb.startsWith('#')) return rgb;
        
        // Handle rgb() colors
        const rgbMatch = rgb.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
        if (rgbMatch) {
            const r = parseInt(rgbMatch[1]);
            const g = parseInt(rgbMatch[2]);
            const b = parseInt(rgbMatch[3]);
            return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
        }
        
        // Handle rgba() colors
        const rgbaMatch = rgb.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*[\d.]+\)/);
        if (rgbaMatch) {
            const r = parseInt(rgbaMatch[1]);
            const g = parseInt(rgbaMatch[2]);
            const b = parseInt(rgbaMatch[3]);
            return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
        }
        
        return '#ffffff'; // Default to white
    }
}

// Initialize global stories manager
if (typeof window !== 'undefined') {
    window.storiesManager = new StoriesManager();
}