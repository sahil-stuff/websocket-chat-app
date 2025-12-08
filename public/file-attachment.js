// File Attachment Handler for Chat
// Handles file uploads, previews, and sending

class FileAttachmentHandler {
    constructor(options = {}) {
        this.attachBtn = document.getElementById(options.attachBtnId || 'attachBtn');
        this.fileInput = document.getElementById(options.fileInputId || 'fileInput');
        this.previewArea = document.getElementById(options.previewAreaId || 'filePreviewArea');
        this.previewContainer = document.getElementById(options.previewContainerId || 'filePreviewContainer');
        this.clearBtn = document.getElementById(options.clearBtnId || 'clearFiles');
        this.selectedFiles = [];
        this.maxFileSize = 10 * 1024 * 1024; // 10MB
        this.maxFiles = 10;
        
        this.init();
    }
    
    init() {
        if (!this.attachBtn || !this.fileInput) {
            console.warn('File attachment elements not found');
            return;
        }
        
        this.attachBtn.addEventListener('click', () => {
            this.fileInput.click();
        });
        
        this.fileInput.addEventListener('change', (e) => {
            this.handleFileSelection(e.target.files);
        });
        
        if (this.clearBtn) {
            this.clearBtn.addEventListener('click', () => {
                this.clearAllFiles();
            });
        }
        
        // Drag and drop support
        const chatInput = document.querySelector('.custom-chat-input-bar');
        if (chatInput) {
            chatInput.addEventListener('dragover', (e) => {
                e.preventDefault();
                chatInput.style.background = '#f0f4ff';
            });
            
            chatInput.addEventListener('dragleave', (e) => {
                e.preventDefault();
                chatInput.style.background = '';
            });
            
            chatInput.addEventListener('drop', (e) => {
                e.preventDefault();
                chatInput.style.background = '';
                if (e.dataTransfer.files.length > 0) {
                    this.handleFileSelection(e.dataTransfer.files);
                }
            });
        }
    }
    
    handleFileSelection(files) {
        const filesArray = Array.from(files);
        
        // Check max files limit
        if (this.selectedFiles.length + filesArray.length > this.maxFiles) {
            this.showToast(`❌ Maximum ${this.maxFiles} files allowed`, 'error');
            return;
        }
        
        // Validate and add files
        filesArray.forEach(file => {
            if (file.size > this.maxFileSize) {
                this.showToast(`❌ ${file.name} is too large (max 10MB)`, 'error');
                return;
            }
            
            this.selectedFiles.push(file);
        });
        
        // Reset file input
        this.fileInput.value = '';
        
        // Update preview
        this.updatePreview();
        
        // Show preview area
        if (this.selectedFiles.length > 0 && this.previewArea) {
            this.previewArea.style.display = 'block';
        }
    }
    
    updatePreview() {
        if (!this.previewContainer) return;
        
        this.previewContainer.innerHTML = '';
        
        this.selectedFiles.forEach((file, index) => {
            const filePreview = this.createFilePreview(file, index);
            this.previewContainer.appendChild(filePreview);
        });
    }
    
