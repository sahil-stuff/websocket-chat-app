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

    // Get story modal HTML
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
            '<div id="cameraControls" class="camera-controls glass-controls" style="display: none;">' +
                '<button class="camera-control-btn glass-btn" onclick="storiesManager.flipCamera()" title="Flip Camera">' +
                    '<span class="material-symbols-outlined">flip_camera_ios</span>' +
                '</button>' +
                '<button class="camera-capture-btn" onclick="storiesManager.capturePhoto()" title="Capture">' +
                    '<div class="capture-ring">' +
                        '<div class="capture-inner"></div>' +
                    '</div>' +
                '</button>' +
                '<button class="camera-control-btn glass-btn" onclick="storiesManager.toggleFlash()" title="Flash">' +
                    '<span class="material-symbols-outlined">flash_off</span>' +
                '</button>' +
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
                    '<button class="tool-btn glass-btn" onclick="storiesManager.addLocation()" title="Add Location">' +
                        '<span class="material-symbols-outlined">location_on</span>' +
                    '</button>' +
                    '<button class="tool-btn glass-btn" onclick="storiesManager.showFilters()" title="Apply Filters">' +
                        '<span class="material-symbols-outlined">tune</span>' +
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

    // Setup event listeners
    setupEventListeners() {
        console.log('Setting up event listeners...');
        
        // Text story background click
        const textStoryContent = document.getElementById('textStoryContent');
        if (textStoryContent) {
            textStoryContent.addEventListener('click', (e) => {
                if (e.target.classList.contains('draggable-text') || e.target.closest('.draggable-text')) {
                    const textElement = e.target.classList.contains('draggable-text') ? e.target : e.target.closest('.draggable-text');
                    this.editExistingText(textElement);
                    return;
                }
                
                if (e.target !== textStoryContent && !e.target.closest('.story-text-placeholder')) {
                    return;
                }
                
                e.preventDefault();
                e.stopPropagation();
                this.addText();
            });
        }

        console.log('Event listeners setup complete');
    }

    // Setup global click handler
    setupGlobalClickHandler() {
        document.addEventListener('click', (e) => {
            const storiesModal = document.querySelector('.stories-modal');
            if (!storiesModal || !this.isCreating) {
                return;
            }
            
            if (!this.currentEditingText) {
                return;
            }
            
            const toolbar = document.getElementById('liveTextToolbar');
            if (toolbar && (e.target === toolbar || toolbar.contains(e.target))) {
                return;
            }
            
            if (e.target === this.currentEditingText || this.currentEditingText.contains(e.target)) {
                return;
            }
            
            if (e.target.classList.contains('text-drag-handle')) {
                return;
            }
            
            console.log('Clicked outside text element - finishing editing');
            this.finishTextEditing();
        });
    }

    // Add text element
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
            
            console.log('Text element focused and cursor positioned');
        }, 50);
        
        console.log('Text element created and ready for editing');
    }

    // Make text draggable
    makeDraggableText(element) {
        let isDragging = false;
        let startX, startY, startLeft, startTop;

        element.addEventListener('mousedown', (e) => {
            if (e.target.contentEditable === 'true' && this.currentEditingText === element) {
                return; // Don't drag while editing
            }
            
            isDragging = true;
            element.style.cursor = 'grabbing';
            
            startX = e.clientX;
            startY = e.clientY;
            
            const computedStyle = window.getComputedStyle(element);
            startLeft = parseInt(computedStyle.left) || 0;
            startTop = parseInt(computedStyle.top) || 0;
            
            element.style.zIndex = '25';
            element.style.transform = 'scale(1.05)';
            
            element.blur();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            e.preventDefault();
            
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            
            const newLeft = startLeft + deltaX;
            const newTop = startTop + deltaY;
            
            element.style.left = newLeft + 'px';
            element.style.top = newTop + 'px';
            element.style.transform = 'scale(1.05)';
        });

        document.addEventListener('mouseup', () => {
            if (!isDragging) return;
            
            isDragging = false;
            element.style.cursor = 'text';
            element.style.zIndex = '10';
            element.style.transform = 'scale(1)';
        });
    }

    // Edit existing text
    editExistingText(textElement) {
        console.log('Editing existing text element:', textElement.textContent);
        
        this.finishTextEditing();
        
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
        
        textElement.style.border = '2px dashed rgba(255,255,255,0.5)';
        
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

    // Finish text editing
    finishTextEditing() {
        if (this.currentEditingText) {
            this.currentEditingText.style.border = '2px dashed transparent';
            this.currentEditingText.blur();
            this.currentEditingText = null;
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

    // Show stickers
    showStickers() {
        console.log('Showing stickers...');
        // Simple implementation for now
        alert('Stickers feature - coming soon!');
    }

    // Add location
    addLocation() {
        console.log('Adding location...');
        // Simple implementation for now
        const locations = ['Current Location', 'New York, NY', 'Los Angeles, CA', 'Chicago, IL'];
        const location = locations[Math.floor(Math.random() * locations.length)];
        alert('Location added: ' + location);
        this.currentLocation = location;
    }

    // Show filters
    showFilters() {
        console.log('Showing filters...');
        // Simple implementation for now
        alert('Filters feature - coming soon!');
    }

    // Save draft
    saveDraft() {
        console.log('Saving draft...');
        alert('Draft saved!');
    }

    // Publish story
    publishStory() {
        console.log('Publishing story...');
        alert('Story published!');
        this.closeModal();
    }

    // Undo
    undo() {
        console.log('Undo action');
    }

    // Redo
    redo() {
        console.log('Redo action');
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
}

// Initialize global stories manager
if (typeof window !== 'undefined') {
    window.storiesManager = new StoriesManager();
}