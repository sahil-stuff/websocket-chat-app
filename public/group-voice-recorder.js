// Voice Recording Module for Group Chat
let groupMediaRecorder;
let groupAudioChunks = [];
let groupRecordingStartTime;
let groupTimerInterval;
let groupAudioStream;

// Initialize voice recording
function initGroupVoiceRecorder() {
    const voiceBtn = document.getElementById('groupVoiceBtn');
    if (!voiceBtn) return;
    
    voiceBtn.addEventListener('click', startGroupRecording);
}

// Start recording
async function startGroupRecording() {
    try {
        // Request microphone permission
        groupAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        // Create media recorder
        groupMediaRecorder = new MediaRecorder(groupAudioStream, {
            mimeType: 'audio/webm;codecs=opus'
        });
        
        groupAudioChunks = [];
        
        // Collect audio data
        groupMediaRecorder.addEventListener('dataavailable', event => {
            groupAudioChunks.push(event.data);
        });
        
        // Handle recording stop
        groupMediaRecorder.addEventListener('stop', handleGroupRecordingStop);
        
        // Start recording
        groupMediaRecorder.start();
        groupRecordingStartTime = Date.now();
        
        // Show recording UI
        const groupRecordingIndicator = document.getElementById('groupRecordingIndicator');
        groupRecordingIndicator.style.display = 'block';
        document.getElementById('groupChatForm').style.display = 'none';
        
        // Attach event listeners to buttons NOW (since they're now visible)
        const buttons = groupRecordingIndicator.querySelectorAll('button');
        if (buttons.length >= 2) {
            // Remove any existing listeners first
            const cancelBtn = buttons[0];
            const sendBtn = buttons[1];
            
            // Clone and replace to remove old listeners
            const newCancelBtn = cancelBtn.cloneNode(true);
            const newSendBtn = sendBtn.cloneNode(true);
            cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
            sendBtn.parentNode.replaceChild(newSendBtn, sendBtn);
            
            // Add fresh listeners
            newCancelBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Cancel button clicked (group)');
                window.cancelGroupRecording();
            });
            
            newSendBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Send button clicked (group)');
                window.stopGroupRecording();
            });
            
            console.log('Event listeners attached to group recording buttons');
        }
        
        // Start timer
        updateGroupTimer();
        groupTimerInterval = setInterval(updateGroupTimer, 1000);
        
    } catch (error) {
        console.error('Error starting recording:', error);
        alert('Could not access microphone. Please allow microphone permission.');
    }
}

// Stop recording
function stopGroupRecording() {
    if (groupMediaRecorder && groupMediaRecorder.state !== 'inactive') {
        groupMediaRecorder.stop();
        clearInterval(groupTimerInterval);
        
        // Stop all audio tracks
        if (groupAudioStream) {
            groupAudioStream.getTracks().forEach(track => track.stop());
        }
    }
}

// Cancel recording
window.cancelGroupRecording = function() {
    if (groupMediaRecorder && groupMediaRecorder.state !== 'inactive') {
        groupMediaRecorder.stop();
        clearInterval(groupTimerInterval);
        
        // Stop all audio tracks
        if (groupAudioStream) {
            groupAudioStream.getTracks().forEach(track => track.stop());
        }
        
        // Clear chunks
        groupAudioChunks = [];
    }
    
    // Hide recording UI
    document.getElementById('groupRecordingIndicator').style.display = 'none';
    document.getElementById('groupChatForm').style.display = 'flex';
};

// Make stopGroupRecording globally accessible
window.stopGroupRecording = stopGroupRecording;

// Update recording timer
function updateGroupTimer() {
    const elapsed = Math.floor((Date.now() - groupRecordingStartTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    document.getElementById('groupRecordingTimer').textContent = 
        `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// Handle recording stop
async function handleGroupRecordingStop() {
    // Hide recording UI
    document.getElementById('groupRecordingIndicator').style.display = 'none';
    document.getElementById('groupChatForm').style.display = 'flex';
    
    if (groupAudioChunks.length === 0) return;
    
    // Create audio blob
    const audioBlob = new Blob(groupAudioChunks, { type: 'audio/webm' });
    const duration = Math.floor((Date.now() - groupRecordingStartTime) / 1000);
    
    // Upload audio
    await uploadGroupAudio(audioBlob, duration);
}

// Upload audio file
async function uploadGroupAudio(audioBlob, duration) {
    try {
        const formData = new FormData();
        formData.append('audio', audioBlob, 'voice-message.webm');
        formData.append('duration', duration);
        
        // Upload to server
        const uploadResponse = await fetch('/api/upload-audio', {
            method: 'POST',
            body: formData
        });
        
        const uploadData = await uploadResponse.json();
        
        if (!uploadData.success) {
            throw new Error(uploadData.message || 'Upload failed');
        }
        
        // Send voice message
        await sendGroupVoiceMessage(uploadData.audioPath, duration);
        
    } catch (error) {
        console.error('Error uploading audio:', error);
        alert('Failed to send voice message: ' + error.message);
    }
}

// Send voice message to group
async function sendGroupVoiceMessage(audioPath, duration) {
    const urlParams = new URLSearchParams(window.location.search);
    const groupId = urlParams.get('groupId');
    const handle = localStorage.chatHandle;
    
    console.log('Sending group voice message:', { groupId, handle, audioPath, duration });
    
    if (!groupId || !handle) {
        alert('Invalid group session. Please refresh the page.');
        console.error('Missing groupId or handle:', { groupId, handle });
        return;
    }
    
    try {
        const response = await fetch(`/api/groups/${groupId}/message`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                sender: handle,
                text: '🎤 Voice message',
                audio: audioPath,
                audioDuration: duration
            })
        });
        
        console.log('Send response status:', response.status);
        
        const data = await response.json();
        console.log('Send response data:', data);
        
        if (!data.success) {
            throw new Error(data.message || 'Failed to send message');
        }
        
        console.log('Group voice message sent successfully!');
        showGroupToast('Voice message sent!', 'success');
        
    } catch (error) {
        console.error('Error sending group voice message:', error);
        showGroupToast('Failed to send voice message', 'error');
    }
}

// Show toast notification
function showGroupToast(message, type = 'success') {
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
    document.addEventListener('DOMContentLoaded', initGroupVoiceRecorder);
} else {
    initGroupVoiceRecorder();
}