    createFilePreview(file, index) {
        const preview = document.createElement('div');
        preview.style.cssText = 'position:relative;width:80px;height:80px;border-radius:8px;overflow:hidden;border:2px solid #e0e0e0;background:#fff;';
        
        const fileType = this.getFileType(file);
        const fileIcon = this.getFileIcon(fileType);
        
        if (fileType === 'image') {
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            img.style.cssText = 'width:100%;height:100%;object-fit:cover;';
            preview.appendChild(img);
        } else {
            preview.innerHTML = `
                <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:8px;">
                    <div style="font-size:24px;margin-bottom:4px;">${fileIcon}</div>
                    <div style="font-size:0.7rem;color:#666;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;width:100%;">${file.name.substring(0, 10)}...</div>
                </div>
            `;
        }
        
        // File size badge
        const sizeBadge = document.createElement('div');
        sizeBadge.textContent = this.formatFileSize(file.size);
        sizeBadge.style.cssText = 'position:absolute;bottom:0;left:0;right:0;background:rgba(0,0,0,0.7);color:white;font-size:0.65rem;padding:2px 4px;text-align:center;';
        preview.appendChild(sizeBadge);
        
        // Remove button
        const removeBtn = document.createElement('button');
        removeBtn.innerHTML = '✕';
        removeBtn.style.cssText = 'position:absolute;top:2px;right:2px;width:20px;height:20px;border-radius:50%;background:#e53935;color:white;border:none;cursor:pointer;font-size:12px;font-weight:bold;display:flex;align-items:center;justify-content:center;';
        removeBtn.onclick = () => {
            this.removeFile(index);
        };
        preview.appendChild(removeBtn);
        
        return preview;
    }
    
    getFileType(file) {
        const type = file.type;
        if (type.startsWith('image/')) return 'image';
        if (type.startsWith('video/')) return 'video';
        if (type.startsWith('audio/')) return 'audio';
        if (type.includes('pdf')) return 'pdf';
        if (type.includes('word') || type.includes('document')) return 'document';
        if (type.includes('sheet') || type.includes('excel')) return 'spreadsheet';
        if (type.includes('zip') || type.includes('rar') || type.includes('archive')) return 'archive';
        return 'file';
    }
    
    getFileIcon(fileType) {
        const icons = {
            image: '🖼️',
            video: '🎥',
            audio: '🎵',
            pdf: '📄',
            document: '📝',
            spreadsheet: '📊',
            archive: '📦',
            file: '📎'
        };
        return icons[fileType] || '📎';
    }
    
    formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }
    
    removeFile(index) {
        this.selectedFiles.splice(index, 1);
        this.updatePreview();
        
        if (this.selectedFiles.length === 0 && this.previewArea) {
            this.previewArea.style.display = 'none';
        }
    }
    
    clearAllFiles() {
        this.selectedFiles = [];
        if (this.previewContainer) {
            this.previewContainer.innerHTML = '';
        }
        if (this.previewArea) {
            this.previewArea.style.display = 'none';
        }
    }
    
    async uploadFiles(chatId, handle, isGroupChat = false) {
        if (this.selectedFiles.length === 0) return [];
        
        const formData = new FormData();
        this.selectedFiles.forEach((file, index) => {
            formData.append('files', file);
        });
        formData.append('chatId', chatId);
        formData.append('handle', handle);
        formData.append('isGroupChat', isGroupChat);
        
        try {
            const endpoint = isGroupChat ? '/api/upload-group-files' : '/api/upload-chat-files';
            const token = localStorage.getItem('token');
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });
            
            if (!response.ok) {
                console.error('Upload response not OK:', response.status, response.statusText);
                const errorText = await response.text();
                console.error('Upload error response:', errorText);
                this.showToast('❌ Upload failed: ' + response.statusText, 'error');
                return [];
            }
            
            const data = await response.json();
            console.log('Upload response data:', data);
            
            if (data.success && Array.isArray(data.files)) {
                this.clearAllFiles();
                return data.files; // Array of file objects
            } else {
                console.error('Upload failed:', data);
                this.showToast('❌ ' + (data.message || 'File upload failed'), 'error');
                return [];
            }
        } catch (error) {
            console.error('File upload error:', error);
            this.showToast('❌ Error uploading files', 'error');
            return [];
        }
    }
    
    getSelectedFiles() {
        return this.selectedFiles;
    }
    
    hasFiles() {
        return this.selectedFiles.length > 0;
    }
    
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast-notification ${type}`;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            background: ${type === 'error' ? '#e53935' : '#4caf50'};
            color: white;
            border-radius: 8px;
            z-index: 10000;
            animation: slideIn 0.3s ease-out;
        `;
        toast.textContent = message;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FileAttachmentHandler;
}
