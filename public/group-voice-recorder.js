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
        document.getElementById('groupRecordingIndicator').style.display = 'block';
        document.getElementById('groupChatForm').style.display = 'none';
        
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
    
    if (!groupId || !handle) {
        alert('Invalid group session');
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
        
        const data = await response.json();
        
        if (!data.success) {
            throw new Error(data.message || 'Failed to send message');
        }
        
        console.log('Group voice message sent successfully');
        
    } catch (error) {
        console.error('Error sending group voice message:', error);
        alert('Failed to send voice message: ' + error.message);
    }
}

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGroupVoiceRecorder);
} else {
    initGroupVoiceRecorder();
}
