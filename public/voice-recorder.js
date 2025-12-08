// Voice Recording Module
let mediaRecorder;
let audioChunks = [];
let recordingStartTime;
let timerInterval;
let audioStream;

// Initialize voice recording
function initVoiceRecorder() {
    const voiceBtn = document.getElementById('voiceBtn');
    if (!voiceBtn) return;
    
    voiceBtn.addEventListener('click', startRecording);
}

// Start recording
async function startRecording() {
    try {
        // Request microphone permission
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        // Create media recorder
        mediaRecorder = new MediaRecorder(audioStream, {
            mimeType: 'audio/webm;codecs=opus'
        });
        
        audioChunks = [];
        
        // Collect audio data
        mediaRecorder.addEventListener('dataavailable', event => {
            audioChunks.push(event.data);
        });
        
        // Handle recording stop
        mediaRecorder.addEventListener('stop', handleRecordingStop);
        
        // Start recording
        mediaRecorder.start();
        recordingStartTime = Date.now();
        
        // Show recording UI
        const recordingIndicator = document.getElementById('recordingIndicator');
        recordingIndicator.style.display = 'block';
        document.getElementById('chatForm').style.display = 'none';
        
        // Attach event listeners to buttons NOW (since they're now visible)
        const buttons = recordingIndicator.querySelectorAll('button');
        if (buttons.length >= 2) {
            // Remove any existing listeners first
            const cancelBtn = buttons[0];
            const sendBtn = buttons[1];
            
            // Clone and replace to remove old listeners
            const newCancelBtn = cancelBtn.cloneNode(true);
            const newSendBtn = sendBtn.cloneNode(true);
            cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
            sendBtn.parentNode.replaceChild(newSendBtn, sendBtn);
            
            // Add fresh listeners with immediate feedback
            newCancelBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Cancel button clicked');
                newCancelBtn.style.opacity = '0.5'; // Visual feedback
                window.cancelRecording();
            });
            
            newSendBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Send button clicked');
                newSendBtn.style.opacity = '0.5'; // Visual feedback
                window.stopRecording();
            });
            
            // Test the buttons programmatically
            newCancelBtn.style.pointerEvents = 'auto';
            newCancelBtn.style.cursor = 'pointer';
            newSendBtn.style.pointerEvents = 'auto';
            newSendBtn.style.cursor = 'pointer';
            
            console.log('Event listeners attached to recording buttons');
            console.log('Cancel button:', newCancelBtn);
            console.log('Send button:', newSendBtn);
        }
        
        // Start timer
        updateTimer();
        timerInterval = setInterval(updateTimer, 1000);
        
    } catch (error) {
        console.error('Error starting recording:', error);
        alert('Could not access microphone. Please allow microphone permission.');
    }
}

// Stop recording
function stopRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
        clearInterval(timerInterval);
        
        // Stop all audio tracks
        if (audioStream) {
            audioStream.getTracks().forEach(track => track.stop());
        }
    }
}

// Cancel recording
window.cancelRecording = function() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
        clearInterval(timerInterval);
        
        // Stop all audio tracks
        if (audioStream) {
            audioStream.getTracks().forEach(track => track.stop());
        }
        
        // Clear chunks
        audioChunks = [];
    }
    
    // Hide recording UI
    document.getElementById('recordingIndicator').style.display = 'none';
    document.getElementById('chatForm').style.display = 'flex';
};

// Make stopRecording globally accessible
window.stopRecording = stopRecording;

// Update recording timer
function updateTimer() {
    const elapsed = Math.floor((Date.now() - recordingStartTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    document.getElementById('recordingTimer').textContent = 
        `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// Handle recording stop
async function handleRecordingStop() {
    console.log('Recording stopped, audio chunks:', audioChunks.length);
    
    // Hide recording UI
    document.getElementById('recordingIndicator').style.display = 'none';
    document.getElementById('chatForm').style.display = 'flex';
    
    if (audioChunks.length === 0) {
        console.error('No audio chunks recorded');
        return;
    }
    
    // Create audio blob
    const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
    const duration = Math.floor((Date.now() - recordingStartTime) / 1000);
    
    console.log('Audio blob created:', { size: audioBlob.size, duration });
    
    // Upload audio
    await uploadAudio(audioBlob, duration);
}

// Upload audio file
async function uploadAudio(audioBlob, duration) {
    try {
        console.log('Uploading audio...', { size: audioBlob.size, duration });
        
        const formData = new FormData();
        formData.append('audio', audioBlob, 'voice-message.webm');
        formData.append('duration', duration);
        
        // Upload to server with JWT auth
        const token = localStorage.getItem('token');
        const uploadResponse = await fetch('/api/upload-audio', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        
        console.log('Upload response status:', uploadResponse.status);
        
        const uploadData = await uploadResponse.json();
        console.log('Upload response data:', uploadData);
        
        if (!uploadData.success) {
            throw new Error(uploadData.message || 'Upload failed');
        }
        
        // Send voice message
        await sendVoiceMessage(uploadData.audioPath, duration);
        
    } catch (error) {
        console.error('Error uploading audio:', error);
        alert('Failed to send voice message: ' + error.message);
    }
}

// Send voice message
async function sendVoiceMessage(audioPath, duration) {
    const chatHandle = localStorage.chatHandle;
    const activeChatId = localStorage.getItem('activeChatId');
    
    if (!chatHandle || !activeChatId) {
        alert('Chat session invalid. Please refresh the page.');
        console.error('Missing chatHandle or activeChatId:', { chatHandle, activeChatId });
        return;
    }
    
    try {
        console.log('Sending voice message:', { chatHandle, activeChatId, audioPath, duration });
        
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/messages/${activeChatId}`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                sender: chatHandle,
                text: '🎤 Voice message',
                audio: audioPath,
                audioDuration: duration
            })
        });
        
        console.log('Send message response status:', response.status);
        
        const data = await response.json();
        console.log('Send message response data:', data);
        
        if (!data.success) {
            throw new Error(data.message || 'Failed to send message');
        }
        
        console.log('Voice message sent successfully!');
        showToast('Voice message sent!', 'success');
        
    } catch (error) {
        console.error('Error sending voice message:', error);
        showToast('Failed to send voice message', 'error');
    }
}

// Show toast notification
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast-notification ${type}`;
    toast.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            ${type === 'success' ? 
                '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>' :
                '<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>'
            }
        </svg>
        <span>${message}</span>
    `;
    document.body.appendChild(toast);
    
    // Remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initVoiceRecorder);
} else {
    initVoiceRecorder();
}
