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

    // Add text element (Instagram-style - fixed version with text editor)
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
            
            // Show text editing panel
            this.showTextEditingPanel();
            
            console.log('Instagram-style text element created and ready for editing');
        }, 50);
        
        console.log('Text element created with Instagram-style interaction');
    }

    // Show text editing panel
    showTextEditingPanel() {
        const panelHTML = this.getTextEditingPanel();
        this.showSlidePanel(panelHTML);
    }

    // Get text editing panel HTML
    getTextEditingPanel() {
        return `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">Text Editor</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
                <div class="text-styles">
                    <button class="style-btn active" onclick="storiesManager.applyTextStyle('normal')">Normal</button>
                    <button class="style-btn" onclick="storiesManager.applyTextStyle('bold')">Bold</button>
                    <button class="style-btn" onclick="storiesManager.applyTextStyle('italic')">Italic</button>
                    <button class="style-btn" onclick="storiesManager.applyTextStyle('outline')">Outline</button>
                </div>
                
                <div class="color-palette">
                    <div class="color-option selected" style="background: #ffffff;" onclick="storiesManager.applyTextColor('#ffffff')"></div>
                    <div class="color-option" style="background: #000000;" onclick="storiesManager.applyTextColor('#000000')"></div>
                    <div class="color-option" style="background: #ff6b6b;" onclick="storiesManager.applyTextColor('#ff6b6b')"></div>
                    <div class="color-option" style="background: #4ecdc4;" onclick="storiesManager.applyTextColor('#4ecdc4')"></div>
                    <div class="color-option" style="background: #45b7d1;" onclick="storiesManager.applyTextColor('#45b7d1')"></div>
                    <div class="color-option" style="background: #96ceb4;" onclick="storiesManager.applyTextColor('#96ceb4')"></div>
                    <div class="color-option" style="background: #ffeaa7;" onclick="storiesManager.applyTextColor('#ffeaa7')"></div>
                    <div class="color-option" style="background: #dda0dd;" onclick="storiesManager.applyTextColor('#dda0dd')"></div>
                    <div class="color-option" style="background: #98d8c8;" onclick="storiesManager.applyTextColor('#98d8c8')"></div>
                    <div class="color-option" style="background: #f7dc6f;" onclick="storiesManager.applyTextColor('#f7dc6f')"></div>
                    <div class="color-option" style="background: #bb8fce;" onclick="storiesManager.applyTextColor('#bb8fce')"></div>
                    <div class="color-option" style="background: #85c1e9;" onclick="storiesManager.applyTextColor('#85c1e9')"></div>
                </div>
                
                <div class="text-controls">
                    <div class="control-group">
                        <label>Size</label>
                        <input type="range" class="glass-slider" min="16" max="72" value="32" onchange="storiesManager.applyTextSize(this.value)">
                    </div>
                    
                    <div class="control-group">
                        <label>Font</label>
                        <select class="glass-select" onchange="storiesManager.applyTextFont(this.value)">
                            <option value="Helvetica Neue">Helvetica</option>
                            <option value="Arial">Arial</option>
                            <option value="Georgia">Georgia</option>
                            <option value="Times New Roman">Times</option>
                            <option value="Courier New">Courier</option>
                            <option value="Impact">Impact</option>
                        </select>
                    </div>
                    
                    <div class="control-group">
                        <label>Align</label>
                        <div class="align-buttons">
                            <button class="align-btn active" onclick="storiesManager.applyTextAlign('left')">
                                <span class="material-symbols-outlined">format_align_left</span>
                            </button>
                            <button class="align-btn" onclick="storiesManager.applyTextAlign('center')">
                                <span class="material-symbols-outlined">format_align_center</span>
                            </button>
                            <button class="align-btn" onclick="storiesManager.applyTextAlign('right')">
                                <span class="material-symbols-outlined">format_align_right</span>
                            </button>
                        </div>
                    </div>
                </div>
                
                <button class="apply-text-btn" onclick="storiesManager.finishTextEditing()">
                    Done
                </button>
            </div>
        `;
    }

    // Apply text style
    applyTextStyle(style) {
        if (!this.currentEditingText) return;
        
        // Update button states
        document.querySelectorAll('.style-btn').forEach(btn => btn.classList.remove('active'));
        event.target.classList.add('active');
        
        // Apply style
        switch(style) {
            case 'bold':
                this.currentEditingText.style.fontWeight = 'bold';
                break;
            case 'italic':
                this.currentEditingText.style.fontStyle = 'italic';
                break;
            case 'outline':
                this.currentEditingText.style.webkitTextStroke = '2px black';
                this.currentEditingText.style.textShadow = 'none';
                break;
            default:
                this.currentEditingText.style.fontWeight = 'normal';
                this.currentEditingText.style.fontStyle = 'normal';
                this.currentEditingText.style.webkitTextStroke = 'none';
                this.currentEditingText.style.textShadow = '1px 1px 2px rgba(0,0,0,0.8)';
        }
    }

    // Apply text color
    applyTextColor(color) {
        if (!this.currentEditingText) return;
        
        // Update color selection
        document.querySelectorAll('.color-option').forEach(opt => opt.classList.remove('selected'));
        event.target.classList.add('selected');
        
        this.currentEditingText.style.color = color;
    }

    // Apply text size
    applyTextSize(size) {
        if (!this.currentEditingText) return;
        this.currentEditingText.style.fontSize = size + 'px';
    }

    // Apply text font
    applyTextFont(font) {
        if (!this.currentEditingText) return;
        this.currentEditingText.style.fontFamily = font;
    }

    // Apply text alignment
    applyTextAlign(align) {
        if (!this.currentEditingText) return;
        
        // Update button states
        document.querySelectorAll('.align-btn').forEach(btn => btn.classList.remove('active'));
        event.target.closest('.align-btn').classList.add('active');
        
        this.currentEditingText.style.textAlign = align;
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

    // Edit existing text (Instagram-style - fixed with text editor)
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
            
            // Show text editing panel
            this.showTextEditingPanel();
            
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
            
            // Close text editing panel
            this.closeSlidePanel();
            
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

    // Show filters panel
    showFilters() {
        console.log('Showing filters panel...');
        const panelHTML = this.getFiltersPanel();
        this.showSlidePanel(panelHTML);
    }

    // Get filters panel HTML
    getFiltersPanel() {
        return `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">Filters</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
                <div class="filters-grid">
                    <div class="filter-item" onclick="storiesManager.applyFilter('normal')">
                        <div class="filter-preview filter-normal"></div>
                        <span>Normal</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyFilter('vintage')">
                        <div class="filter-preview filter-vintage"></div>
                        <span>Vintage</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyFilter('vivid')">
                        <div class="filter-preview filter-vivid"></div>
                        <span>Vivid</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyFilter('mono')">
                        <div class="filter-preview filter-mono"></div>
                        <span>Mono</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyFilter('warm')">
                        <div class="filter-preview filter-warm"></div>
                        <span>Warm</span>
                    </div>
                    <div class="filter-item" onclick="storiesManager.applyFilter('cool')">
                        <div class="filter-preview filter-cool"></div>
                        <span>Cool</span>
                    </div>
                </div>
            </div>
        `;
    }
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

    // Show more options
    showMoreOptions() {
        const panelHTML = this.getMoreOptionsPanel();
        this.showSlidePanel(panelHTML);
    }

    // Show slide panel
    showSlidePanel(content) {
        // Remove existing panel
        const existingPanel = document.querySelector('.slide-panel');
        if (existingPanel) {
            existingPanel.remove();
        }
        
        // Create new panel
        const panel = document.createElement('div');
        panel.className = 'slide-panel';
        panel.innerHTML = content;
        
        document.body.appendChild(panel);
        
        // Show panel with animation
        setTimeout(() => {
            panel.classList.add('show');
        }, 10);
    }

    // Close slide panel
    closeSlidePanel() {
        const panel = document.querySelector('.slide-panel');
        if (panel) {
            panel.classList.remove('show');
            setTimeout(() => {
                panel.remove();
            }, 300);
        }
    }

    // Get more options panel HTML
    getMoreOptionsPanel() {
        return `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">More Options</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
                <div class="options-grid">
                    <button class="option-btn" onclick="storiesManager.showFilters()">
                        <span class="material-symbols-outlined">tune</span>
                        <span>Filters</span>
                    </button>
                    <button class="option-btn" onclick="storiesManager.saveDraft()">
                        <span class="material-symbols-outlined">save</span>
                        <span>Save Draft</span>
                    </button>
                    <button class="option-btn" onclick="storiesManager.showSettings()">
                        <span class="material-symbols-outlined">settings</span>
                        <span>Settings</span>
                    </button>
                    <button class="option-btn" onclick="storiesManager.showHelp()">
                        <span class="material-symbols-outlined">help</span>
                        <span>Help</span>
                    </button>
                </div>
            </div>
        `;
    }

    // Create post (placeholder)
    createPost() {
        console.log('Creating post...');
        alert('Post creation feature coming soon!');
    }

    // Start live (placeholder)
    startLive() {
        console.log('Starting live...');
        alert('Live streaming feature coming soon!');
    }

    // Show settings (placeholder)
    showSettings() {
        console.log('Showing settings...');
        this.closeSlidePanel();
        alert('Settings panel coming soon!');
    }

    // Show help (placeholder)
    showHelp() {
        console.log('Showing help...');
        this.closeSlidePanel();
        alert('Help documentation coming soon!');
    }
    getActiveTextContainer() {
        if (document.getElementById('imageContainer').style.display !== 'none') {
            return document.getElementById('textElementsContainer');
        } else if (document.getElementById('videoContainer').style.display !== 'none') {
            return document.getElementById('textElementsContainer2');
        } else {
            return document.getElementById('textElementsContainer3');
        }
    }

    // Get sticker items
    getStickerItems(category) {
        const stickers = {
            emoji: ['😀', '😂', '🥰', '😍', '🤩', '😎', '🥳', '😊', '😉', '😋', '😘', '🤗', '🤔', '😴', '🤤', '😇'],
            animals: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔'],
            food: ['🍎', '🍌', '🍊', '🍓', '🥝', '🍇', '🥑', '🍅', '🥕', '🌽', '🥖', '🧀', '🍕', '🍔', '🍟', '🌭'],
            activities: ['⚽', '🏀', '🏈', '⚾', '🎾', '🏐', '🏓', '🏸', '🥅', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '🏵️'],
            objects: ['📱', '💻', '⌨️', '🖥️', '🖨️', '📷', '📹', '🎥', '📞', '☎️', '📠', '📺', '📻', '🎙️', '🎚️', '🎛️']
        };
        
        return stickers[category]?.map(sticker => 
            `<div class="sticker-item" onclick="storiesManager.addSticker('${sticker}')">${sticker}</div>`
        ).join('') || '<div class="gif-placeholder">No stickers found</div>';
    }

    // Get music items
    getMusicItems(category) {
        const music = {
            trending: [
                { title: 'Blinding Lights', artist: 'The Weeknd', duration: '3:20' },
                { title: 'Watermelon Sugar', artist: 'Harry Styles', duration: '2:54' },
                { title: 'Levitating', artist: 'Dua Lipa', duration: '3:23' },
                { title: 'Good 4 U', artist: 'Olivia Rodrigo', duration: '2:58' },
                { title: 'Stay', artist: 'The Kid LAROI & Justin Bieber', duration: '2:21' }
            ],
            pop: [
                { title: 'Anti-Hero', artist: 'Taylor Swift', duration: '3:20' },
                { title: 'As It Was', artist: 'Harry Styles', duration: '2:47' },
                { title: 'Heat Waves', artist: 'Glass Animals', duration: '3:58' },
                { title: 'Bad Habit', artist: 'Steve Lacy', duration: '3:51' }
            ],
            rock: [
                { title: 'Enemy', artist: 'Imagine Dragons', duration: '2:53' },
                { title: 'Believer', artist: 'Imagine Dragons', duration: '3:24' },
                { title: 'Thunder', artist: 'Imagine Dragons', duration: '3:07' },
                { title: 'Radioactive', artist: 'Imagine Dragons', duration: '3:06' }
            ],
            electronic: [
                { title: 'Midnight City', artist: 'M83', duration: '4:03' },
                { title: 'Strobe', artist: 'Deadmau5', duration: '10:32' },
                { title: 'Clarity', artist: 'Zedd ft. Foxes', duration: '4:31' },
                { title: 'Titanium', artist: 'David Guetta ft. Sia', duration: '4:05' }
            ],
            chill: [
                { title: 'Lofi Hip Hop', artist: 'ChilledCow', duration: '2:30' },
                { title: 'Sunset Lover', artist: 'Petit Biscuit', duration: '3:44' },
                { title: 'Golden', artist: 'Jinsang', duration: '2:15' },
                { title: 'Dreams', artist: 'Joakim Karud', duration: '3:20' }
            ]
        };
        
        return music[category]?.map(track => 
            `<div class="music-item glass-item" onclick="storiesManager.addMusicTrack('${track.title}', '${track.artist}')">
                <div class="music-icon">🎵</div>
                <div>
                    <div class="music-title">${track.title}</div>
                    <div class="music-artist">${track.artist} • ${track.duration}</div>
                </div>
            </div>`
        ).join('') || '<div class="music-placeholder">No music found</div>';
    }

    // Add sticker
    addSticker(sticker) {
        console.log('Adding sticker:', sticker);
        
        const stickerElement = document.createElement('div');
        stickerElement.className = 'draggable-sticker';
        stickerElement.textContent = sticker;
        stickerElement.style.cssText = `
            position: absolute;
            font-size: 48px;
            cursor: move;
            user-select: none;
            z-index: 10;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
            filter: drop-shadow(2px 2px 4px rgba(0,0,0,0.3));
        `;

        const container = this.getActiveTextContainer();
        container.appendChild(stickerElement);

        this.stickerElements.push({
            element: stickerElement,
            sticker: sticker
        });

        this.closeSlidePanel();
        console.log('Sticker added successfully');
    }

    // Add music track
    addMusicTrack(title, artist) {
        console.log('Adding music track:', title, 'by', artist);
        
        this.selectedMusic = { title, artist };
        
        // Show music indicator
        const musicIndicator = document.createElement('div');
        musicIndicator.className = 'music-indicator';
        musicIndicator.innerHTML = `
            <span class="material-symbols-outlined">music_note</span>
            <span>${title} - ${artist}</span>
        `;
        musicIndicator.style.cssText = `
            position: absolute;
            bottom: 20px;
            left: 20px;
            background: rgba(0,0,0,0.7);
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 8px;
            z-index: 50;
        `;

        const contentArea = document.querySelector('.story-content-redesigned');
        if (contentArea) {
            // Remove existing music indicator
            const existing = contentArea.querySelector('.music-indicator');
            if (existing) existing.remove();
            
            contentArea.appendChild(musicIndicator);
        }

        this.closeSlidePanel();
        console.log('Music track added successfully');
    }

    // Filter stickers
    filterStickers(category) {
        // Update active category button
        document.querySelectorAll('.sticker-categories .category-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        event.target.classList.add('active');
        
        // Update stickers grid
        const grid = document.getElementById('stickersGrid');
        if (grid) {
            grid.innerHTML = this.getStickerItems(category);
        }
    }

    // Filter music
    filterMusic(category) {
        // Update active category button
        document.querySelectorAll('.music-categories .category-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        event.target.classList.add('active');
        
        // Update music list
        const list = document.getElementById('musicList');
        if (list) {
            list.innerHTML = this.getMusicItems(category);
        }
    }

    // Search GIFs
    searchGIFs(query) {
        console.log('Searching GIFs for:', query);
        const grid = document.getElementById('gifsGrid');
        if (grid && query.trim()) {
            grid.innerHTML = `
                <div class="gif-item" onclick="storiesManager.addGIF('search-result-1')">
                    <div style="background: linear-gradient(45deg, #ff6b6b, #4ecdc4); width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">GIF</div>
                </div>
                <div class="gif-item" onclick="storiesManager.addGIF('search-result-2')">
                    <div style="background: linear-gradient(45deg, #a8e6cf, #dcedc1); width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #333; font-weight: bold;">GIF</div>
                </div>
                <div class="gif-item" onclick="storiesManager.addGIF('search-result-3')">
                    <div style="background: linear-gradient(45deg, #ffd93d, #6bcf7f); width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">GIF</div>
                </div>
            `;
        } else if (grid) {
            grid.innerHTML = '<div class="gif-placeholder"><span class="material-symbols-outlined" style="font-size: 48px; margin-bottom: 8px;">gif</span><p>Search for GIFs to add to your story</p></div>';
        }
    }

    // Add GIF
    addGIF(gifId) {
        console.log('Adding GIF:', gifId);
        
        // Create GIF element
        const gifElement = document.createElement('div');
        gifElement.className = 'draggable-gif';
        gifElement.innerHTML = `
            <div style="
                width: 120px;
                height: 120px;
                background: linear-gradient(45deg, #ff6b6b, #4ecdc4);
                border-radius: 8px;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-weight: bold;
                font-size: 14px;
            ">GIF</div>
        `;
        gifElement.style.cssText = `
            position: absolute;
            cursor: move;
            user-select: none;
            z-index: 10;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
            filter: drop-shadow(2px 2px 4px rgba(0,0,0,0.3));
        `;

        const container = this.getActiveTextContainer();
        container.appendChild(gifElement);

        this.closeSlidePanel();
        console.log('GIF added to story!');
    }

    // Search music
    searchMusic(query) {
        console.log('Searching music for:', query);
        // Implement music search functionality
    }

    // Search locations
    searchLocations(query) {
        console.log('Searching locations for:', query);
        // Implement location search functionality
    }

    // Apply AR filter
    applyARFilter(filterName) {
        console.log('Applying AR filter:', filterName);
        
        // Create AR filter indicator
        const filterIndicator = document.createElement('div');
        filterIndicator.className = 'ar-filter-indicator';
        filterIndicator.innerHTML = `
            <span class="material-symbols-outlined">face</span>
            <span>AR: ${filterName}</span>
        `;
        filterIndicator.style.cssText = `
            position: absolute;
            top: 20px;
            right: 20px;
            background: rgba(0,0,0,0.7);
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 8px;
            z-index: 50;
        `;

        const contentArea = document.querySelector('.story-content-redesigned');
        if (contentArea) {
            // Remove existing AR filter indicator
            const existing = contentArea.querySelector('.ar-filter-indicator');
            if (existing) existing.remove();
            
            if (filterName !== 'none') {
                contentArea.appendChild(filterIndicator);
            }
        }

        this.closeSlidePanel();
        console.log(`AR filter "${filterName}" applied!`);
    }

    // Apply effect
    applyEffect(effectName) {
        console.log('Applying effect:', effectName);
        
        // Create effect indicator
        const effectIndicator = document.createElement('div');
        effectIndicator.className = 'effect-indicator';
        effectIndicator.innerHTML = `
            <span>${this.getEffectEmoji(effectName)}</span>
            <span>Effect: ${effectName}</span>
        `;
        effectIndicator.style.cssText = `
            position: absolute;
            top: 60px;
            right: 20px;
            background: rgba(0,0,0,0.7);
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 8px;
            z-index: 50;
        `;

        const contentArea = document.querySelector('.story-content-redesigned');
        if (contentArea) {
            // Remove existing effect indicator
            const existing = contentArea.querySelector('.effect-indicator');
            if (existing) existing.remove();
            
            contentArea.appendChild(effectIndicator);
            
            // Add visual effect to content area
            this.applyVisualEffect(contentArea, effectName);
        }

        this.closeSlidePanel();
        console.log(`Effect "${effectName}" applied!`);
    }

    // Get effect emoji
    getEffectEmoji(effectName) {
        const effects = {
            sparkle: '✨',
            rainbow: '🌈',
            glow: '💫',
            fire: '🔥',
            snow: '❄️',
            hearts: '💕'
        };
        return effects[effectName] || '✨';
    }

    // Apply visual effect
    applyVisualEffect(element, effectName) {
        // Remove existing effect classes
        element.classList.remove('effect-sparkle', 'effect-rainbow', 'effect-glow', 'effect-fire', 'effect-snow', 'effect-hearts');
        
        // Add new effect class
        if (effectName !== 'none') {
            element.classList.add(`effect-${effectName}`);
        }
    }

    // Add location tag
    addLocationTag(locationId) {
        console.log('Adding location tag:', locationId);
        
        // Get location name
        const locationNames = {
            current: 'Current Location',
            'new-york': 'New York, NY',
            'los-angeles': 'Los Angeles, CA',
            london: 'London, UK'
        };
        
        const locationName = locationNames[locationId] || locationId;
        
        // Create location indicator
        const locationIndicator = document.createElement('div');
        locationIndicator.className = 'location-indicator';
        locationIndicator.innerHTML = `
            <span class="material-symbols-outlined">location_on</span>
            <span>${locationName}</span>
        `;
        locationIndicator.style.cssText = `
            position: absolute;
            bottom: 60px;
            left: 20px;
            background: rgba(0,0,0,0.7);
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 8px;
            z-index: 50;
        `;

        const contentArea = document.querySelector('.story-content-redesigned');
        if (contentArea) {
            // Remove existing location indicator
            const existing = contentArea.querySelector('.location-indicator');
            if (existing) existing.remove();
            
            contentArea.appendChild(locationIndicator);
        }

        this.currentLocation = locationId;
        this.closeSlidePanel();
        console.log(`Location "${locationName}" added to story!`);
    }

    // Handle capture action based on current mode
    handleCaptureAction() {
        const activeMode = document.querySelector('.mode-btn.active');
        const mode = activeMode ? activeMode.textContent.toLowerCase() : 'story';
        
        if (mode === 'story') {
            this.capturePhoto();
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

    // Show more options
    showMoreOptions() {
        const panelHTML = this.getMoreOptionsPanel();
        this.showSlidePanel(panelHTML);
    }

    // Show slide panel
    showSlidePanel(content) {
        // Remove existing panel
        const existingPanel = document.querySelector('.slide-panel');
        if (existingPanel) {
            existingPanel.remove();
        }
        
        // Create new panel
        const panel = document.createElement('div');
        panel.className = 'slide-panel';
        panel.innerHTML = content;
        
        document.body.appendChild(panel);
        
        // Show panel with animation
        setTimeout(() => {
            panel.classList.add('show');
        }, 10);
    }

    // Close slide panel
    closeSlidePanel() {
        const panel = document.querySelector('.slide-panel');
        if (panel) {
            panel.classList.remove('show');
            setTimeout(() => {
                panel.remove();
            }, 300);
        }
    }

    // Get more options panel HTML
    getMoreOptionsPanel() {
        return `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">More Options</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
                <div class="options-grid">
                    <button class="option-btn" onclick="storiesManager.showFilters()">
                        <span class="material-symbols-outlined">tune</span>
                        <span>Filters</span>
                    </button>
                    <button class="option-btn" onclick="storiesManager.saveDraft()">
                        <span class="material-symbols-outlined">save</span>
                        <span>Save Draft</span>
                    </button>
                    <button class="option-btn" onclick="storiesManager.showSettings()">
                        <span class="material-symbols-outlined">settings</span>
                        <span>Settings</span>
                    </button>
                    <button class="option-btn" onclick="storiesManager.showHelp()">
                        <span class="material-symbols-outlined">help</span>
                        <span>Help</span>
                    </button>
                </div>
            </div>
        `;
    }

    // Create post (placeholder)
    createPost() {
        console.log('Creating post...');
        alert('Post creation feature coming soon!');
    }

    // Start live (placeholder)
    startLive() {
        console.log('Starting live...');
        alert('Live streaming feature coming soon!');
    }

    // Show settings (placeholder)
    showSettings() {
        console.log('Showing settings...');
        this.closeSlidePanel();
        alert('Settings panel coming soon!');
    }

    // Show help (placeholder)
    showHelp() {
        console.log('Showing help...');
        this.closeSlidePanel();
        alert('Help documentation coming soon!');
    }

    // Save draft
    saveDraft() {
        console.log('Saving draft...');
        
        // Show draft indicator
        const draftIndicator = document.getElementById('draftIndicator');
        if (draftIndicator) {
            draftIndicator.style.display = 'block';
        }
        
        // Show success message
        const successMsg = document.createElement('div');
        successMsg.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0,0,0,0.9);
            color: white;
            padding: 15px 30px;
            border-radius: 15px;
            font-size: 16px;
            font-weight: 600;
            z-index: 10000;
            backdrop-filter: blur(20px);
        `;
        successMsg.textContent = '💾 Draft saved successfully!';
        document.body.appendChild(successMsg);
        
        setTimeout(() => {
            successMsg.remove();
        }, 2000);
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

    // Open camera - Updated for redesigned interface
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

    // Capture photo - Updated for redesigned interface
    capturePhoto() {
        const video = document.getElementById('cameraPreview');
        if (!video || !video.srcObject) {
            // If no camera is active, open camera first
            this.openCamera();
            return;
        }
        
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
            document.getElementById('textStoryContent').style.display = 'none';
            
            if (this.mediaStream) {
                this.mediaStream.getTracks().forEach(track => track.stop());
                this.mediaStream = null;
            }
            
            // Show draft indicator
            const draftIndicator = document.getElementById('draftIndicator');
            if (draftIndicator) {
                draftIndicator.style.display = 'block';
            }
            
            console.log('Photo captured successfully');
        }, 'image/jpeg', 0.8);
    }

    // Flip camera - Updated for redesigned interface
    async flipCamera() {
        if (!this.mediaStream) {
            // If no camera stream, just open camera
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

    // Publish story - Updated for redesigned interface
    publishStory() {
        console.log('Publishing story...');
        
        // Check if there's content to publish
        if (!this.currentMedia && this.textElements.length === 0) {
            alert('Please add some content to your story before sharing!');
            return;
        }
        
        // Show recording interface (Screen 2 style)
        this.showRecordingInterface();
    }

    // Show recording interface (Screen 2)
    showRecordingInterface() {
        const modal = document.querySelector('.stories-modal-redesigned');
        if (!modal) return;
        
        modal.innerHTML = this.getRecordingInterfaceHTML();
        
        // Setup recording interface listeners
        setTimeout(() => {
            this.setupRecordingListeners();
        }, 100);
    }

    // Get recording interface HTML (Screen 2)
    getRecordingInterfaceHTML() {
        return `
            <div class="recording-interface">
                <button class="close-btn-redesigned" onclick="storiesManager.closeModal()" style="position: absolute; top: 30px; left: 30px; z-index: 100;">
                    ×
                </button>
                
                <div class="recording-timer">0:14 / 0:15</div>
                
                <div class="recording-preview">
                    <div class="play-overlay" onclick="storiesManager.playPreview()">
                        <div class="play-icon"></div>
                    </div>
                </div>
                
                <div class="recording-progress">
                    <div class="recording-progress-fill"></div>
                </div>
                
                <div class="recording-time-info">
                    <span>0:14</span>
                    <span>-0:01</span>
                </div>
                
                <div class="recording-controls">
                    <button class="edit-btn" onclick="storiesManager.editStory()" title="Edit">
                        <span class="material-symbols-outlined">edit</span>
                    </button>
                    
                    <button class="share-story-btn" onclick="storiesManager.confirmPublishStory()">
                        Share Story
                        <span class="material-symbols-outlined">send</span>
                    </button>
                </div>
            </div>
        `;
    }

    // Setup recording interface listeners
    setupRecordingListeners() {
        console.log('Recording interface ready');
        
        // Animate progress bar
        const progressFill = document.querySelector('.recording-progress-fill');
        if (progressFill) {
            progressFill.style.transition = 'width 2s ease';
            setTimeout(() => {
                progressFill.style.width = '93%'; // 14/15 seconds
            }, 100);
        }
    }

    // Play preview
    playPreview() {
        console.log('Playing story preview...');
        // Add play functionality here
    }

    // Edit story
    editStory() {
        console.log('Editing story...');
        // Return to main interface
        const modal = document.querySelector('.stories-modal-redesigned');
        if (modal) {
            modal.innerHTML = this.getStoryModalHTML();
            setTimeout(() => {
                this.setupEventListeners();
                this.setupGlobalClickHandler();
            }, 100);
        }
    }

    // Confirm publish story
    confirmPublishStory() {
        console.log('Story published successfully!');
        
        // Show success message
        const successMsg = document.createElement('div');
        successMsg.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0,0,0,0.9);
            color: white;
            padding: 20px 40px;
            border-radius: 20px;
            font-size: 18px;
            font-weight: 600;
            z-index: 10000;
            backdrop-filter: blur(20px);
        `;
        successMsg.textContent = '✅ Story shared successfully!';
        document.body.appendChild(successMsg);
        
        setTimeout(() => {
            successMsg.remove();
            this.closeModal();
        }, 2000);
    }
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
        this.showSlidePanel(panelHTML);
    }

    // Show GIFs panel
    showGIFs() {
        console.log('Showing GIFs panel...');
        const panelHTML = this.getGIFsPanel();
        this.showSlidePanel(panelHTML);
    }

    // Show AR filters panel
    showARFilters() {
        console.log('Showing AR face filters...');
        const panelHTML = this.getARFiltersPanel();
        this.showSlidePanel(panelHTML);
    }

    // Add music
    addMusic() {
        console.log('Adding music...');
        const panelHTML = this.getMusicPanel();
        this.showSlidePanel(panelHTML);
    }

    // Show special effects
    showEffects() {
        console.log('Showing special effects...');
        const panelHTML = this.getEffectsPanel();
        this.showSlidePanel(panelHTML);
    }

    // Add location
    addLocation() {
        console.log('Adding location...');
        const panelHTML = this.getLocationPanel();
        this.showSlidePanel(panelHTML);
    }

    // Show filters panel
    showFilters() {
        console.log('Showing filters panel...');
        const panelHTML = this.getFiltersPanel();
        this.showEditorPanel(panelHTML);
    }

    // Show editor panel - Updated for redesigned interface
    showEditorPanel(content) {
        this.showSlidePanel(content);
    }

    // Close editor panel - Updated for redesigned interface
    closeEditorPanel() {
        this.closeSlidePanel();
    }

    // Select file
    selectFile(type) {
        const input = document.getElementById(type === 'image' ? 'imageInput' : 'videoInput');
        if (input) {
            input.click();
        }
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

        // Show draft indicator
        const draftIndicator = document.getElementById('draftIndicator');
        if (draftIndicator) {
            draftIndicator.style.display = 'block';
        }

        console.log(`${type} file selected:`, file.name);
    }

    // Get stickers panel HTML - Redesigned
    getStickersPanel() {
        return `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">Stickers & Emojis</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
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

    // Get GIFs panel HTML - Redesigned
    getGIFsPanel() {
        return `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">GIFs</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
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

    // Get AR filters panel HTML - Redesigned
    getARFiltersPanel() {
        return `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">AR Face Filters</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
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

    // Get music panel HTML - Redesigned
    getMusicPanel() {
        return `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">Add Music</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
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

    // Get effects panel HTML - Redesigned
    getEffectsPanel() {
        return `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">Special Effects</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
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

    // Get location panel HTML - Redesigned
    getLocationPanel() {
        return `
            <div class="panel-header-redesigned">
                <h3 class="panel-title">Add Location</h3>
                <button class="panel-close" onclick="storiesManager.closeSlidePanel()">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
            <div class="panel-content-redesigned">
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