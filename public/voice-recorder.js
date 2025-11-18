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
        document.getElementById('recordingIndicator').style.display = 'block';
        document.getElementById('chatForm').style.display = 'none';
        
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
    // Hide recording UI
    document.getElementById('recordingIndicator').style.display = 'none';
    document.getElementById('chatForm').style.display = 'flex';
    
    if (audioChunks.length === 0) return;
    
    // Create audio blob
    const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
    const duration = Math.floor((Date.now() - recordingStartTime) / 1000);
    
    // Upload audio
    await uploadAudio(audioBlob, duration);
}

// Upload audio file
async function uploadAudio(audioBlob, duration) {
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
        await sendVoiceMessage(uploadData.audioPath, duration);
        
    } catch (error) {
        console.error('Error uploading audio:', error);
        alert('Failed to send voice message: ' + error.message);
    }
}

// Send voice message
async function sendVoiceMessage(audioPath, duration) {
    const chatHandle = localStorage.chatHandle;
    const otherUser = localStorage.otherUser;
    
    if (!chatHandle || !otherUser) {
        alert('Chat session invalid');
        return;
    }
    
    try {
        const response = await fetch(`/api/messages/${window.currentChatId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                sender: chatHandle,
                text: '🎤 Voice message',
                audio: audioPath,
                audioDuration: duration
            })
        });
        
        const data = await response.json();
        
        if (!data.success) {
            throw new Error(data.message || 'Failed to send message');
        }
        
        console.log('Voice message sent successfully');
        
    } catch (error) {
        console.error('Error sending voice message:', error);
        alert('Failed to send voice message: ' + error.message);
    }
}

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initVoiceRecorder);
} else {
    initVoiceRecorder();
}
