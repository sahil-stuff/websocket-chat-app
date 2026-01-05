/**
 * Enhanced Stories Manager with Complete Instagram/Snapchat Features
 * Includes: Media overlay editing, location, mentions, music, GIFs, advanced filters, drafts, archive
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
        
        // Add window resize listener to update toolbar position
        window.addEventListener('resize', () => {
            if (this.currentEditingText) {
                setTimeout(() => this.updateToolbarPosition(), 100);
            }
        });
    }

    // Create enhanced story modal with glassmorphism design
    async createStory() {
        if (this.isCreating) return;
        this.isCreating = true;

        const modal = this.createModal(`
            <div class="story-creator show">
                <!-- Glassmorphism Header -->
                <div class="story-header glass-header">
                    <button class="story-close glass-btn" onclick="storiesManager.closeModal()">
                        <span class="material-symbols-outlined">close</span>
                    </button>
                    <div class="story-title">Create Story</div>
                    <div class="header-actions">
                        <button class="glass-btn undo-btn" onclick="storiesManager.undo()" title="Undo" id="undoBtn" disabled>
                            <span class="material-symbols-outlined">undo</span>
                        </button>
                        <button class="glass-btn redo-btn" onclick="storiesManager.redo()" title="Redo" id="redoBtn" disabled>
                            <span class="material-symbols-outlined">redo</span>
                        </button>
                        <button class="glass-btn" onclick="storiesManager.viewDrafts()" title="Drafts">
                            <span class="material-symbols-outlined">draft</span>
                        </button>
                        <button class="glass-btn" onclick="storiesManager.toggleSettings()" title="Settings">
                            <span class="material-symbols-outlined">settings</span>
                        </button>
                    </div>
                </div>
                
                <!-- Main Content Area with Media Overlay Support -->
                <div class="story-content-wrapper">
                    <!-- Camera Preview -->
                    <video id="cameraPreview" class="story-media-display" autoplay muted playsinline style="display: none;"></video>
                    
                    <!-- Image Preview with Overlay Support -->
                    <div id="imageContainer" class="media-container" style="display: none;">
                        <img id="imagePreview" class="story-media-display">
                        <div class="media-overlay-elements">
                            <div id="textElementsContainer" class="elements-container"></div>
                            <div id="stickersContainer" class="elements-container"></div>
                            <div id="mentionsContainer" class="elements-container"></div>
                            <div id="locationContainer" class="elements-container"></div>
                        </div>
                    </div>
                    
                    <!-- Video Preview with Overlay Support -->
                    <div id="videoContainer" class="media-container" style="display: none;">
                        <video id="videoPreview" class="story-media-display" controls muted></video>
                        <div class="media-overlay-elements">
                            <div id="textElementsContainer2" class="elements-container"></div>
                            <div id="stickersContainer2" class="elements-container"></div>
                            <div id="mentionsContainer2" class="elements-container"></div>
                            <div id="locationContainer2" class="elements-container"></div>
                        </div>
                    </div>
                    
                    <!-- Text-only Story Background -->
                    <div id="textStoryContent" class="story-text-background glass-surface" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); cursor: pointer;">
                        <div class="story-text-placeholder">
                            <div class="placeholder-icon">✨</div>
                            <div class="placeholder-text">Tap to add text</div>
                            <div class="placeholder-subtitle">Add photos, videos, text, stickers & more</div>
                        </div>
                        <div id="textElementsContainer3" class="elements-container"></div>
                        <div id="stickersContainer3" class="elements-container"></div>
                    </div>
                    
                    <!-- Filter Overlay -->
                    <div id="filterOverlay" class="filter-overlay"></div>
                </div>

                <!-- Enhanced Camera Controls -->
                <div id="cameraControls" class="camera-controls glass-controls" style="display: none;">
                    <button class="camera-control-btn glass-btn" onclick="storiesManager.flipCamera()" title="Flip Camera">
                        <span class="material-symbols-outlined">flip_camera_ios</span>
                    </button>
                    <button class="camera-capture-btn" onclick="storiesManager.capturePhoto()" title="Capture">
                        <div class="capture-ring">
                            <div class="capture-inner"></div>
                        </div>
                    </button>
                    <button class="camera-control-btn glass-btn" onclick="storiesManager.toggleFlash()" title="Flash">
                        <span class="material-symbols-outlined">flash_off</span>
                    </button>
                </div>
                <!-- Enhanced Bottom Toolbar with Glassmorphism -->
                <div class="story-toolbar glass-toolbar">
                    <!-- Media Selection -->
                    <div class="toolbar-section">
                        <button class="tool-btn glass-btn" onclick="storiesManager.openCamera()" title="Take Photo/Video">
                            <span class="material-symbols-outlined">photo_camera</span>
                        </button>
                        <button class="tool-btn glass-btn" onclick="storiesManager.selectFile('image')" title="Choose from Gallery">
                            <span class="material-symbols-outlined">image</span>
                        </button>
                        <button class="tool-btn glass-btn" onclick="storiesManager.selectFile('video')" title="Choose Video">
                            <span class="material-symbols-outlined">videocam</span>
                        </button>
                    </div>
                    
                    <!-- Creative Tools -->
                    <div class="toolbar-section">
                        <button class="tool-btn glass-btn" onclick="storiesManager.addText()" title="Add Text">
                            <span class="material-symbols-outlined">title</span>
                        </button>
                        <button class="tool-btn glass-btn" onclick="storiesManager.showStickers()" title="Add Stickers & Emojis">
                            <span class="material-symbols-outlined">emoji_emotions</span>
                        </button>
                        <button class="tool-btn glass-btn" onclick="storiesManager.showGIFs()" title="Add GIFs">
                            <span class="material-symbols-outlined">gif</span>
                        </button>
                        <button class="tool-btn glass-btn" onclick="storiesManager.showDrawing()" title="Draw & Doodle">
                            <span class="material-symbols-outlined">brush</span>
                        </button>
                    </div>
                    
                    <!-- Advanced Features -->
                    <div class="toolbar-section">
                        <button class="tool-btn glass-btn" onclick="storiesManager.addLocation()" title="Add Location">
                            <span class="material-symbols-outlined">location_on</span>
                        </button>
                        <button class="tool-btn glass-btn" onclick="storiesManager.addMention()" title="Mention Friends">
                            <span class="material-symbols-outlined">alternate_email</span>
                        </button>
                        <button class="tool-btn glass-btn" onclick="storiesManager.addMusic()" title="Add Music">
                            <span class="material-symbols-outlined">music_note</span>
                        </button>
                        <button class="tool-btn glass-btn" onclick="storiesManager.startVoiceRecording()" title="Record Voice">
                            <span class="material-symbols-outlined">mic</span>
                        </button>
                    </div>
                    
                    <!-- Effects and Settings -->
                    <div class="toolbar-section">
                        <button class="tool-btn glass-btn" onclick="storiesManager.showFilters()" title="Apply Filters">
                            <span class="material-symbols-outlined">tune</span>
                        </button>
                        <button class="tool-btn glass-btn" onclick="storiesManager.showEffects()" title="Add Effects">
                            <span class="material-symbols-outlined">auto_fix_high</span>
                        </button>
                        <button class="tool-btn glass-btn" onclick="storiesManager.showSettings()" title="Story Settings">
                            <span class="material-symbols-outlined">settings</span>
                        </button>
                    </div>
                    
                    <!-- Action Buttons -->
                    <div class="action-buttons">
                        <button class="story-btn glass-btn secondary" onclick="storiesManager.closeAllPanels()" title="Close All Panels">
                            <span class="material-symbols-outlined">close_fullscreen</span>
                        </button>
                        <button class="story-btn glass-btn secondary" onclick="storiesManager.saveDraft()" title="Save Draft">
                            <span class="material-symbols-outlined">save</span>
                        </button>
                        <button class="story-btn glass-btn primary" onclick="storiesManager.publishStory()" title="Share Story">
                            <span class="material-symbols-outlined">send</span>
                            Share
                        </button>
                    </div>
                </div>
                <!-- Enhanced Text Editor Panel -->
                <div id="textEditorPanel" class="editor-panel glass-panel" style="display: none;">
                    <div class="panel-header glass-header">
                        <h3>Text Editor</h3>
                        <button class="glass-btn" onclick="storiesManager.closeTextEditor()">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>
                    <div class="panel-content">
                        <textarea id="textInput" class="glass-input" placeholder="Enter your text..." maxlength="200"></textarea>
                        
                        <!-- Instagram-style Text Fonts -->
                        <div class="text-fonts">
                            <button class="font-btn glass-btn active" data-font="classic">Classic</button>
                            <button class="font-btn glass-btn" data-font="typewriter">Typewriter</button>
                            <button class="font-btn glass-btn" data-font="strong">Strong</button>
                            <button class="font-btn glass-btn" data-font="meme">Meme</button>
                            <button class="font-btn glass-btn" data-font="elegant">Elegant</button>
                        </div>
                        
                        <!-- Text Effects -->
                        <div class="text-effects">
                            <button class="effect-btn glass-btn" data-effect="none">Normal</button>
                            <button class="effect-btn glass-btn" data-effect="outline">Outline</button>
                            <button class="effect-btn glass-btn" data-effect="shadow">Shadow</button>
                            <button class="effect-btn glass-btn" data-effect="highlight">Highlight</button>
                        </div>
                        
                        <!-- Text Alignment -->
                        <div class="text-alignment">
                            <button class="align-btn glass-btn active" data-align="center">
                                <span class="material-symbols-outlined">format_align_center</span>
                            </button>
                            <button class="align-btn glass-btn" data-align="left">
                                <span class="material-symbols-outlined">format_align_left</span>
                            </button>
                            <button class="align-btn glass-btn" data-align="right">
                                <span class="material-symbols-outlined">format_align_right</span>
                            </button>
                        </div>
                        
                        <!-- Instagram-style Color Palette -->
                        <div class="color-palette">
                            <div class="color-option active" data-color="#ffffff" style="background: #ffffff; border: 2px solid #333;"></div>
                            <div class="color-option" data-color="#000000" style="background: #000000;"></div>
                            <div class="color-option" data-color="#ff0000" style="background: #ff0000;"></div>
                            <div class="color-option" data-color="#ff6b35" style="background: #ff6b35;"></div>
                            <div class="color-option" data-color="#f7931e" style="background: #f7931e;"></div>
                            <div class="color-option" data-color="#ffff00" style="background: #ffff00;"></div>
                            <div class="color-option" data-color="#00ff00" style="background: #00ff00;"></div>
                            <div class="color-option" data-color="#00ffff" style="background: #00ffff;"></div>
                            <div class="color-option" data-color="#0000ff" style="background: #0000ff;"></div>
                            <div class="color-option" data-color="#8a2be2" style="background: #8a2be2;"></div>
                            <div class="color-option" data-color="#ff00ff" style="background: #ff00ff;"></div>
                            <div class="color-option" data-color="#ff69b4" style="background: #ff69b4;"></div>
                            <div class="color-option" data-color="#ffc0cb" style="background: #ffc0cb;"></div>
                            <div class="color-option" data-color="#dda0dd" style="background: #dda0dd;"></div>
                            <div class="color-option" data-color="#98fb98" style="background: #98fb98;"></div>
                            <div class="color-option" data-color="#87ceeb" style="background: #87ceeb;"></div>
                        </div>
                        
                        <!-- Text Size Control -->
                        <div class="text-controls">
                            <div class="control-group">
                                <button class="size-btn glass-btn" onclick="storiesManager.adjustTextSize('small')">Aa</button>
                                <button class="size-btn glass-btn active" onclick="storiesManager.adjustTextSize('medium')">Aa</button>
                                <button class="size-btn glass-btn" onclick="storiesManager.adjustTextSize('large')">Aa</button>
                            </div>
                        </div>
                        
                        <button class="apply-text-btn glass-btn primary" onclick="storiesManager.applyText()">Apply Text</button>
                    </div>
                </div>
                <!-- Enhanced Stickers Panel -->
                <div id="stickersPanel" class="editor-panel glass-panel" style="display: none;">
                    <div class="panel-header glass-header">
                        <h3>Stickers & Emojis</h3>
                        <button class="glass-btn" onclick="storiesManager.closeStickers()">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>
                    <div class="panel-content">
                        <div class="sticker-categories">
                            <button class="category-btn glass-btn active" data-category="emojis">😀 Emojis</button>
                            <button class="category-btn glass-btn" data-category="shapes">🔴 Shapes</button>
                            <button class="category-btn glass-btn" data-category="arrows">➡️ Arrows</button>
                            <button class="category-btn glass-btn" data-category="hearts">❤️ Hearts</button>
                            <button class="category-btn glass-btn" data-category="weather">🌤️ Weather</button>
                            <button class="category-btn glass-btn" data-category="food">🍕 Food</button>
                        </div>
                        <div class="stickers-grid glass-grid" id="stickersGrid"></div>
                    </div>
                </div>

                <!-- GIFs Panel -->
                <div id="gifsPanel" class="editor-panel glass-panel" style="display: none;">
                    <div class="panel-header glass-header">
                        <h3>GIFs</h3>
                        <button class="glass-btn" onclick="storiesManager.closeGIFs()">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>
                    <div class="panel-content">
                        <input type="text" id="gifSearch" class="glass-input" placeholder="Search GIFs..." onkeyup="storiesManager.searchGIFs(this.value)">
                        <div class="gifs-grid glass-grid" id="gifsGrid">
                            <div class="gif-placeholder">Search for GIFs above</div>
                        </div>
                    </div>
                </div>

                <!-- Enhanced Filters Panel -->
                <div id="filtersPanel" class="editor-panel glass-panel" style="display: none;">
                    <div class="panel-header glass-header">
                        <h3>Filters & Effects</h3>
                        <button class="glass-btn" onclick="storiesManager.closeFilters()">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>
                    <div class="panel-content">
                        <div class="filters-grid glass-grid">
                            <div class="filter-item glass-item" data-filter="none">
                                <div class="filter-preview">Original</div>
                                <span>None</span>
                            </div>
                            <div class="filter-item glass-item" data-filter="vintage">
                                <div class="filter-preview vintage">Vintage</div>
                                <span>Vintage</span>
                            </div>
                            <div class="filter-item glass-item" data-filter="bw">
                                <div class="filter-preview bw">B&W</div>
                                <span>Classic</span>
                            </div>
                            <div class="filter-item glass-item" data-filter="warm">
                                <div class="filter-preview warm">Warm</div>
                                <span>Warm</span>
                            </div>
                            <div class="filter-item glass-item" data-filter="cool">
                                <div class="filter-preview cool">Cool</div>
                                <span>Cool</span>
                            </div>
                            <div class="filter-item glass-item" data-filter="dramatic">
                                <div class="filter-preview dramatic">Drama</div>
                                <span>Dramatic</span>
                            </div>
                        </div>
                    </div>
                </div>
                <!-- Location Panel -->
                <div id="locationPanel" class="editor-panel glass-panel" style="display: none;">
                    <div class="panel-header glass-header">
                        <h3>Add Location</h3>
                        <button class="glass-btn" onclick="storiesManager.closeLocation()">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>
                    <div class="panel-content">
                        <input type="text" id="locationSearch" class="glass-input" placeholder="Search locations..." onkeyup="storiesManager.searchLocations(this.value)">
                        <div class="locations-list glass-list" id="locationsList">
                            <div class="location-item glass-item" onclick="storiesManager.selectLocation('Current Location')">
                                <span class="material-symbols-outlined">my_location</span>
                                <span>Current Location</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Mention Panel -->
                <div id="mentionPanel" class="editor-panel glass-panel" style="display: none;">
                    <div class="panel-header glass-header">
                        <h3>Mention Friends</h3>
                        <button class="glass-btn" onclick="storiesManager.closeMention()">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>
                    <div class="panel-content">
                        <input type="text" id="mentionSearch" class="glass-input" placeholder="Search friends..." onkeyup="storiesManager.searchFriends(this.value)">
                        <div class="friends-list glass-list" id="friendsList"></div>
                    </div>
                </div>

                <!-- Music Panel -->
                <div id="musicPanel" class="editor-panel glass-panel" style="display: none;">
                    <div class="panel-header glass-header">
                        <h3>Add Music</h3>
                        <button class="glass-btn" onclick="storiesManager.closeMusic()">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>
                    <div class="panel-content">
                        <input type="text" id="musicSearch" class="glass-input" placeholder="Search music..." onkeyup="storiesManager.searchMusic(this.value)">
                        <div class="music-list glass-list" id="musicList">
                            <div class="music-placeholder">Search for music above</div>
                        </div>
                    </div>
                </div>

                <!-- Drawing Panel -->
                <div id="drawingPanel" class="editor-panel glass-panel" style="display: none;">
                    <div class="panel-header glass-header">
                        <h3>Draw</h3>
                        <button class="glass-btn" onclick="storiesManager.closeDrawing()">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>
                    <div class="panel-content">
                        <canvas id="drawingCanvas" class="drawing-canvas"></canvas>
                        <div class="drawing-tools">
                            <div class="tool-group">
                                <button class="draw-tool glass-btn active" data-tool="pen">
                                    <span class="material-symbols-outlined">edit</span>
                                </button>
                                <button class="draw-tool glass-btn" data-tool="highlighter">
                                    <span class="material-symbols-outlined">highlight</span>
                                </button>
                                <button class="draw-tool glass-btn" data-tool="eraser">
                                    <span class="material-symbols-outlined">auto_fix_off</span>
                                </button>
                            </div>
                            <div class="color-tools">
                                <div class="draw-color active" data-color="#ffffff" style="background: #ffffff;"></div>
                                <div class="draw-color" data-color="#000000" style="background: #000000;"></div>
                                <div class="draw-color" data-color="#ff0000" style="background: #ff0000;"></div>
                                <div class="draw-color" data-color="#00ff00" style="background: #00ff00;"></div>
                                <div class="draw-color" data-color="#0000ff" style="background: #0000ff;"></div>
                                <div class="draw-color" data-color="#ffff00" style="background: #ffff00;"></div>
                            </div>
                            <div class="size-tools">
                                <button class="size-tool glass-btn" data-size="2">S</button>
                                <button class="size-tool glass-btn active" data-size="5">M</button>
                                <button class="size-tool glass-btn" data-size="10">L</button>
                            </div>
                            <button class="clear-canvas glass-btn" onclick="storiesManager.clearCanvas()">Clear</button>
                        </div>
                    </div>
                </div>

                <!-- Voice Recording Panel -->
                <div id="voicePanel" class="editor-panel glass-panel" style="display: none;">
                    <div class="panel-header glass-header">
                        <h3>Voice Recording</h3>
                        <button class="glass-btn" onclick="storiesManager.closeVoiceRecording()">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>
                    <div class="panel-content">
                        <div class="voice-recorder">
                            <div class="recording-status" id="recordingStatus">
                                <span class="material-symbols-outlined">mic</span>
                                <span>Tap to start recording</span>
                            </div>
                            <button class="record-btn glass-btn" id="recordBtn" onclick="storiesManager.toggleRecording()">
                                <span class="material-symbols-outlined">mic</span>
                            </button>
                            <div class="recording-time" id="recordingTime">00:00</div>
                            <audio id="audioPlayback" controls style="display: none;"></audio>
                        </div>
                    </div>
                </div>

                <!-- Settings Panel -->
                <div id="settingsPanel" class="editor-panel glass-panel" style="display: none;">
                    <div class="panel-header glass-header">
                        <h3>Story Settings</h3>
                        <button class="glass-btn" onclick="storiesManager.closeSettings()">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>
                    <div class="panel-content">
                        <div class="settings-options">
                            <div class="setting-item">
                                <span>Story Privacy</span>
                                <select class="glass-select" id="storyPrivacy">
                                    <option value="public">Everyone</option>
                                    <option value="friends">Friends Only</option>
                                    <option value="close_friends">Close Friends</option>
                                </select>
                            </div>
                            <div class="setting-item">
                                <span>Allow Replies</span>
                                <label class="toggle">
                                    <input type="checkbox" id="allowReplies" checked>
                                    <span class="slider"></span>
                                </label>
                            </div>
                            <div class="setting-item">
                                <span>Show Views</span>
                                <label class="toggle">
                                    <input type="checkbox" id="showViews" checked>
                                    <span class="slider"></span>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Drafts Panel -->
                <div id="draftsPanel" class="editor-panel glass-panel" style="display: none;">
                    <div class="panel-header glass-header">
                        <h3>Drafts</h3>
                        <button class="glass-btn" onclick="storiesManager.closeDrafts()">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>
                    <div class="panel-content">
                        <div class="drafts-grid glass-grid" id="draftsGrid"></div>
                    </div>
                </div>

                <!-- Hidden file inputs -->
                <input type="file" id="imageInput" class="file-input" accept="image/*" onchange="storiesManager.handleFileSelect(event, 'image')">
                <input type="file" id="videoInput" class="file-input" accept="video/*" onchange="storiesManager.handleFileSelect(event, 'video')">
            </div>
        `);

        document.body.appendChild(modal);
        
        // Wait for DOM to be ready, then setup event listeners
        setTimeout(() => {
            this.setupEventListeners();
            this.setupGlobalClickHandler();
        }, 100);
    }
    // Setup event listeners for interactive elements
    setupEventListeners() {
        console.log('Setting up enhanced event listeners...');
        
        // Font selection events
        document.querySelectorAll('.font-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.font-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });

        // Text effect events
        document.querySelectorAll('.effect-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.effect-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });

        // Text alignment events
        document.querySelectorAll('.align-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.align-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });

        // Color palette events
        document.querySelectorAll('.color-option').forEach(option => {
            option.addEventListener('click', (e) => {
                document.querySelectorAll('.color-option').forEach(o => o.classList.remove('active'));
                e.target.classList.add('active');
            });
        });

        // Size button events
        document.querySelectorAll('.size-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });

        // Sticker category events
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.loadStickerCategory(e.target.dataset.category);
            });
        });

        // Initial sticker load
        this.loadStickerCategory('emojis');

        // Filter selection events
        document.querySelectorAll('.filter-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const filterName = e.currentTarget.dataset.filter;
                this.applyFilter(filterName);
            });
        });

        // Drawing tool events
        document.querySelectorAll('.draw-tool').forEach(tool => {
            tool.addEventListener('click', (e) => {
                document.querySelectorAll('.draw-tool').forEach(t => t.classList.remove('active'));
                e.target.classList.add('active');
                this.setDrawingTool(e.target.dataset.tool);
            });
        });

        // Drawing color events
        document.querySelectorAll('.draw-color').forEach(color => {
            color.addEventListener('click', (e) => {
                document.querySelectorAll('.draw-color').forEach(c => c.classList.remove('active'));
                e.target.classList.add('active');
                this.setDrawingColor(e.target.dataset.color);
            });
        });

        // Drawing size events
        document.querySelectorAll('.size-tool').forEach(size => {
            size.addEventListener('click', (e) => {
                document.querySelectorAll('.size-tool').forEach(s => s.classList.remove('active'));
                e.target.classList.add('active');
                this.setDrawingSize(e.target.dataset.size);
            });
        });

        // Text story background click - make it clickable
        const textStoryContent = document.getElementById('textStoryContent');
        if (textStoryContent) {
            textStoryContent.addEventListener('click', (e) => {
                // Check if we clicked on an existing text element
                if (e.target.classList.contains('draggable-text') || e.target.closest('.draggable-text')) {
                    // Clicked on existing text - re-edit it
                    const textElement = e.target.classList.contains('draggable-text') ? e.target : e.target.closest('.draggable-text');
                    this.editExistingText(textElement);
                    return;
                }
                
                // Check if we clicked on any other element (sticker, etc.)
                if (e.target !== textStoryContent && !e.target.closest('.story-text-placeholder')) {
                    return; // Don't create new text if clicking on other elements
                }
                
                // Only create new text if clicking on empty space or placeholder
                console.log('Clicked on empty space or placeholder - creating new text');
                
                // Prevent any default behavior
                e.preventDefault();
                e.stopPropagation();
                
                // Create new text with improved focus handling
                this.addText();
            });
            
            // Add hover effect
            textStoryContent.addEventListener('mouseenter', () => {
                textStoryContent.style.transform = 'scale(1.02)';
                textStoryContent.style.transition = 'transform 0.2s ease';
            });
            
            textStoryContent.addEventListener('mouseleave', () => {
                textStoryContent.style.transform = 'scale(1)';
            });
        }

        // Make toolbar buttons more responsive
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Add visual feedback
                btn.style.transform = 'scale(0.95)';
                setTimeout(() => {
                    btn.style.transform = 'scale(1)';
                }, 150);
            });
        });

        // Enhanced event listeners setup
        this.setupEnhancedEventListeners();

        console.log('Enhanced event listeners setup complete');
    }

    // Setup enhanced event listeners with panel management
    setupEnhancedEventListeners() {
        // Global ESC key handler to close any open panel
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllPanels();
            }
        });

        // Click outside panels to close them
        document.addEventListener('click', (e) => {
            // Only handle clicks within the stories modal
            const storiesModal = document.querySelector('.stories-modal');
            if (!storiesModal || !this.isCreating) {
                return;
            }

            // Check if click is outside any open panel
            const openPanels = document.querySelectorAll('.editor-panel[style*="block"]');
            let clickedInsidePanel = false;
            
            openPanels.forEach(panel => {
                if (panel.contains(e.target)) {
                    clickedInsidePanel = true;
                }
            });

            // Check if clicked on a toolbar button (don't close in that case)
            const clickedOnToolbar = e.target.closest('.tool-btn') || e.target.closest('.story-toolbar');
            
            if (!clickedInsidePanel && !clickedOnToolbar && openPanels.length > 0) {
                this.closeAllPanels();
            }
        });
    }

    // Setup global click handler to finish text editing when clicking outside
    setupGlobalClickHandler() {
        document.addEventListener('click', (e) => {
            // Only handle clicks within the stories modal
            const storiesModal = document.querySelector('.stories-modal');
            if (!storiesModal || !this.isCreating) {
                return;
            }
            
            // Check if we have an active text being edited
            if (!this.currentEditingText) {
                return;
            }
            
            // Check if the click was on the toolbar or its children
            const toolbar = document.getElementById('liveTextToolbar');
            if (toolbar && (e.target === toolbar || toolbar.contains(e.target))) {
                return; // Don't finish editing if clicking on toolbar
            }
            
            // Check if the click was on the current text element being edited
            if (e.target === this.currentEditingText || this.currentEditingText.contains(e.target)) {
                return; // Don't finish editing if clicking on the text itself
            }
            
            // Check if the click was on a drag handle
            if (e.target.classList.contains('text-drag-handle')) {
                return;
            }
            
            // If we get here, user clicked outside - finish text editing
            console.log('Clicked outside text element - finishing editing');
            this.finishTextEditing();
        });
    }
    // Open camera with enhanced controls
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
            
            // Hide other previews
            document.getElementById('imageContainer').style.display = 'none';
            document.getElementById('videoContainer').style.display = 'none';
            document.getElementById('textStoryContent').style.display = 'none';
            
            // Show camera controls
            const cameraControls = document.getElementById('cameraControls');
            if (cameraControls) {
                cameraControls.style.display = 'flex';
            }
            
        } catch (error) {
            console.error('Camera access denied:', error);
            alert('Camera access is required to take photos. Please allow camera access and try again.');
        }
    }

    // Flip camera between front and back
    async flipCamera() {
        if (!this.mediaStream) return;

        // Stop current stream
        this.mediaStream.getTracks().forEach(track => track.stop());

        // Toggle facing mode
        this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';

        try {
            // Start new stream with flipped camera
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: this.facingMode }, 
                audio: false 
            });
            
            this.mediaStream = stream;
            const video = document.getElementById('cameraPreview');
            video.srcObject = stream;
        } catch (error) {
            console.error('Failed to flip camera:', error);
            // Fallback to original camera
            this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
            this.openCamera();
        }
    }

    // Toggle flash
    toggleFlash() {
        const flashBtn = document.querySelector('.camera-control-btn span');
        if (flashBtn) {
            const isFlashOn = flashBtn.textContent === 'flash_on';
            
            if (isFlashOn) {
                flashBtn.textContent = 'flash_off';
            } else {
                flashBtn.textContent = 'flash_on';
            }
        }
    }

    // Capture photo from camera
    capturePhoto() {
        const video = document.getElementById('cameraPreview');
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0);
        
        // Convert to blob
        canvas.toBlob((blob) => {
            this.currentMedia = {
                type: 'image',
                blob: blob,
                url: URL.createObjectURL(blob)
            };
            
            // Show captured image in container
            const container = document.getElementById('imageContainer');
            const img = document.getElementById('imagePreview');
            img.src = this.currentMedia.url;
            container.style.display = 'block';
            
            // Hide camera and controls
            video.style.display = 'none';
            const cameraControls = document.getElementById('cameraControls');
            if (cameraControls) {
                cameraControls.style.display = 'none';
            }
            
            // Stop camera stream
            if (this.mediaStream) {
                this.mediaStream.getTracks().forEach(track => track.stop());
                this.mediaStream = null;
            }
        }, 'image/jpeg', 0.8);
    }
    // Select file (image or video)
    selectFile(type) {
        const input = document.getElementById(type === 'image' ? 'imageInput' : 'videoInput');
        input.click();
    }

    // Handle file selection with overlay support
    handleFileSelect(event, type) {
        const file = event.target.files[0];
        if (!file) return;

        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
            alert('File size must be less than 10MB');
            return;
        }

        this.currentMedia = {
            type: type,
            file: file,
            url: URL.createObjectURL(file)
        };

        // Show preview in container with overlay support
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

        // Hide camera and text content
        document.getElementById('cameraPreview').style.display = 'none';
        document.getElementById('textStoryContent').style.display = 'none';
        
        // Stop camera if active
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(track => track.stop());
            this.mediaStream = null;
        }
    }

    // Add text element with real-time editing (Fixed version)
    addText() {
        // Create text element immediately on the story
        const textElement = document.createElement('div');
        textElement.className = 'draggable-text instagram-text live-text';
        textElement.contentEditable = true;
        textElement.textContent = ''; // Start with empty text, not placeholder
        
        // Default styling with proper text wrapping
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

        // Add to appropriate container
        const container = this.getActiveTextContainer();
        container.appendChild(textElement);

        // Add to tracking array
        this.textElements.push({
            element: textElement,
            text: '',
            font: 'classic',
            effect: 'none',
            color: '#ffffff',
            align: 'center',
            size: 'medium'
        });

        // Setup all event listeners first
        this.setupLiveTextEditing(textElement);
        
        // Make draggable (but only when not editing)
        this.makeDraggableText(textElement);
        
        // Show live editing toolbar immediately
        this.showLiveTextToolbar(textElement);
        this.currentEditingText = textElement;

        // Focus and position cursor with proper timing
        setTimeout(() => {
            textElement.focus();
            
            // Ensure cursor is positioned at the beginning of the text element
            if (window.getSelection) {
                const selection = window.getSelection();
                const range = document.createRange();
                range.setStart(textElement, 0);
                range.collapse(true);
                selection.removeAllRanges();
                selection.addRange(range);
            }
            
            // Force focus if needed
            if (document.activeElement !== textElement) {
                textElement.focus();
            }
            
            console.log('Text element focused and cursor positioned');
        }, 50);
        
        // Add to undo history
        this.addToHistory('add_text', { element: textElement });
        
        console.log('Text element created and ready for immediate editing');
    }

    // Select all text in element
    selectAllText(element) {
        if (window.getSelection) {
            const selection = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents(element);
            selection.removeAllRanges();
            selection.addRange(range);
        }
    }

    // Enhanced draggable specifically for text elements
    makeDraggableText(element) {
        let isDragging = false;
        let startX, startY, startLeft, startTop;
        let dragHandle = null;

        // Create drag handle
        const createDragHandle = () => {
            if (dragHandle) return;
            
            dragHandle = document.createElement('div');
            dragHandle.className = 'text-drag-handle';
            dragHandle.innerHTML = '⋮⋮';
            dragHandle.style.cssText = `
                position: absolute;
                top: -15px;
                right: -15px;
                width: 30px;
                height: 30px;
                background: rgba(255,255,255,0.9);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: move;
                font-size: 12px;
                color: #333;
                z-index: 25;
                box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                opacity: 0;
                transition: opacity 0.3s ease;
                pointer-events: all;
            `;
            
            element.appendChild(dragHandle);
            
            // Drag handle events
            dragHandle.addEventListener('mousedown', startDrag);
            dragHandle.addEventListener('touchstart', startDrag, { passive: false });
        };

        // Show drag handle on hover but NOT when actively editing
        element.addEventListener('mouseenter', () => {
            // Only show drag handle if not currently editing
            if (this.currentEditingText !== element) {
                createDragHandle();
                if (dragHandle) dragHandle.style.opacity = '1';
            }
        });

        element.addEventListener('mouseleave', () => {
            if (dragHandle && !isDragging) {
                dragHandle.style.opacity = '0';
            }
        });

        // Hide drag handle when element is focused for editing
        element.addEventListener('focus', () => {
            if (dragHandle) {
                dragHandle.style.opacity = '0';
                dragHandle.style.pointerEvents = 'none';
            }
        });

        // Show drag handle when element loses focus (finished editing)
        element.addEventListener('blur', () => {
            if (dragHandle && !isDragging && this.currentEditingText !== element) {
                setTimeout(() => {
                    if (dragHandle) {
                        dragHandle.style.pointerEvents = 'all';
                    }
                }, 100);
            }
        });

        const startDrag = (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            isDragging = true;
            element.style.cursor = 'grabbing';
            
            const clientX = e.clientX || (e.touches && e.touches[0].clientX);
            const clientY = e.clientY || (e.touches && e.touches[0].clientY);
            
            startX = clientX;
            startY = clientY;
            
            // Get current position
            const computedStyle = window.getComputedStyle(element);
            startLeft = parseInt(computedStyle.left) || 0;
            startTop = parseInt(computedStyle.top) || 0;
            
            element.style.zIndex = '25';
            element.style.transform = 'scale(1.05)';
            element.style.boxShadow = '0 8px 25px rgba(0,0,0,0.4)';
            
            // Blur the text to prevent editing while dragging
            element.blur();
            
            console.log('Drag started:', { startX, startY, startLeft, startTop });
        };

        const drag = (e) => {
            if (!isDragging) return;
            e.preventDefault();
            
            const clientX = e.clientX || (e.touches && e.touches[0].clientX);
            const clientY = e.clientY || (e.touches && e.touches[0].clientY);
            
            const deltaX = clientX - startX;
            const deltaY = clientY - startY;
            
            const newLeft = startLeft + deltaX;
            const newTop = startTop + deltaY;
            
            // Apply new position
            element.style.left = newLeft + 'px';
            element.style.top = newTop + 'px';
            element.style.transform = 'scale(1.05)';
            
            console.log('Dragging to:', { newLeft, newTop });
        };

        const endDrag = () => {
            if (!isDragging) return;
            
            isDragging = false;
            element.style.cursor = 'text';
            element.style.zIndex = '10';
            element.style.transform = 'scale(1)';
            element.style.boxShadow = 'none';
            
            if (dragHandle) {
                dragHandle.style.opacity = '0';
            }
            
            // Update toolbar position if this is the current editing text
            if (element === this.currentEditingText) {
                setTimeout(() => this.updateToolbarPosition(), 100);
            }
            
            console.log('Drag ended');
        };

        // Global drag events
        document.addEventListener('mousemove', drag);
        document.addEventListener('mouseup', endDrag);
        document.addEventListener('touchmove', drag, { passive: false });
        document.addEventListener('touchend', endDrag);
    }

    // Show live text editing toolbar (Enhanced)
    showLiveTextToolbar(textElement) {
        // Remove any existing toolbar
        const existingToolbar = document.getElementById('liveTextToolbar');
        if (existingToolbar) {
            existingToolbar.remove();
        }

        // Create floating toolbar that stays visible
        const toolbar = document.createElement('div');
        toolbar.id = 'liveTextToolbar';
        toolbar.className = 'live-text-toolbar glass-panel';
        toolbar.innerHTML = `
            <div class="toolbar-row">
                <!-- Font Selection -->
                <div class="font-selector">
                    <button class="font-btn glass-btn active" data-font="classic" title="Classic">Aa</button>
                    <button class="font-btn glass-btn" data-font="typewriter" title="Typewriter">Tt</button>
                    <button class="font-btn glass-btn" data-font="strong" title="Strong"><strong>Aa</strong></button>
                    <button class="font-btn glass-btn" data-font="meme" title="Meme">MM</button>
                    <button class="font-btn glass-btn" data-font="elegant" title="Elegant"><em>Aa</em></button>
                </div>
            </div>
            
            <div class="toolbar-row">
                <!-- Text Effects -->
                <div class="effect-selector">
                    <button class="effect-btn glass-btn active" data-effect="none" title="Normal">Normal</button>
                    <button class="effect-btn glass-btn" data-effect="outline" title="Outline">Outline</button>
                    <button class="effect-btn glass-btn" data-effect="shadow" title="Shadow">Shadow</button>
                    <button class="effect-btn glass-btn" data-effect="highlight" title="Highlight">Highlight</button>
                </div>
            </div>
            
            <div class="toolbar-row">
                <!-- Color Palette -->
                <div class="color-selector">
                    <div class="color-option active" data-color="#ffffff" style="background: #ffffff; border: 2px solid #333;" title="White"></div>
                    <div class="color-option" data-color="#000000" style="background: #000000;" title="Black"></div>
                    <div class="color-option" data-color="#ff0000" style="background: #ff0000;" title="Red"></div>
                    <div class="color-option" data-color="#00ff00" style="background: #00ff00;" title="Green"></div>
                    <div class="color-option" data-color="#0000ff" style="background: #0000ff;" title="Blue"></div>
                    <div class="color-option" data-color="#ffff00" style="background: #ffff00;" title="Yellow"></div>
                    <div class="color-option" data-color="#ff00ff" style="background: #ff00ff;" title="Magenta"></div>
                    <div class="color-option" data-color="#00ffff" style="background: #00ffff;" title="Cyan"></div>
                </div>
            </div>
            
            <div class="toolbar-row">
                <!-- Size and Alignment -->
                <div class="size-align-group">
                    <div class="size-selector">
                        <button class="size-btn glass-btn" data-size="small" title="Small">A</button>
                        <button class="size-btn glass-btn active" data-size="medium" title="Medium">A</button>
                        <button class="size-btn glass-btn" data-size="large" title="Large">A</button>
                    </div>
                    
                    <div class="alignment-selector">
                        <button class="align-btn glass-btn" data-align="left" title="Left">
                            <span class="material-symbols-outlined">format_align_left</span>
                        </button>
                        <button class="align-btn glass-btn active" data-align="center" title="Center">
                            <span class="material-symbols-outlined">format_align_center</span>
                        </button>
                        <button class="align-btn glass-btn" data-align="right" title="Right">
                            <span class="material-symbols-outlined">format_align_right</span>
                        </button>
                    </div>
                </div>
            </div>
            
            <div class="toolbar-row">
                <!-- Action Buttons -->
                <div class="action-buttons">
                    <button class="cancel-btn glass-btn secondary" onclick="storiesManager.cancelTextEditing()" title="Cancel">
                        <span class="material-symbols-outlined">close</span>
                    </button>
                    <button class="done-btn glass-btn primary" onclick="storiesManager.finishTextEditing()" title="Done">
                        <span class="material-symbols-outlined">check</span>
                        Done
                    </button>
                    <button class="delete-btn glass-btn danger" onclick="storiesManager.deleteCurrentText()" title="Delete Text">
                        <span class="material-symbols-outlined">delete</span>
                    </button>
                </div>
            </div>
        `;

        // Position toolbar at bottom with better positioning
        toolbar.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 1000;
            max-width: 95vw;
            max-height: 40vh;
            overflow-y: auto;
        `;

        document.body.appendChild(toolbar);

        // Store reference to current text element
        this.currentEditingText = textElement;

        // Setup toolbar event listeners
        this.setupLiveToolbarEvents(textElement);
    }

    // Setup live text editing events (Enhanced)
    setupLiveTextEditing(textElement) {
        // Handle text changes with auto-resize
        textElement.addEventListener('input', () => {
            // Update tracking array
            const textData = this.textElements.find(item => item.element === textElement);
            if (textData) {
                textData.text = textElement.textContent;
            }
            
            // Auto-resize text container
            this.autoResizeText(textElement);
        });

        // Handle focus/blur with improved cursor management
        textElement.addEventListener('focus', () => {
            textElement.style.border = '2px dashed rgba(255,255,255,0.5)';
            textElement.style.cursor = 'text';
            
            // Ensure cursor is visible and positioned correctly
            setTimeout(() => {
                if (textElement.textContent === '') {
                    // For empty text, position cursor at the beginning
                    if (window.getSelection) {
                        const selection = window.getSelection();
                        const range = document.createRange();
                        range.setStart(textElement, 0);
                        range.collapse(true);
                        selection.removeAllRanges();
                        selection.addRange(range);
                    }
                }
            }, 10);
            
            // Show toolbar if not already visible for this element
            if (this.currentEditingText !== textElement) {
                this.editExistingText(textElement);
            }
        });

        textElement.addEventListener('blur', () => {
            // Don't hide border immediately - let finishTextEditing handle it
            textElement.style.cursor = 'move';
        });

        // Handle click to ensure proper cursor positioning
        textElement.addEventListener('click', (e) => {
            e.stopPropagation();
            
            // Ensure the element is focused and cursor is positioned
            if (document.activeElement !== textElement) {
                textElement.focus();
            }
            
            // If text is empty, position cursor at the beginning
            if (textElement.textContent === '') {
                setTimeout(() => {
                    if (window.getSelection) {
                        const selection = window.getSelection();
                        const range = document.createRange();
                        range.setStart(textElement, 0);
                        range.collapse(true);
                        selection.removeAllRanges();
                        selection.addRange(range);
                    }
                }, 10);
            }
        });

        // Handle empty text
        textElement.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && textElement.textContent.length <= 1) {
                e.preventDefault();
                this.deleteCurrentText();
            }
            
            // Handle Enter key for line breaks
            if (e.key === 'Enter') {
                // Allow line breaks but auto-resize
                setTimeout(() => this.autoResizeText(textElement), 10);
            }
            
            // Handle Escape key to finish editing
            if (e.key === 'Escape') {
                this.finishTextEditing();
            }
        });

        // Handle clicks on the text element itself
        textElement.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent event bubbling
            console.log('Clicked on text element - editing');
            this.editExistingText(textElement);
        });

        // Prevent dragging while editing
        textElement.addEventListener('mousedown', (e) => {
            if (textElement === document.activeElement) {
                e.stopPropagation();
            }
        });
    }

    // Auto-resize text element based on content
    autoResizeText(textElement) {
        // Create a temporary element to measure text
        const temp = document.createElement('div');
        temp.style.cssText = `
            position: absolute;
            visibility: hidden;
            white-space: pre-wrap;
            word-wrap: break-word;
            word-break: break-word;
            font-family: ${textElement.style.fontFamily};
            font-size: ${textElement.style.fontSize};
            font-weight: ${textElement.style.fontWeight};
            line-height: ${textElement.style.lineHeight};
            padding: ${textElement.style.padding};
            max-width: 280px;
            min-width: 100px;
        `;
        temp.textContent = textElement.textContent || 'A';
        
        document.body.appendChild(temp);
        
        // Get measured dimensions
        const width = Math.min(temp.offsetWidth, 280);
        const height = temp.offsetHeight;
        
        // Apply dimensions
        textElement.style.width = width + 'px';
        textElement.style.height = 'auto';
        textElement.style.minHeight = height + 'px';
        
        // Clean up
        document.body.removeChild(temp);
    }

    // Show live text editing toolbar
    showLiveTextToolbar(textElement) {
        // Only show toolbar if we're in stories creation mode
        if (!this.isCreating || !document.querySelector('.stories-modal')) {
            return;
        }
        
        // Remove any existing toolbar
        const existingToolbar = document.getElementById('liveTextToolbar');
        if (existingToolbar) {
            existingToolbar.remove();
        }

        // Create floating toolbar
        const toolbar = document.createElement('div');
        toolbar.id = 'liveTextToolbar';
        toolbar.className = 'live-text-toolbar glass-panel';
        toolbar.innerHTML = `
            <div class="toolbar-section">
                <!-- Font Selection -->
                <div class="font-selector">
                    <button class="font-btn glass-btn active" data-font="classic">Classic</button>
                    <button class="font-btn glass-btn" data-font="typewriter">Typewriter</button>
                    <button class="font-btn glass-btn" data-font="strong">Strong</button>
                    <button class="font-btn glass-btn" data-font="meme">Meme</button>
                    <button class="font-btn glass-btn" data-font="elegant">Elegant</button>
                </div>
            </div>
            
            <div class="toolbar-section">
                <!-- Text Effects -->
                <div class="effect-selector">
                    <button class="effect-btn glass-btn active" data-effect="none">Normal</button>
                    <button class="effect-btn glass-btn" data-effect="outline">Outline</button>
                    <button class="effect-btn glass-btn" data-effect="shadow">Shadow</button>
                    <button class="effect-btn glass-btn" data-effect="highlight">Highlight</button>
                </div>
            </div>
            
            <div class="toolbar-section">
                <!-- Text Alignment -->
                <div class="alignment-selector">
                    <button class="align-btn glass-btn active" data-align="center">
                        <span class="material-symbols-outlined">format_align_center</span>
                    </button>
                    <button class="align-btn glass-btn" data-align="left">
                        <span class="material-symbols-outlined">format_align_left</span>
                    </button>
                    <button class="align-btn glass-btn" data-align="right">
                        <span class="material-symbols-outlined">format_align_right</span>
                    </button>
                </div>
            </div>
            
            <div class="toolbar-section">
                <!-- Color Palette -->
                <div class="color-selector">
                    <div class="color-option active" data-color="#ffffff" style="background: #ffffff; border: 2px solid #333;"></div>
                    <div class="color-option" data-color="#000000" style="background: #000000;"></div>
                    <div class="color-option" data-color="#ff0000" style="background: #ff0000;"></div>
                    <div class="color-option" data-color="#00ff00" style="background: #00ff00;"></div>
                    <div class="color-option" data-color="#0000ff" style="background: #0000ff;"></div>
                    <div class="color-option" data-color="#ffff00" style="background: #ffff00;"></div>
                    <div class="color-option" data-color="#ff00ff" style="background: #ff00ff;"></div>
                    <div class="color-option" data-color="#00ffff" style="background: #00ffff;"></div>
                </div>
            </div>
            
            <div class="toolbar-section">
                <!-- Size Controls -->
                <div class="size-selector">
                    <button class="size-btn glass-btn" data-size="small">Aa</button>
                    <button class="size-btn glass-btn active" data-size="medium">Aa</button>
                    <button class="size-btn glass-btn" data-size="large">Aa</button>
                </div>
            </div>
            
            <div class="toolbar-section">
                <!-- Action Buttons -->
                <button class="done-btn glass-btn primary" onclick="storiesManager.finishTextEditing()">Done</button>
                <button class="delete-btn glass-btn danger" onclick="storiesManager.deleteCurrentText()">Delete</button>
            </div>
        `;

        // Position toolbar dynamically near the text element
        this.positionToolbarNearText(toolbar, textElement);

        document.body.appendChild(toolbar);

        // Store reference to current text element
        this.currentEditingText = textElement;

        // Setup toolbar event listeners
        this.setupLiveToolbarEvents(textElement);
    }

    // Setup live toolbar events
    setupLiveToolbarEvents(textElement) {
        // Font selection
        document.querySelectorAll('#liveTextToolbar .font-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('#liveTextToolbar .font-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.applyLiveTextFont(textElement, e.target.dataset.font);
            });
        });

        // Effect selection
        document.querySelectorAll('#liveTextToolbar .effect-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('#liveTextToolbar .effect-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.applyLiveTextEffect(textElement, e.target.dataset.effect);
            });
        });

        // Alignment selection
        document.querySelectorAll('#liveTextToolbar .align-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('#liveTextToolbar .align-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.applyLiveTextAlign(textElement, e.target.dataset.align);
            });
        });

        // Color selection
        document.querySelectorAll('#liveTextToolbar .color-option').forEach(option => {
            option.addEventListener('click', (e) => {
                document.querySelectorAll('#liveTextToolbar .color-option').forEach(o => o.classList.remove('active'));
                e.target.classList.add('active');
                this.applyLiveTextColor(textElement, e.target.dataset.color);
            });
        });

        // Size selection
        document.querySelectorAll('#liveTextToolbar .size-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('#liveTextToolbar .size-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.applyLiveTextSize(textElement, e.target.dataset.size);
            });
        });
    }

    // Apply live text formatting
    applyLiveTextFont(textElement, font) {
        let fontFamily = '"Helvetica Neue", Arial, sans-serif';
        switch(font) {
            case 'typewriter':
                fontFamily = '"Courier New", monospace';
                break;
            case 'strong':
                fontFamily = '"Arial Black", sans-serif';
                break;
            case 'meme':
                fontFamily = '"Impact", sans-serif';
                break;
            case 'elegant':
                fontFamily = '"Georgia", serif';
                break;
        }
        textElement.style.fontFamily = fontFamily;
        
        // Update tracking data
        const textData = this.textElements.find(item => item.element === textElement);
        if (textData) textData.font = font;
    }

    applyLiveTextEffect(textElement, effect) {
        // Reset effects
        textElement.style.webkitTextStroke = '';
        textElement.style.textShadow = '1px 1px 2px rgba(0,0,0,0.5)';
        textElement.style.background = 'transparent';
        textElement.style.padding = '8px 12px';

        switch(effect) {
            case 'outline':
                textElement.style.webkitTextStroke = '2px black';
                textElement.style.textShadow = 'none';
                break;
            case 'shadow':
                textElement.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
                break;
            case 'highlight':
                textElement.style.background = 'rgba(0,0,0,0.6)';
                textElement.style.padding = '12px 16px';
                break;
        }
        
        // Update tracking data
        const textData = this.textElements.find(item => item.element === textElement);
        if (textData) textData.effect = effect;
    }

    applyLiveTextAlign(textElement, align) {
        textElement.style.textAlign = align;
        
        // Update tracking data
        const textData = this.textElements.find(item => item.element === textElement);
        if (textData) textData.align = align;
    }

    applyLiveTextColor(textElement, color) {
        textElement.style.color = color;
        
        // Update tracking data
        const textData = this.textElements.find(item => item.element === textElement);
        if (textData) textData.color = color;
    }

    applyLiveTextSize(textElement, size) {
        let fontSize = '32px';
        switch(size) {
            case 'small':
                fontSize = '24px';
                break;
            case 'medium':
                fontSize = '32px';
                break;
            case 'large':
                fontSize = '48px';
                break;
        }
        textElement.style.fontSize = fontSize;
        
        // Update tracking data
        const textData = this.textElements.find(item => item.element === textElement);
        if (textData) textData.size = size;
    }

    // Finish text editing
    finishTextEditing() {
        const toolbar = document.getElementById('liveTextToolbar');
        if (toolbar) {
            toolbar.remove();
        }
        
        if (this.currentEditingText) {
            this.currentEditingText.style.border = '2px dashed transparent';
            this.currentEditingText.blur();
            
            // Ensure drag handle is created and will show on hover
            this.ensureDragHandle(this.currentEditingText);
            
            // Add to undo history
            this.addToHistory('finish_edit', { 
                element: this.currentEditingText,
                text: this.currentEditingText.textContent 
            });
            
            this.currentEditingText = null;
        }
        
        console.log('Text editing finished and toolbar removed');
    }

    // Cancel text editing (remove text if empty)
    cancelTextEditing() {
        if (this.currentEditingText) {
            // If text is empty or only whitespace, delete the element
            if (!this.currentEditingText.textContent.trim()) {
                this.deleteCurrentText();
            } else {
                // Otherwise just finish editing
                this.finishTextEditing();
            }
        }
    }

    // Ensure drag handle exists for text element
    ensureDragHandle(textElement) {
        // Check if drag handle already exists
        let dragHandle = textElement.querySelector('.text-drag-handle');
        
        if (!dragHandle) {
            dragHandle = document.createElement('div');
            dragHandle.className = 'text-drag-handle';
            dragHandle.innerHTML = '⋮⋮';
            dragHandle.style.cssText = `
                position: absolute;
                top: -15px;
                right: -15px;
                width: 30px;
                height: 30px;
                background: rgba(255,255,255,0.9);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: move;
                font-size: 12px;
                color: #333;
                z-index: 25;
                box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                opacity: 0;
                transition: opacity 0.3s ease;
                user-select: none;
                pointer-events: all;
            `;
            
            textElement.appendChild(dragHandle);
            
            // Add drag functionality to the handle
            this.setupDragHandle(dragHandle, textElement);
        }
        
        // Only show drag handle if not currently editing this text
        if (this.currentEditingText !== textElement) {
            setTimeout(() => {
                if (dragHandle) {
                    dragHandle.style.opacity = '1';
                    setTimeout(() => {
                        if (dragHandle && this.currentEditingText !== textElement) {
                            dragHandle.style.opacity = '0';
                        }
                    }, 2000);
                }
            }, 100);
        }
    }

    // Setup drag handle functionality
    setupDragHandle(dragHandle, textElement) {
        let isDragging = false;
        let startX, startY, startLeft, startTop;

        const startDrag = (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            isDragging = true;
            textElement.style.cursor = 'grabbing';
            
            const clientX = e.clientX || (e.touches && e.touches[0].clientX);
            const clientY = e.clientY || (e.touches && e.touches[0].clientY);
            
            startX = clientX;
            startY = clientY;
            
            // Get current position
            const computedStyle = window.getComputedStyle(textElement);
            startLeft = parseInt(computedStyle.left) || 0;
            startTop = parseInt(computedStyle.top) || 0;
            
            textElement.style.zIndex = '25';
            textElement.style.transform = 'scale(1.05)';
            textElement.style.boxShadow = '0 8px 25px rgba(0,0,0,0.4)';
            
            // Blur the text to prevent editing while dragging
            textElement.blur();
            
            console.log('Drag started via handle');
        };

        const drag = (e) => {
            if (!isDragging) return;
            e.preventDefault();
            
            const clientX = e.clientX || (e.touches && e.touches[0].clientX);
            const clientY = e.clientY || (e.touches && e.touches[0].clientY);
            
            const deltaX = clientX - startX;
            const deltaY = clientY - startY;
            
            const newLeft = startLeft + deltaX;
            const newTop = startTop + deltaY;
            
            // Apply new position
            textElement.style.left = newLeft + 'px';
            textElement.style.top = newTop + 'px';
            textElement.style.transform = 'scale(1.05)';
        };

        const endDrag = () => {
            if (!isDragging) return;
            
            isDragging = false;
            textElement.style.cursor = 'text';
            textElement.style.zIndex = '10';
            textElement.style.transform = 'scale(1)';
            textElement.style.boxShadow = 'none';
            
            dragHandle.style.opacity = '0';
            
            // Add to undo history
            this.addToHistory('move_text', { 
                element: textElement,
                position: { left: textElement.style.left, top: textElement.style.top }
            });
            
            console.log('Drag ended via handle');
        };

        // Add event listeners
        dragHandle.addEventListener('mousedown', startDrag);
        dragHandle.addEventListener('touchstart', startDrag, { passive: false });
        
        document.addEventListener('mousemove', drag);
        document.addEventListener('mouseup', endDrag);
        document.addEventListener('touchmove', drag, { passive: false });
        document.addEventListener('touchend', endDrag);
    }

    // Delete current text
    deleteCurrentText() {
        if (this.currentEditingText) {
            console.log('Deleting current text element');
            
            // Remove from tracking array
            this.textElements = this.textElements.filter(item => item.element !== this.currentEditingText);
            
            // Remove element from DOM
            this.currentEditingText.remove();
            
            // Remove toolbar
            const toolbar = document.getElementById('liveTextToolbar');
            if (toolbar) {
                toolbar.remove();
            }
            
            // Reset current editing text
            this.currentEditingText = null;
            
            console.log('Text element deleted successfully');
        } else {
            console.warn('No current text element to delete');
        }
    }

    // Position toolbar dynamically near text element
    positionToolbarNearText(toolbar, textElement) {
        // Ensure we're working within the stories modal
        const storyModal = document.querySelector('.stories-modal');
        if (!storyModal) {
            console.warn('Stories modal not found, cannot position toolbar');
            return;
        }
        
        const textRect = textElement.getBoundingClientRect();
        const modalRect = storyModal.getBoundingClientRect();
        
        // Calculate available space above and below the text within the modal
        const spaceAbove = textRect.top - modalRect.top;
        const spaceBelow = modalRect.bottom - textRect.bottom;
        
        // Toolbar dimensions
        const toolbarHeight = 300; // Estimated height of the toolbar
        const toolbarWidth = Math.min(360, modalRect.width - 40);
        
        let top, left;
        
        // Position logic: prefer below text, then above, then side
        if (spaceBelow > toolbarHeight + 20) {
            // Position below the text
            top = textRect.bottom + 10;
        } else if (spaceAbove > toolbarHeight + 20) {
            // Position above the text
            top = textRect.top - toolbarHeight - 10;
        } else {
            // Position at the top of the modal if no space above/below
            top = modalRect.top + 20;
        }
        
        // Center horizontally relative to the modal
        left = modalRect.left + (modalRect.width / 2) - (toolbarWidth / 2);
        
        // Ensure toolbar stays within modal bounds
        const minLeft = modalRect.left + 10;
        const maxLeft = modalRect.right - toolbarWidth - 10;
        left = Math.max(minLeft, Math.min(left, maxLeft));
        
        // Apply positioning with higher z-index to ensure visibility
        toolbar.style.cssText = `
            position: fixed;
            top: ${Math.max(10, top)}px;
            left: ${left}px;
            width: ${toolbarWidth}px;
            z-index: 10001;
            max-height: 60vh;
            overflow-y: auto;
            background: rgba(0, 0, 0, 0.95);
            backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 20px;
            padding: 16px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.6);
        `;
        
        console.log('Toolbar positioned at:', { top, left, width: toolbarWidth });
    }

    // Add visual arrow pointing from toolbar to text
    addToolbarArrow(toolbar, textRect, toolbarPos) {
        // Remove existing arrow
        const existingArrow = toolbar.querySelector('.toolbar-arrow');
        if (existingArrow) {
            existingArrow.remove();
        }
        
        const arrow = document.createElement('div');
        arrow.className = 'toolbar-arrow';
        
        // Calculate arrow position
        const textCenterX = textRect.left + (textRect.width / 2);
        const arrowLeft = textCenterX - toolbarPos.left;
        
        // Determine if toolbar is above or below text
        const isAbove = toolbarPos.top < textRect.top;
        
        arrow.style.cssText = `
            position: absolute;
            ${isAbove ? 'bottom: -8px' : 'top: -8px'};
            left: ${Math.max(10, Math.min(arrowLeft - 8, toolbarPos.width - 26))}px;
            width: 16px;
            height: 16px;
            background: rgba(0, 0, 0, 0.9);
            transform: rotate(45deg);
            border: 1px solid rgba(255, 255, 255, 0.1);
            ${isAbove ? 'border-top: none; border-left: none;' : 'border-bottom: none; border-right: none;'}
        `;
        
        toolbar.appendChild(arrow);
    }

    // Update toolbar position when text moves or window resizes
    updateToolbarPosition() {
        const toolbar = document.getElementById('liveTextToolbar');
        if (toolbar && this.currentEditingText) {
            this.positionToolbarNearText(toolbar, this.currentEditingText);
        }
    }

    // Edit existing text element
    editExistingText(textElement) {
        console.log('Editing existing text element:', textElement.textContent);
        
        // Close any existing toolbar first
        this.finishTextEditing();
        
        // Set this as the current editing text
        this.currentEditingText = textElement;
        
        // Make it editable and focus with proper timing
        textElement.contentEditable = true;
        
        // Focus and position cursor with proper timing
        setTimeout(() => {
            textElement.focus();
            
            // Select all text for easy editing if there's existing text
            if (textElement.textContent.trim() !== '') {
                this.selectAllText(textElement);
            } else {
                // For empty text, position cursor at the beginning
                if (window.getSelection) {
                    const selection = window.getSelection();
                    const range = document.createRange();
                    range.setStart(textElement, 0);
                    range.collapse(true);
                    selection.removeAllRanges();
                    selection.addRange(range);
                }
            }
            
            // Force focus if needed
            if (document.activeElement !== textElement) {
                textElement.focus();
            }
            
            console.log('Text element focused and cursor positioned for editing');
        }, 50);
        
        // Show the toolbar for this text
        this.showLiveTextToolbar(textElement);
        
        // Update toolbar to reflect current text settings
        this.updateToolbarFromText(textElement);
        
        // Visual feedback
        textElement.style.border = '2px dashed rgba(255,255,255,0.5)';
        
        console.log('Text element is now editable');
    }

    // Update toolbar buttons to reflect current text settings
    updateToolbarFromText(textElement) {
        const toolbar = document.getElementById('liveTextToolbar');
        if (!toolbar) return;
        
        // Get current text styles
        const computedStyle = window.getComputedStyle(textElement);
        const currentColor = textElement.style.color || computedStyle.color;
        const currentFontFamily = computedStyle.fontFamily;
        const currentFontSize = computedStyle.fontSize;
        const currentTextAlign = computedStyle.textAlign;
        
        // Update font selection
        const fontBtns = toolbar.querySelectorAll('.font-btn');
        fontBtns.forEach(btn => {
            btn.classList.remove('active');
            const font = btn.dataset.font;
            let fontFamily = '"Helvetica Neue", Arial, sans-serif';
            switch(font) {
                case 'typewriter': fontFamily = '"Courier New", monospace'; break;
                case 'strong': fontFamily = '"Arial Black", sans-serif'; break;
                case 'meme': fontFamily = '"Impact", sans-serif'; break;
                case 'elegant': fontFamily = '"Georgia", serif'; break;
            }
            if (currentFontFamily.includes(fontFamily.replace(/"/g, ''))) {
                btn.classList.add('active');
            }
        });
        
        // Update color selection
        const colorOptions = toolbar.querySelectorAll('.color-option');
        colorOptions.forEach(option => {
            option.classList.remove('active');
            if (this.rgbToHex(currentColor) === option.dataset.color) {
                option.classList.add('active');
            }
        });
        
        // Update size selection
        const sizeBtns = toolbar.querySelectorAll('.size-btn');
        sizeBtns.forEach(btn => {
            btn.classList.remove('active');
            const size = btn.dataset.size;
            let expectedSize = '32px';
            switch(size) {
                case 'small': expectedSize = '24px'; break;
                case 'medium': expectedSize = '32px'; break;
                case 'large': expectedSize = '48px'; break;
            }
            if (currentFontSize === expectedSize) {
                btn.classList.add('active');
            }
        });
        
        // Update alignment
        const alignBtns = toolbar.querySelectorAll('.align-btn');
        alignBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.align === currentTextAlign) {
                btn.classList.add('active');
            }
        });
    }

    // Helper function to convert RGB to Hex
    rgbToHex(rgb) {
        if (rgb.startsWith('#')) return rgb;
        
        const result = rgb.match(/\d+/g);
        if (!result || result.length < 3) return '#ffffff';
        
        const r = parseInt(result[0]);
        const g = parseInt(result[1]);
        const b = parseInt(result[2]);
        
        return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }

    // Undo/Redo System
    addToHistory(action, data) {
        // Remove any history after current index (when user does something after undo)
        this.history = this.history.slice(0, this.historyIndex + 1);
        
        // Add new action to history
        this.history.push({
            action: action,
            data: data,
            timestamp: Date.now()
        });
        
        // Limit history size
        if (this.history.length > this.maxHistorySize) {
            this.history.shift();
        } else {
            this.historyIndex++;
        }
        
        // Update button states
        this.updateUndoRedoButtons();
        
        console.log('Added to history:', action, this.historyIndex);
    }

    undo() {
        if (this.historyIndex < 0) return;
        
        const historyItem = this.history[this.historyIndex];
        console.log('Undoing:', historyItem.action);
        
        switch (historyItem.action) {
            case 'add_text':
                // Remove the text element
                if (historyItem.data.element && historyItem.data.element.parentNode) {
                    historyItem.data.element.remove();
                    this.textElements = this.textElements.filter(item => item.element !== historyItem.data.element);
                }
                break;
                
            case 'finish_edit':
                // Revert text content (if we stored previous content)
                if (historyItem.data.previousText !== undefined) {
                    historyItem.data.element.textContent = historyItem.data.previousText;
                }
                break;
                
            case 'move_text':
                // Revert position (if we stored previous position)
                if (historyItem.data.previousPosition) {
                    historyItem.data.element.style.left = historyItem.data.previousPosition.left;
                    historyItem.data.element.style.top = historyItem.data.previousPosition.top;
                }
                break;
                
            case 'add_sticker':
                // Remove the sticker element
                if (historyItem.data.element && historyItem.data.element.parentNode) {
                    historyItem.data.element.remove();
                    this.stickerElements = this.stickerElements.filter(item => item.element !== historyItem.data.element);
                }
                break;
                
            case 'apply_filter':
                // Remove filter
                this.applyFilter('none');
                break;
        }
        
        this.historyIndex--;
        this.updateUndoRedoButtons();
    }

    redo() {
        if (this.historyIndex >= this.history.length - 1) return;
        
        this.historyIndex++;
        const historyItem = this.history[this.historyIndex];
        console.log('Redoing:', historyItem.action);
        
        switch (historyItem.action) {
            case 'add_text':
                // Re-add the text element
                if (historyItem.data.element) {
                    const container = this.getActiveTextContainer();
                    container.appendChild(historyItem.data.element);
                    this.textElements.push({
                        element: historyItem.data.element,
                        text: historyItem.data.element.textContent,
                        font: 'classic',
                        effect: 'none',
                        color: '#ffffff',
                        align: 'center',
                        size: 'medium'
                    });
                }
                break;
                
            case 'finish_edit':
                // Re-apply text content
                if (historyItem.data.text !== undefined) {
                    historyItem.data.element.textContent = historyItem.data.text;
                }
                break;
                
            case 'move_text':
                // Re-apply position
                if (historyItem.data.position) {
                    historyItem.data.element.style.left = historyItem.data.position.left;
                    historyItem.data.element.style.top = historyItem.data.position.top;
                }
                break;
                
            case 'add_sticker':
                // Re-add the sticker element
                if (historyItem.data.element) {
                    const container = this.getActiveStickerContainer();
                    container.appendChild(historyItem.data.element);
                    this.stickerElements.push({
                        element: historyItem.data.element,
                        sticker: historyItem.data.sticker
                    });
                }
                break;
                
            case 'apply_filter':
                // Re-apply filter
                this.applyFilter(historyItem.data.filter);
                break;
        }
        
        this.updateUndoRedoButtons();
    }

    updateUndoRedoButtons() {
        const undoBtn = document.getElementById('undoBtn');
        const redoBtn = document.getElementById('redoBtn');
        
        if (undoBtn) {
            undoBtn.disabled = this.historyIndex < 0;
            undoBtn.style.opacity = this.historyIndex < 0 ? '0.5' : '1';
        }
        
        if (redoBtn) {
            redoBtn.disabled = this.historyIndex >= this.history.length - 1;
            redoBtn.style.opacity = this.historyIndex >= this.history.length - 1 ? '0.5' : '1';
        }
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

    // Show stickers panel
    showStickers() {
        this.openPanel('stickersPanel');
        this.loadStickerCategory('emojis');
    }

    // Close all open panels
    closeAllPanels() {
        const panels = [
            'textEditorPanel',
            'stickersPanel', 
            'gifsPanel',
            'filtersPanel',
            'locationPanel',
            'mentionPanel',
            'musicPanel',
            'drawingPanel',
            'voicePanel',
            'settingsPanel',
            'draftsPanel'
        ];

        panels.forEach(panelId => {
            const panel = document.getElementById(panelId);
            if (panel) {
                panel.style.display = 'none';
            }
        });

        // Remove panel indicator
        const indicator = document.querySelector('.panel-open-indicator');
        if (indicator) {
            indicator.remove();
        }

        console.log('All panels closed');
    }

    // Enhanced panel opening with auto-close others
    openPanel(panelId) {
        // Close all other panels first
        this.closeAllPanels();
        
        // Open the requested panel
        const panel = document.getElementById(panelId);
        if (panel) {
            panel.style.display = 'block';
            
            // Show panel indicator
            this.showPanelIndicator(panelId);
            
            console.log(`Opened panel: ${panelId}`);
        }
    }

    // Show panel indicator
    showPanelIndicator(panelId) {
        // Remove existing indicator
        const existingIndicator = document.querySelector('.panel-open-indicator');
        if (existingIndicator) {
            existingIndicator.remove();
        }

        // Create new indicator
        const indicator = document.createElement('div');
        indicator.className = 'panel-open-indicator';
        
        const panelNames = {
            'textEditorPanel': 'Text Editor',
            'stickersPanel': 'Stickers',
            'gifsPanel': 'GIFs',
            'filtersPanel': 'Filters',
            'locationPanel': 'Location',
            'mentionPanel': 'Mentions',
            'musicPanel': 'Music',
            'drawingPanel': 'Drawing',
            'voicePanel': 'Voice',
            'settingsPanel': 'Settings',
            'draftsPanel': 'Drafts'
        };
        
        indicator.textContent = `${panelNames[panelId] || 'Panel'} Open`;
        document.body.appendChild(indicator);
        
        // Auto-remove after 3 seconds
        setTimeout(() => {
            if (indicator.parentNode) {
                indicator.remove();
            }
        }, 3000);
    }

    // Load enhanced sticker categories
    loadStickerCategory(category) {
        const grid = document.getElementById('stickersGrid');
        
        const stickers = {
            emojis: ['😀', '😂', '🥰', '😍', '🤩', '😎', '🔥', '💯', '✨', '🎉', '❤️', '💕', '👍', '👏', '🙌', '💪', '🤳', '💃', '🕺', '🎊'],
            shapes: ['🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '⚫', '⚪', '🟤', '⭐', '💫', '✨', '💎', '🔸', '🔹', '🔶', '🔷', '🔺', '🔻', '💠'],
            arrows: ['➡️', '⬅️', '⬆️', '⬇️', '↗️', '↖️', '↘️', '↙️', '🔄', '🔃', '🔂', '▶️', '⏸️', '⏹️', '⏭️', '⏮️', '⏯️', '🔀', '🔁', '🔂'],
            hearts: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💕', '💖', '💗', '💘', '💝', '💞', '💟', '💌', '💋', '💒', '💐'],
            weather: ['☀️', '🌤️', '⛅', '🌥️', '☁️', '🌦️', '🌧️', '⛈️', '🌩️', '🌨️', '❄️', '☃️', '⛄', '🌬️', '💨', '🌪️', '🌈', '☔', '⚡', '🔥'],
            food: ['🍕', '🍔', '🌭', '🥪', '🌮', '🌯', '🥙', '🧆', '🥚', '🍳', '🥞', '🧇', '🥓', '🥩', '🍗', '🍖', '🦴', '🌭', '🍟', '🍿']
        };

        grid.innerHTML = '';
        stickers[category].forEach(sticker => {
            const item = document.createElement('div');
            item.className = 'sticker-item glass-item';
            item.dataset.sticker = sticker;
            item.textContent = sticker;
            item.addEventListener('click', () => this.addSticker(sticker));
            grid.appendChild(item);
        });
    }

    // Add sticker to story
    addSticker(sticker) {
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

        // Add to appropriate container
        const container = this.getActiveStickerContainer();
        container.appendChild(stickerElement);

        // Make draggable
        this.makeDraggable(stickerElement);

        // Add to tracking array
        this.stickerElements.push({
            element: stickerElement,
            sticker: sticker
        });

        // Add to undo history
        this.addToHistory('add_sticker', { element: stickerElement, sticker: sticker });

        // Close stickers panel
        this.closeStickers();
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

    // Show GIFs panel
    showGIFs() {
        this.openPanel('gifsPanel');
    }

    // Close GIFs panel
    closeGIFs() {
        const panel = document.getElementById('gifsPanel');
        panel.style.display = 'none';
    }

    // Search GIFs (placeholder - would integrate with GIPHY API)
    searchGIFs(query) {
        const grid = document.getElementById('gifsGrid');
        
        if (!query.trim()) {
            grid.innerHTML = '<div class="gif-placeholder">Search for GIFs above</div>';
            return;
        }

        // Placeholder GIFs (in real implementation, would use GIPHY API)
        grid.innerHTML = `
            <div class="gif-item glass-item" onclick="storiesManager.addGIF('https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif')">
                <div class="gif-preview">GIF 1</div>
            </div>
            <div class="gif-item glass-item" onclick="storiesManager.addGIF('https://media.giphy.com/media/26u4lOMA8JKSnL9Uk/giphy.gif')">
                <div class="gif-preview">GIF 2</div>
            </div>
            <div class="gif-item glass-item" onclick="storiesManager.addGIF('https://media.giphy.com/media/3o6Zt4HU9uwXmXSAuI/giphy.gif')">
                <div class="gif-preview">GIF 3</div>
            </div>
        `;
    }

    // Add GIF to story
    addGIF(gifUrl) {
        const gifElement = document.createElement('img');
        gifElement.className = 'draggable-gif';
        gifElement.src = gifUrl;
        gifElement.style.cssText = `
            position: absolute;
            width: 120px;
            height: 120px;
            cursor: move;
            user-select: none;
            z-index: 10;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
            border-radius: 8px;
            filter: drop-shadow(2px 2px 4px rgba(0,0,0,0.3));
        `;

        // Add to appropriate container
        const container = this.getActiveStickerContainer();
        container.appendChild(gifElement);

        // Make draggable
        this.makeDraggable(gifElement);

        this.closeGIFs();
    }
    // Show filters panel
    showFilters() {
        this.openPanel('filtersPanel');
    }

    // Close filters panel
    closeFilters() {
        const panel = document.getElementById('filtersPanel');
        panel.style.display = 'none';
    }

    // Apply enhanced filters
    applyFilter(filterName) {
        const mediaElements = [
            document.getElementById('cameraPreview'),
            document.getElementById('imagePreview'),
            document.getElementById('videoPreview')
        ];

        // Store previous filter for undo
        const previousFilter = this.currentFilter;

        // Remove existing filter classes
        mediaElements.forEach(el => {
            if (el) {
                el.className = el.className.replace(/filter-\w+/g, '');
            }
        });

        if (filterName !== 'none') {
            mediaElements.forEach(el => {
                if (el) {
                    el.classList.add(`filter-${filterName}`);
                }
            });
        }

        this.currentFilter = filterName === 'none' ? null : filterName;
        
        // Add to undo history
        this.addToHistory('apply_filter', { 
            filter: filterName, 
            previousFilter: previousFilter 
        });
        
        this.closeFilters();
    }

    // Enhanced location functionality
    addLocation() {
        this.openPanel('locationPanel');
        
        // Show loading state
        const list = document.getElementById('locationsList');
        list.innerHTML = `
            <div class="location-item glass-item loading">
                <span class="material-symbols-outlined rotating">refresh</span>
                <span>Getting your location...</span>
            </div>
        `;
        
        // Get current location with better accuracy
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.currentLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        accuracy: position.coords.accuracy
                    };
                    
                    // Reverse geocode to get location name
                    this.reverseGeocode(position.coords.latitude, position.coords.longitude);
                },
                (error) => {
                    console.error('Location error:', error);
                    this.showLocationError(error);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 15000,
                    maximumAge: 300000
                }
            );
        } else {
            this.showLocationError({ code: 0, message: 'Geolocation is not supported by this browser.' });
        }
    }

    // Reverse geocode coordinates to location name
    async reverseGeocode(lat, lng) {
        try {
            // Using a free geocoding service (you can replace with Google Maps API)
            const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`);
            const data = await response.json();
            
            const locationName = data.city || data.locality || data.principalSubdivision || 'Unknown Location';
            const fullAddress = data.localityInfo?.administrative?.[0]?.name || locationName;
            
            // Update the current location item
            const list = document.getElementById('locationsList');
            const currentLocationItem = list.querySelector('.location-item');
            if (currentLocationItem) {
                currentLocationItem.innerHTML = `
                    <span class="material-symbols-outlined">my_location</span>
                    <div>
                        <div class="location-name">${locationName}</div>
                        <div class="location-address">${fullAddress}</div>
                    </div>
                `;
                currentLocationItem.onclick = () => this.selectLocation(locationName, fullAddress, lat, lng);
            }
        } catch (error) {
            console.error('Reverse geocoding failed:', error);
        }
    }

    // Show location error
    showLocationError(error) {
        let message = 'Unable to get your location. ';
        switch(error.code) {
            case error.PERMISSION_DENIED:
                message += 'Please allow location access.';
                break;
            case error.POSITION_UNAVAILABLE:
                message += 'Location information is unavailable.';
                break;
            case error.TIMEOUT:
                message += 'Location request timed out.';
                break;
            default:
                message += 'An unknown error occurred.';
                break;
        }
        
        const list = document.getElementById('locationsList');
        list.innerHTML = `
            <div class="location-error">
                <span class="material-symbols-outlined">location_off</span>
                <span>${message}</span>
            </div>
        `;
    }

    // Enhanced location search
    async searchLocations(query) {
        const list = document.getElementById('locationsList');
        
        if (!query.trim()) {
            // Reset to current location option
            list.innerHTML = `
                <div class="location-item glass-item" onclick="storiesManager.getCurrentLocation()">
                    <span class="material-symbols-outlined">my_location</span>
                    <span>Get Current Location</span>
                </div>
            `;
            return;
        }

        // Show loading
        list.innerHTML = `
            <div class="location-loading">
                <span class="material-symbols-outlined rotating">search</span>
                <span>Searching locations...</span>
            </div>
        `;

        try {
            // Using OpenStreetMap Nominatim API for location search (free)
            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`);
            const locations = await response.json();
            
            if (locations.length === 0) {
                list.innerHTML = `
                    <div class="location-error">
                        <span class="material-symbols-outlined">location_off</span>
                        <span>No locations found for "${query}"</span>
                    </div>
                `;
                return;
            }
            
            // Display search results
            list.innerHTML = locations.map(location => `
                <div class="location-item glass-item" onclick="storiesManager.selectLocation('${location.display_name}', ${location.lat}, ${location.lon})">
                    <span class="material-symbols-outlined">place</span>
                    <div class="location-details">
                        <div class="location-name">${location.display_name.split(',')[0]}</div>
                        <div class="location-address">${location.display_name}</div>
                    </div>
                </div>
            `).join('');
            
        } catch (error) {
            console.error('Location search error:', error);
            list.innerHTML = `
                <div class="location-error">
                    <span class="material-symbols-outlined">error</span>
                    <span>Error searching locations. Please try again.</span>
                </div>
            `;
        }
    }

    // Get current location (called from UI)
    getCurrentLocation() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.currentLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };
                    this.reverseGeocode(position.coords.latitude, position.coords.longitude);
                },
                (error) => this.showLocationError(error),
                { enableHighAccuracy: true, timeout: 10000 }
            );
        }
    }

    // Enhanced location selection with modern badge design
    selectLocation(locationName, fullAddress, lat, lng) {
        const locationElement = document.createElement('div');
        locationElement.className = 'location-tag modern-location-badge';
        locationElement.innerHTML = `
            <div class="location-icon">
                <span class="material-symbols-outlined">location_on</span>
            </div>
            <div class="location-content">
                <div class="location-name">${locationName}</div>
                ${fullAddress && fullAddress !== locationName ? `<div class="location-address">${fullAddress}</div>` : ''}
            </div>
            <div class="location-drag-handle">
                <span class="material-symbols-outlined">drag_indicator</span>
            </div>
        `;
        
        // Modern glassmorphism styling
        locationElement.style.cssText = `
            position: absolute;
            bottom: 80px;
            left: 20px;
            background: rgba(255, 255, 255, 0.15);
            backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 16px;
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 16px;
            color: white;
            font-size: 14px;
            font-weight: 500;
            z-index: 15;
            max-width: 280px;
            min-width: 200px;
            cursor: move;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
            transition: all 0.3s ease;
        `;

        // Store location data
        if (lat && lng) {
            locationElement.dataset.lat = lat;
            locationElement.dataset.lng = lng;
        }

        // Add to appropriate container
        const container = this.getActiveLocationContainer();
        
        // Remove existing location tags
        container.querySelectorAll('.location-tag').forEach(tag => tag.remove());
        
        container.appendChild(locationElement);

        // Make draggable with enhanced interaction
        this.makeDraggableLocation(locationElement);

        // Store location data
        this.currentLocation = {
            name: locationName,
            address: fullAddress,
            lat: lat,
            lng: lng
        };

        // Close location panel
        this.closeLocation();
        
        // Add to undo history
        this.addToHistory('add_location', { 
            element: locationElement,
            location: this.currentLocation 
        });

        console.log('Location added:', locationName);
    }

    // Enhanced draggable for location badges
    makeDraggableLocation(element) {
        let isDragging = false;
        let startX, startY, startLeft, startTop;

        const dragHandle = element.querySelector('.location-drag-handle');
        
        // Add hover effects
        element.addEventListener('mouseenter', () => {
            element.style.transform = 'scale(1.05)';
            element.style.boxShadow = '0 12px 40px rgba(0, 0, 0, 0.4)';
        });

        element.addEventListener('mouseleave', () => {
            if (!isDragging) {
                element.style.transform = 'scale(1)';
                element.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.3)';
            }
        });

        const startDrag = (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            isDragging = true;
            element.style.cursor = 'grabbing';
            element.style.zIndex = '25';
            
            const clientX = e.clientX || (e.touches && e.touches[0].clientX);
            const clientY = e.clientY || (e.touches && e.touches[0].clientY);
            
            startX = clientX;
            startY = clientY;
            
            const computedStyle = window.getComputedStyle(element);
            startLeft = parseInt(computedStyle.left) || 0;
            startTop = parseInt(computedStyle.top) || 0;
            
            document.addEventListener('mousemove', drag);
            document.addEventListener('mouseup', stopDrag);
            document.addEventListener('touchmove', drag, { passive: false });
            document.addEventListener('touchend', stopDrag);
        };

        const drag = (e) => {
            if (!isDragging) return;
            
            e.preventDefault();
            const clientX = e.clientX || (e.touches && e.touches[0].clientX);
            const clientY = e.clientY || (e.touches && e.touches[0].clientY);
            
            const deltaX = clientX - startX;
            const deltaY = clientY - startY;
            
            element.style.left = (startLeft + deltaX) + 'px';
            element.style.top = (startTop + deltaY) + 'px';
        };

        const stopDrag = () => {
            isDragging = false;
            element.style.cursor = 'move';
            element.style.zIndex = '15';
            element.style.transform = 'scale(1)';
            element.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.3)';
            
            document.removeEventListener('mousemove', drag);
            document.removeEventListener('mouseup', stopDrag);
            document.removeEventListener('touchmove', drag);
            document.removeEventListener('touchend', stopDrag);
        };

        // Attach drag events to the drag handle and element
        dragHandle.addEventListener('mousedown', startDrag);
        dragHandle.addEventListener('touchstart', startDrag, { passive: false });
        element.addEventListener('mousedown', startDrag);
        element.addEventListener('touchstart', startDrag, { passive: false });
    }

    // Get current location (called from UI)
    getCurrentLocation() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.currentLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };
                    this.reverseGeocode(position.coords.latitude, position.coords.longitude);
                },
                (error) => this.showLocationError(error),
                { enableHighAccuracy: true, timeout: 10000 }
            );
        }
    }

    // Close location panel
    closeLocation() {
        const panel = document.getElementById('locationPanel');
        if (panel) {
            panel.style.display = 'none';
        }
    }

    // Enhanced draggable for location badges
    makeDraggableLocation(element) {
        let isDragging = false;
        let startX, startY, startLeft, startTop;

        const dragHandle = element.querySelector('.location-drag-handle');
        
        // Add hover effects
        element.addEventListener('mouseenter', () => {
            element.style.transform = 'scale(1.05)';
            element.style.boxShadow = '0 12px 40px rgba(0, 0, 0, 0.4)';
        });

        element.addEventListener('mouseleave', () => {
            if (!isDragging) {
                element.style.transform = 'scale(1)';
                element.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.3)';
            }
        });

        const startDrag = (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            isDragging = true;
            element.style.cursor = 'grabbing';
            element.style.zIndex = '25';
            
            const clientX = e.clientX || (e.touches && e.touches[0].clientX);
            const clientY = e.clientY || (e.touches && e.touches[0].clientY);
            
            startX = clientX;
            startY = clientY;
            
            const computedStyle = window.getComputedStyle(element);
            startLeft = parseInt(computedStyle.left) || 0;
            startTop = parseInt(computedStyle.top) || 0;
            
            document.addEventListener('mousemove', drag);
            document.addEventListener('mouseup', stopDrag);
            document.addEventListener('touchmove', drag, { passive: false });
            document.addEventListener('touchend', stopDrag);
        };

        const drag = (e) => {
            if (!isDragging) return;
            
            e.preventDefault();
            const clientX = e.clientX || (e.touches && e.touches[0].clientX);
            const clientY = e.clientY || (e.touches && e.touches[0].clientY);
            
            const deltaX = clientX - startX;
            const deltaY = clientY - startY;
            
            element.style.left = (startLeft + deltaX) + 'px';
            element.style.top = (startTop + deltaY) + 'px';
        };

        const stopDrag = () => {
            isDragging = false;
            element.style.cursor = 'move';
            element.style.zIndex = '15';
            element.style.transform = 'scale(1)';
            element.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.3)';
            
            document.removeEventListener('mousemove', drag);
            document.removeEventListener('mouseup', stopDrag);
            document.removeEventListener('touchmove', drag);
            document.removeEventListener('touchend', stopDrag);
        };

        // Attach drag events to the drag handle and element
        dragHandle.addEventListener('mousedown', startDrag);
        dragHandle.addEventListener('touchstart', startDrag, { passive: false });
        element.addEventListener('mousedown', startDrag);
        element.addEventListener('touchstart', startDrag, { passive: false });
    }

    // Get active location container
    getActiveLocationContainer() {
        if (document.getElementById('imageContainer').style.display !== 'none') {
            return document.getElementById('locationContainer');
        } else if (document.getElementById('videoContainer').style.display !== 'none') {
            return document.getElementById('locationContainer2');
        } else {
            return document.getElementById('textStoryContent');
        }
    }

    // Add mention
    addMention() {
        this.closeAllPanels();
        const panel = document.getElementById('mentionPanel');
        panel.style.display = 'block';
        
        // Load friends list
        this.loadFriendsList();
    }

    // Close mention panel
    closeMention() {
        const panel = document.getElementById('mentionPanel');
        panel.style.display = 'none';
    }

    // Load friends list (placeholder)
    async loadFriendsList() {
        const list = document.getElementById('friendsList');
        
        // Placeholder friends
        list.innerHTML = `
            <div class="friend-item glass-item" onclick="storiesManager.selectMention('john_doe', 'John Doe')">
                <img src="https://ui-avatars.com/api/?name=John+Doe&background=0d59f2&color=fff" class="friend-avatar">
                <span>John Doe (@john_doe)</span>
            </div>
            <div class="friend-item glass-item" onclick="storiesManager.selectMention('jane_smith', 'Jane Smith')">
                <img src="https://ui-avatars.com/api/?name=Jane+Smith&background=0d59f2&color=fff" class="friend-avatar">
                <span>Jane Smith (@jane_smith)</span>
            </div>
        `;
    }

    // Search friends
    searchFriends(query) {
        // Placeholder search functionality
        this.loadFriendsList();
    }

    // Select mention
    selectMention(handle, name) {
        const mentionElement = document.createElement('div');
        mentionElement.className = 'mention-tag glass-tag draggable-mention';
        mentionElement.innerHTML = `@${handle}`;
        mentionElement.style.cssText = `
            position: absolute;
            background: rgba(0,100,255,0.8);
            color: white;
            padding: 6px 12px;
            border-radius: 15px;
            font-size: 14px;
            font-weight: bold;
            cursor: move;
            user-select: none;
            z-index: 15;
            left: 50%;
            top: 30%;
            transform: translate(-50%, -50%);
        `;

        // Add to appropriate container
        const container = this.getActiveMentionContainer();
        container.appendChild(mentionElement);

        // Make draggable
        this.makeDraggable(mentionElement);

        // Add to tracking array
        this.mentionElements.push({
            element: mentionElement,
            handle: handle,
            name: name
        });

        this.closeMention();
    }

    // Get active mention container
    getActiveMentionContainer() {
        if (document.getElementById('imageContainer').style.display !== 'none') {
            return document.getElementById('mentionsContainer');
        } else if (document.getElementById('videoContainer').style.display !== 'none') {
            return document.getElementById('mentionsContainer2');
        } else {
            return document.getElementById('textStoryContent');
        }
    }
    // Add music
    addMusic() {
        this.closeAllPanels();
        const panel = document.getElementById('musicPanel');
        panel.style.display = 'block';
    }

    // Close music panel
    closeMusic() {
        const panel = document.getElementById('musicPanel');
        panel.style.display = 'none';
    }

    // Search music (placeholder)
    searchMusic(query) {
        const list = document.getElementById('musicList');
        
        if (!query.trim()) {
            list.innerHTML = '<div class="music-placeholder">Search for music above</div>';
            return;
        }

        // Placeholder music
        list.innerHTML = `
            <div class="music-item glass-item" onclick="storiesManager.selectMusic('song1', '${query} - Artist 1')">
                <span class="material-symbols-outlined">music_note</span>
                <div>
                    <div class="music-title">${query}</div>
                    <div class="music-artist">Artist 1</div>
                </div>
            </div>
            <div class="music-item glass-item" onclick="storiesManager.selectMusic('song2', '${query} Mix - Artist 2')">
                <span class="material-symbols-outlined">music_note</span>
                <div>
                    <div class="music-title">${query} Mix</div>
                    <div class="music-artist">Artist 2</div>
                </div>
            </div>
        `;
    }

    // Select music
    selectMusic(songId, songTitle) {
        this.selectedMusic = { id: songId, title: songTitle };
        
        // Show music indicator
        const musicIndicator = document.createElement('div');
        musicIndicator.className = 'music-indicator glass-tag';
        musicIndicator.innerHTML = `
            <span class="material-symbols-outlined">music_note</span>
            <span>${songTitle}</span>
        `;
        musicIndicator.style.cssText = `
            position: absolute;
            top: 20px;
            left: 20px;
            background: rgba(255,255,255,0.9);
            color: black;
            padding: 8px 12px;
            border-radius: 20px;
            display: flex;
            align-items: center;
            gap: 4px;
            font-size: 12px;
            z-index: 15;
        `;

        // Add to appropriate container
        const container = this.getActiveLocationContainer();
        container.appendChild(musicIndicator);

        this.closeMusic();
    }

    // Show drawing panel
    showDrawing() {
        this.openPanel('drawingPanel');
        this.initializeCanvas();
    }

    // Close drawing panel
    closeDrawing() {
        const panel = document.getElementById('drawingPanel');
        panel.style.display = 'none';
    }

    // Initialize drawing canvas
    initializeCanvas() {
        const canvas = document.getElementById('drawingCanvas');
        const container = canvas.parentElement;
        
        // Set canvas size
        canvas.width = container.clientWidth - 40;
        canvas.height = 300;
        
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.isDrawing = false;
        this.currentTool = 'pen';
        this.currentColor = '#ffffff';
        this.currentSize = 5;
        
        // Set up drawing events
        canvas.addEventListener('mousedown', (e) => this.startDrawing(e));
        canvas.addEventListener('mousemove', (e) => this.draw(e));
        canvas.addEventListener('mouseup', () => this.stopDrawing());
        canvas.addEventListener('mouseout', () => this.stopDrawing());
        
        // Touch events for mobile
        canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousedown', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            canvas.dispatchEvent(mouseEvent);
        });
        
        canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousemove', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            canvas.dispatchEvent(mouseEvent);
        });
        
        canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            const mouseEvent = new MouseEvent('mouseup', {});
            canvas.dispatchEvent(mouseEvent);
        });
    }

    // Drawing methods
    startDrawing(e) {
        this.isDrawing = true;
        const rect = this.canvas.getBoundingClientRect();
        this.lastX = e.clientX - rect.left;
        this.lastY = e.clientY - rect.top;
    }

    draw(e) {
        if (!this.isDrawing) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const currentX = e.clientX - rect.left;
        const currentY = e.clientY - rect.top;
        
        this.ctx.beginPath();
        this.ctx.moveTo(this.lastX, this.lastY);
        this.ctx.lineTo(currentX, currentY);
        
        if (this.currentTool === 'eraser') {
            this.ctx.globalCompositeOperation = 'destination-out';
            this.ctx.lineWidth = this.currentSize * 2;
        } else {
            this.ctx.globalCompositeOperation = 'source-over';
            this.ctx.strokeStyle = this.currentColor;
            this.ctx.lineWidth = this.currentSize;
            
            if (this.currentTool === 'highlighter') {
                this.ctx.globalAlpha = 0.5;
            } else {
                this.ctx.globalAlpha = 1;
            }
        }
        
        this.ctx.lineCap = 'round';
        this.ctx.stroke();
        
        this.lastX = currentX;
        this.lastY = currentY;
    }

    stopDrawing() {
        this.isDrawing = false;
    }

    setDrawingTool(tool) {
        this.currentTool = tool;
    }

    setDrawingColor(color) {
        this.currentColor = color;
    }

    setDrawingSize(size) {
        this.currentSize = parseInt(size);
    }

    clearCanvas() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // Voice recording methods
    startVoiceRecording() {
        this.closeAllPanels();
        const panel = document.getElementById('voicePanel');
        panel.style.display = 'block';
    }

    closeVoiceRecording() {
        const panel = document.getElementById('voicePanel');
        panel.style.display = 'none';
        
        // Stop recording if active
        if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
            this.mediaRecorder.stop();
        }
    }

    async toggleRecording() {
        const recordBtn = document.getElementById('recordBtn');
        const status = document.getElementById('recordingStatus');
        const timeDisplay = document.getElementById('recordingTime');
        
        if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
            // Start recording
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                this.mediaRecorder = new MediaRecorder(stream);
                this.audioChunks = [];
                
                this.mediaRecorder.ondataavailable = (event) => {
                    this.audioChunks.push(event.data);
                };
                
                this.mediaRecorder.onstop = () => {
                    const audioBlob = new Blob(this.audioChunks, { type: 'audio/wav' });
                    const audioUrl = URL.createObjectURL(audioBlob);
                    
                    const audioPlayback = document.getElementById('audioPlayback');
                    audioPlayback.src = audioUrl;
                    audioPlayback.style.display = 'block';
                    
                    // Store audio for story
                    this.recordedAudio = {
                        blob: audioBlob,
                        url: audioUrl
                    };
                };
                
                this.mediaRecorder.start();
                this.startRecordingTimer();
                
                recordBtn.innerHTML = '<span class="material-symbols-outlined">stop</span>';
                status.innerHTML = '<span class="material-symbols-outlined recording">mic</span><span>Recording...</span>';
                
            } catch (error) {
                console.error('Failed to start recording:', error);
                alert('Microphone access is required for voice recording.');
            }
        } else {
            // Stop recording
            this.mediaRecorder.stop();
            this.stopRecordingTimer();
            
            recordBtn.innerHTML = '<span class="material-symbols-outlined">mic</span>';
            status.innerHTML = '<span class="material-symbols-outlined">mic</span><span>Recording complete</span>';
        }
    }

    startRecordingTimer() {
        this.recordingStartTime = Date.now();
        this.recordingTimer = setInterval(() => {
            const elapsed = Date.now() - this.recordingStartTime;
            const seconds = Math.floor(elapsed / 1000);
            const minutes = Math.floor(seconds / 60);
            const displaySeconds = seconds % 60;
            
            document.getElementById('recordingTime').textContent = 
                `${minutes.toString().padStart(2, '0')}:${displaySeconds.toString().padStart(2, '0')}`;
        }, 1000);
    }

    stopRecordingTimer() {
        if (this.recordingTimer) {
            clearInterval(this.recordingTimer);
        }
    }

    // Show settings panel
    showSettings() {
        this.openPanel('settingsPanel');
    }

    // Close settings panel
    closeSettings() {
        const panel = document.getElementById('settingsPanel');
        panel.style.display = 'none';
    }

    // Enhanced effects panel
    showEffects() {
        this.closeAllPanels();
        
        // Create a comprehensive effects panel
        const effectsHTML = `
            <div class="effects-categories">
                <button class="effect-category-btn glass-btn active" data-category="face">Face Effects</button>
                <button class="effect-category-btn glass-btn" data-category="ar">AR Filters</button>
                <button class="effect-category-btn glass-btn" data-category="animation">Animations</button>
            </div>
            <div class="effects-grid glass-grid" id="effectsGrid">
                <div class="effect-item glass-item" data-effect="beauty">
                    <div class="effect-preview">✨</div>
                    <span>Beauty</span>
                </div>
                <div class="effect-item glass-item" data-effect="sparkle">
                    <div class="effect-preview">⭐</div>
                    <span>Sparkle</span>
                </div>
                <div class="effect-item glass-item" data-effect="rainbow">
                    <div class="effect-preview">🌈</div>
                    <span>Rainbow</span>
                </div>
                <div class="effect-item glass-item" data-effect="hearts">
                    <div class="effect-preview">💕</div>
                    <span>Hearts</span>
                </div>
            </div>
        `;
        
        // Show in a modal or panel
        alert('AR Effects and Face Filters - Coming Soon!\n\nWill include:\n• Face beautification\n• AR masks and filters\n• Animated effects\n• Real-time face tracking');
    }

    // View drafts
    viewDrafts() {
        this.closeAllPanels();
        const panel = document.getElementById('draftsPanel');
        panel.style.display = 'block';
        
        this.loadDrafts();
    }

    // Close drafts panel
    closeDrafts() {
        const panel = document.getElementById('draftsPanel');
        panel.style.display = 'none';
    }

    // Load drafts
    loadDrafts() {
        const grid = document.getElementById('draftsGrid');
        
        if (this.drafts.length === 0) {
            grid.innerHTML = '<div class="no-drafts">No drafts saved</div>';
            return;
        }

        grid.innerHTML = '';
        this.drafts.forEach((draft, index) => {
            const draftItem = document.createElement('div');
            draftItem.className = 'draft-item glass-item';
            draftItem.innerHTML = `
                <div class="draft-preview">
                    ${draft.media ? '📷' : '📝'}
                </div>
                <div class="draft-info">
                    <div class="draft-date">${new Date(draft.timestamp).toLocaleDateString()}</div>
                    <div class="draft-elements">${(draft.textElements?.length || 0) + (draft.stickerElements?.length || 0)} elements</div>
                </div>
                <button class="draft-load glass-btn" onclick="storiesManager.loadDraft(${index})">Load</button>
                <button class="draft-delete glass-btn" onclick="storiesManager.deleteDraft(${index})">Delete</button>
            `;
            grid.appendChild(draftItem);
        });
    }

    // Load draft
    loadDraft(index) {
        const draft = this.drafts[index];
        if (!draft) return;

        // Load media
        if (draft.media) {
            this.currentMedia = draft.media;
            // Show media preview
            if (draft.media.type === 'image') {
                const container = document.getElementById('imageContainer');
                const img = document.getElementById('imagePreview');
                img.src = draft.media.url;
                container.style.display = 'block';
            }
        }

        // Load elements
        this.textElements = draft.textElements || [];
        this.stickerElements = draft.stickerElements || [];
        this.currentFilter = draft.filter;

        // Apply filter
        if (this.currentFilter) {
            this.applyFilter(this.currentFilter);
        }

        this.closeDrafts();
        this.showSuccess('Draft loaded successfully!');
    }

    // Delete draft
    deleteDraft(index) {
        if (confirm('Delete this draft?')) {
            this.drafts.splice(index, 1);
            localStorage.setItem('storyDrafts', JSON.stringify(this.drafts));
            this.loadDrafts();
        }
    }

    // Enhanced save draft
    saveDraft() {
        const draftData = {
            media: this.currentMedia,
            textElements: this.textElements.map(item => ({
                text: item.text,
                style: item.style,
                color: item.color,
                fontSize: item.fontSize,
                animation: item.animation,
                position: {
                    left: item.element?.style.left || '50%',
                    top: item.element?.style.top || '50%'
                }
            })),
            stickerElements: this.stickerElements.map(item => ({
                sticker: item.sticker,
                position: {
                    left: item.element?.style.left || '50%',
                    top: item.element?.style.top || '50%'
                }
            })),
            mentionElements: this.mentionElements.map(item => ({
                handle: item.handle,
                name: item.name,
                position: {
                    left: item.element?.style.left || '50%',
                    top: item.element?.style.top || '50%'
                }
            })),
            filter: this.currentFilter,
            location: this.currentLocation,
            music: this.selectedMusic,
            timestamp: Date.now()
        };

        this.drafts.push(draftData);
        localStorage.setItem('storyDrafts', JSON.stringify(this.drafts));

        this.showSuccess('Draft saved successfully!');
    }

    // Close all panels
    closeAllPanels() {
        const panels = [
            'textEditorPanel', 'stickersPanel', 'gifsPanel', 'filtersPanel',
            'locationPanel', 'mentionPanel', 'musicPanel', 'draftsPanel',
            'drawingPanel', 'voicePanel', 'settingsPanel'
        ];
        
        panels.forEach(panelId => {
            const panel = document.getElementById(panelId);
            if (panel) {
                panel.style.display = 'none';
            }
        });
    }

    // Toggle settings
    toggleSettings() {
        alert('Settings panel - Archive stories, privacy settings, and more coming soon!');
    }
    // Enhanced draggable functionality
    makeDraggable(element) {
        let isDragging = false;
        let startX, startY, startLeft, startTop;
        let hasMoved = false;

        // Mouse events
        element.addEventListener('mousedown', (e) => {
            // Don't start dragging if it's a text element being edited
            if (element.contentEditable === 'true' && element === document.activeElement) {
                return;
            }
            
            // Don't drag if clicking on drag handle or other interactive elements
            if (e.target.classList.contains('text-drag-handle')) {
                return;
            }
            
            isDragging = true;
            hasMoved = false;
            startX = e.clientX;
            startY = e.clientY;
            const rect = element.getBoundingClientRect();
            startLeft = rect.left;
            startTop = rect.top;
            element.style.zIndex = '20';
            element.style.transform = 'scale(1.1)';
            element.style.cursor = 'grabbing';
            
            // Add visual feedback
            element.style.boxShadow = '0 8px 25px rgba(0,0,0,0.3)';
            
            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            
            // Only start moving if we've moved more than 5px (prevents accidental drags)
            if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
                hasMoved = true;
                element.style.left = (startLeft + deltaX) + 'px';
                element.style.top = (startTop + deltaY) + 'px';
                element.style.transform = 'scale(1.1)';
            }
        });

        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                element.style.zIndex = '10';
                element.style.transform = 'scale(1)';
                element.style.cursor = 'move';
                element.style.boxShadow = 'none';
                
                // If it's a text element and we didn't move much, focus for editing
                if (!hasMoved && element.classList.contains('draggable-text')) {
                    setTimeout(() => {
                        this.editExistingText(element);
                    }, 50);
                }
            }
        });

        // Touch events for mobile
        element.addEventListener('touchstart', (e) => {
            if (element.contentEditable === 'true' && element === document.activeElement) {
                return;
            }
            
            isDragging = true;
            hasMoved = false;
            const touch = e.touches[0];
            startX = touch.clientX;
            startY = touch.clientY;
            const rect = element.getBoundingClientRect();
            startLeft = rect.left;
            startTop = rect.top;
            element.style.zIndex = '20';
            element.style.transform = 'scale(1.1)';
            element.style.boxShadow = '0 8px 25px rgba(0,0,0,0.3)';
            e.preventDefault();
        });

        document.addEventListener('touchmove', (e) => {
            if (!isDragging) return;
            
            const touch = e.touches[0];
            const deltaX = touch.clientX - startX;
            const deltaY = touch.clientY - startY;
            
            if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
                hasMoved = true;
                element.style.left = (startLeft + deltaX) + 'px';
                element.style.top = (startTop + deltaY) + 'px';
                element.style.transform = 'scale(1.1)';
            }
            e.preventDefault();
        });

        document.addEventListener('touchend', () => {
            if (isDragging) {
                isDragging = false;
                element.style.zIndex = '10';
                element.style.transform = 'scale(1)';
                element.style.boxShadow = 'none';
                
                if (!hasMoved && element.classList.contains('draggable-text')) {
                    setTimeout(() => {
                        this.editExistingText(element);
                    }, 50);
                }
            }
        });

        // Double-tap/click to delete (with confirmation)
        let tapCount = 0;
        element.addEventListener('click', (e) => {
            // Don't handle double-click for text elements (they have their own click handler)
            if (element.classList.contains('draggable-text')) {
                return;
            }
            
            tapCount++;
            setTimeout(() => {
                if (tapCount === 2) {
                    if (confirm('Delete this element?')) {
                        element.remove();
                        // Remove from tracking arrays
                        this.textElements = this.textElements.filter(item => item.element !== element);
                        this.stickerElements = this.stickerElements.filter(item => item.element !== element);
                        this.mentionElements = this.mentionElements.filter(item => item.element !== element);
                    }
                }
                tapCount = 0;
            }, 300);
        });
    }

    // Enhanced publish story with all features
    async publishStory() {
        const content = this.gatherStoryContent();
        
        if (!content.hasContent && !this.currentMedia) {
            alert('Please add some content to your story');
            return;
        }

        try {
            // Show loading
            this.showLoading();
            
            let storyData = {
                content: content.text || '',
                type: this.currentMedia ? this.currentMedia.type : 'text',
                textElements: this.textElements.map(item => ({
                    text: item.text,
                    style: item.style,
                    color: item.color,
                    fontSize: item.fontSize,
                    animation: item.animation,
                    position: {
                        left: item.element?.style.left || '50%',
                        top: item.element?.style.top || '50%'
                    }
                })),
                stickerElements: this.stickerElements.map(item => ({
                    sticker: item.sticker,
                    position: {
                        left: item.element?.style.left || '50%',
                        top: item.element?.style.top || '50%'
                    }
                })),
                mentionElements: this.mentionElements.map(item => ({
                    handle: item.handle,
                    name: item.name,
                    position: {
                        left: item.element?.style.left || '50%',
                        top: item.element?.style.top || '50%'
                    }
                })),
                filter: this.currentFilter,
                location: this.currentLocation,
                music: this.selectedMusic
            };

            // If there's media, upload it
            if (this.currentMedia) {
                const formData = new FormData();
                formData.append('content', JSON.stringify(storyData));
                formData.append('type', this.currentMedia.type);
                
                if (this.currentMedia.file) {
                    formData.append('media', this.currentMedia.file);
                } else if (this.currentMedia.blob) {
                    formData.append('media', this.currentMedia.blob, 'camera-capture.jpg');
                }

                const response = await this.authFetch('/api/stories/create', {
                    method: 'POST',
                    body: formData
                });

                if (response.ok) {
                    const data = await response.json();
                    this.showSuccess('Story published successfully!');
                    this.closeModal();
                    
                    // Refresh stories if on profile page
                    if (typeof loadStories === 'function') {
                        loadStories();
                    }
                } else {
                    throw new Error('Failed to publish story');
                }
            } else {
                // Text-only story
                const response = await this.authFetch('/api/stories/create', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(storyData)
                });

                if (response.ok) {
                    this.showSuccess('Story published successfully!');
                    this.closeModal();
                    
                    // Refresh stories if on profile page
                    if (typeof loadStories === 'function') {
                        loadStories();
                    }
                } else {
                    throw new Error('Failed to publish story');
                }
            }
        } catch (error) {
            console.error('Failed to publish story:', error);
            alert('Failed to publish story: ' + error.message);
        }
    }

    // Gather story content from various sources
    gatherStoryContent() {
        let text = '';
        let hasContent = false;

        // Check for text elements
        if (this.textElements.length > 0) {
            text = this.textElements.map(item => item.text).join(' ');
            hasContent = true;
        }

        // Check for stickers
        if (this.stickerElements.length > 0) {
            hasContent = true;
        }

        // Check for mentions
        if (this.mentionElements.length > 0) {
            hasContent = true;
        }

        // Check for media
        if (this.currentMedia) {
            hasContent = true;
        }

        return { text, hasContent };
    }
    // Helper methods
    createModal(content) {
        const modal = document.createElement('div');
        modal.className = 'stories-modal';
        modal.innerHTML = content;
        return modal;
    }

    closeModal() {
        // Stop camera if active
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(track => track.stop());
            this.mediaStream = null;
        }
        
        // Remove any live text toolbar that might be open
        const toolbar = document.getElementById('liveTextToolbar');
        if (toolbar) {
            toolbar.remove();
        }
        
        // Remove modal
        const modal = document.querySelector('.stories-modal');
        if (modal) {
            modal.remove();
        }
        
        this.isCreating = false;
        this.currentMedia = null;
        this.textElements = [];
        this.stickerElements = [];
        this.mentionElements = [];
        this.currentFilter = null;
        this.selectedMusic = null;
        this.currentLocation = null;
        this.currentEditingText = null;
    }

    showLoading() {
        const content = document.querySelector('.story-content-wrapper');
        if (content) {
            content.innerHTML = '<div class="story-loading glass-loading">Publishing...</div>';
        }
    }

    showSuccess(message) {
        // Enhanced success notification with glassmorphism
        const notification = document.createElement('div');
        notification.className = 'success-notification glass-notification';
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: rgba(16, 185, 129, 0.9);
            backdrop-filter: blur(10px);
            color: white;
            padding: 16px 24px;
            border-radius: 12px;
            z-index: 10000;
            font-weight: 600;
            border: 1px solid rgba(255, 255, 255, 0.2);
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    formatTime(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now - date;
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        
        if (diffHours < 1) return 'now';
        if (diffHours < 24) return `${diffHours}h`;
        return `${Math.floor(diffHours / 24)}d`;
    }

    getAvatarUrl(author) {
        if (author.photo) {
            return `/${author.photo}`;
        }
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(author.name || author.handle)}&background=0d59f2&color=fff`;
    }

    authFetch(url, options = {}) {
        const token = localStorage.getItem('token');
        if (token) {
            options.headers = options.headers || {};
            options.headers['Authorization'] = `Bearer ${token}`;
        }
        return fetch(url, options);
    }

    // View stories in a modal viewer
    viewStories(stories, startIndex = 0) {
        if (!stories || stories.length === 0) {
            console.error('No stories to view');
            return;
        }

        this.currentStoryIndex = startIndex;
        this.stories = stories;

        // Create stories viewer modal
        const modal = this.createModal(`
            <div class="stories-viewer show">
                <!-- Header with user info and close button -->
                <div class="stories-viewer-header glass-header">
                    <div class="story-user-info">
                        <img id="storyUserAvatar" class="story-user-avatar" src="" alt="User">
                        <div class="story-user-details">
                            <div id="storyUserName" class="story-user-name"></div>
                            <div id="storyTimestamp" class="story-timestamp"></div>
                        </div>
                    </div>
                    <button class="story-close glass-btn" onclick="storiesManager.closeStoryViewer()">
                        <span class="material-symbols-outlined">close</span>
                    </button>
                </div>

                <!-- Story content area -->
                <div class="story-content-area">
                    <!-- Progress bars -->
                    <div class="story-progress-container">
                        <div id="storyProgressBars" class="story-progress-bars"></div>
                    </div>

                    <!-- Story media display -->
                    <div id="storyMediaContainer" class="story-media-container">
                        <img id="storyImage" class="story-media" style="display: none;" alt="Story">
                        <video id="storyVideo" class="story-media" style="display: none;" controls muted></video>
                        <div id="storyText" class="story-text-content" style="display: none;"></div>
                    </div>

                    <!-- Navigation areas -->
                    <div class="story-nav-area story-nav-prev" onclick="storiesManager.previousStory()"></div>
                    <div class="story-nav-area story-nav-next" onclick="storiesManager.nextStory()"></div>
                </div>

                <!-- Story actions -->
                <div class="story-actions glass-toolbar">
                    <button class="story-action-btn glass-btn" onclick="storiesManager.likeStory()" title="Like">
                        <span class="material-symbols-outlined">favorite_border</span>
                    </button>
                    <button class="story-action-btn glass-btn" onclick="storiesManager.viewStoryViewers()" title="Views">
                        <span class="material-symbols-outlined">visibility</span>
                        <span id="storyViewCount" class="view-count">0</span>
                    </button>
                    <button class="story-action-btn glass-btn" onclick="storiesManager.shareStory()" title="Share">
                        <span class="material-symbols-outlined">share</span>
                    </button>
                    <!-- Show delete/archive only for own stories -->
                    <div id="ownStoryActions" class="own-story-actions" style="display: none;">
                        <button class="story-action-btn glass-btn" onclick="storiesManager.archiveStory()" title="Archive">
                            <span class="material-symbols-outlined">archive</span>
                        </button>
                        <button class="story-action-btn glass-btn danger" onclick="storiesManager.deleteStory()" title="Delete">
                            <span class="material-symbols-outlined">delete</span>
                        </button>
                    </div>
                    <button class="story-action-btn glass-btn" onclick="storiesManager.reportStory()" title="Report">
                        <span class="material-symbols-outlined">flag</span>
                    </button>
                </div>
            </div>
        `);

        // CRITICAL: Append modal to document body so it's visible
        document.body.appendChild(modal);

        // Add keyboard navigation
        document.addEventListener('keydown', this.handleStoryKeyboard.bind(this));

        // Display the first story
        this.displayCurrentStory();

        console.log(`Viewing stories: ${stories.length} stories, starting at index ${startIndex}`);
    }

    // Display the current story
    displayCurrentStory() {
        if (!this.stories || this.currentStoryIndex >= this.stories.length) {
            this.closeStoryViewer();
            return;
        }

        const story = this.stories[this.currentStoryIndex];
        const currentUser = localStorage.getItem('chatHandle');
        
        // Update progress bars
        this.updateProgressBars();

        // Update user info
        const userAvatar = document.getElementById('storyUserAvatar');
        const userName = document.getElementById('storyUserName');
        const timestamp = document.getElementById('storyTimestamp');

        if (userAvatar) userAvatar.src = this.getAvatarUrl(story.author);
        if (userName) userName.textContent = story.author.name || story.author.handle;
        if (timestamp) timestamp.textContent = this.formatTime(story.createdAt);

        // Show/hide own story actions
        const ownStoryActions = document.getElementById('ownStoryActions');
        if (ownStoryActions) {
            const isOwnStory = story.author.handle === currentUser;
            ownStoryActions.style.display = isOwnStory ? 'flex' : 'none';
        }

        // Update view count
        const viewCount = document.getElementById('storyViewCount');
        if (viewCount) {
            viewCount.textContent = story.views ? story.views.length : 0;
        }

        // Hide all media elements
        const storyImage = document.getElementById('storyImage');
        const storyVideo = document.getElementById('storyVideo');
        const storyText = document.getElementById('storyText');

        if (storyImage) storyImage.style.display = 'none';
        if (storyVideo) storyVideo.style.display = 'none';
        if (storyText) storyText.style.display = 'none';

        // Display appropriate media based on story type
        if (story.type === 'image' && story.media) {
            if (storyImage) {
                storyImage.src = `/${story.media}`;
                storyImage.style.display = 'block';
            }
        } else if (story.type === 'video' && story.media) {
            if (storyVideo) {
                storyVideo.src = `/${story.media}`;
                storyVideo.style.display = 'block';
            }
        } else if (story.type === 'text' || story.content) {
            if (storyText) {
                storyText.textContent = story.content || story.text || 'Text story';
                storyText.style.display = 'flex';
            }
        }

        // Clear any existing timer
        if (this.storyTimer) {
            clearTimeout(this.storyTimer);
        }
        
        // Start progressive timer animation
        this.startProgressiveTimer(story);
    }

    // Start progressive timer with animated progress bar
    startProgressiveTimer(story) {
        const duration = story.type === 'video' ? 15000 : 5000; // 15s for video, 5s for image/text
        const progressBar = document.querySelector('.story-progress-bar.active');
        
        if (progressBar) {
            // Reset animation
            progressBar.style.animation = 'none';
            progressBar.offsetHeight; // Trigger reflow
            progressBar.style.animation = `progressFill ${duration}ms linear forwards`;
        }
        
        // Auto-advance to next story after duration
        this.storyTimer = setTimeout(() => {
            this.nextStory();
        }, duration);
    }

    // Update progress bars
    updateProgressBars() {
        const progressContainer = document.getElementById('storyProgressBars');
        if (!progressContainer) return;

        progressContainer.innerHTML = '';
        
        this.stories.forEach((_, index) => {
            const bar = document.createElement('div');
            bar.className = 'story-progress-bar';
            
            if (index < this.currentStoryIndex) {
                bar.classList.add('completed');
            } else if (index === this.currentStoryIndex) {
                bar.classList.add('active');
            }
            
            progressContainer.appendChild(bar);
        });
    }

    // Navigate to next story
    nextStory() {
        if (this.currentStoryIndex < this.stories.length - 1) {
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
    handleStoryKeyboard(e) {
        if (!document.querySelector('.stories-viewer')) return;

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

    // Close story viewer
    closeStoryViewer() {
        const modal = document.querySelector('.stories-modal');
        if (modal) {
            modal.remove();
        }

        if (this.storyTimer) {
            clearTimeout(this.storyTimer);
            this.storyTimer = null;
        }

        // Remove keyboard listener
        document.removeEventListener('keydown', this.handleStoryKeyboard.bind(this));

        console.log('Story viewer closed');
    }

    // Story actions
    likeStory() {
        const story = this.stories[this.currentStoryIndex];
        if (story) {
            console.log('Liked story:', story._id);
            // Implement like functionality
            this.showSuccess('Story liked!');
        }
    }

    shareStory() {
        const story = this.stories[this.currentStoryIndex];
        if (story) {
            console.log('Shared story:', story._id);
            // Implement share functionality
            this.showSuccess('Story shared!');
        }
    }

    reportStory() {
        const story = this.stories[this.currentStoryIndex];
        if (story) {
            console.log('Reported story:', story._id);
            // Implement report functionality
            this.showSuccess('Story reported!');
        }
    }

    // New story actions
    deleteStory() {
        const story = this.stories[this.currentStoryIndex];
        if (story) {
            if (confirm('Are you sure you want to delete this story? This action cannot be undone.')) {
                console.log('Deleting story:', story._id);
                
                // Remove from stories array
                this.stories.splice(this.currentStoryIndex, 1);
                
                // If no more stories, close viewer
                if (this.stories.length === 0) {
                    this.closeStoryViewer();
                    this.showSuccess('Story deleted!');
                    return;
                }
                
                // Adjust index if needed
                if (this.currentStoryIndex >= this.stories.length) {
                    this.currentStoryIndex = this.stories.length - 1;
                }
                
                // Display next story
                this.displayCurrentStory();
                this.showSuccess('Story deleted!');
                
                // TODO: Implement server-side deletion
                // this.authFetch(`/api/stories/${story._id}`, { method: 'DELETE' });
            }
        }
    }

    archiveStory() {
        const story = this.stories[this.currentStoryIndex];
        if (story) {
            console.log('Archiving story:', story._id);
            
            // Add to archived stories
            this.archivedStories.push(story);
            localStorage.setItem('archivedStories', JSON.stringify(this.archivedStories));
            
            // Remove from current stories
            this.stories.splice(this.currentStoryIndex, 1);
            
            // If no more stories, close viewer
            if (this.stories.length === 0) {
                this.closeStoryViewer();
                this.showSuccess('Story archived!');
                return;
            }
            
            // Adjust index if needed
            if (this.currentStoryIndex >= this.stories.length) {
                this.currentStoryIndex = this.stories.length - 1;
            }
            
            // Display next story
            this.displayCurrentStory();
            this.showSuccess('Story archived!');
            
            // TODO: Implement server-side archiving
            // this.authFetch(`/api/stories/${story._id}/archive`, { method: 'POST' });
        }
    }

    viewStoryViewers() {
        const story = this.stories[this.currentStoryIndex];
        if (story && story.views) {
            // Create viewers modal
            const viewersModal = this.createModal(`
                <div class="story-viewers-modal glass-panel">
                    <div class="viewers-header glass-header">
                        <h3>Story Views (${story.views.length})</h3>
                        <button class="glass-btn" onclick="this.closest('.stories-modal').remove()">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>
                    <div class="viewers-list">
                        ${story.views.map(viewer => `
                            <div class="viewer-item">
                                <img src="${this.getAvatarUrl(viewer)}" alt="${viewer.name}" class="viewer-avatar">
                                <div class="viewer-info">
                                    <div class="viewer-name">${viewer.name || viewer.handle}</div>
                                    <div class="viewer-time">${this.formatTime(viewer.viewedAt)}</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `);
            
            document.body.appendChild(viewersModal);
        } else {
            this.showSuccess('No views yet');
        }
    }
}

// Initialize global stories manager
window.storiesManager = new StoriesManager();