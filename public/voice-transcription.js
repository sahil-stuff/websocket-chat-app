// Voice Transcription Service for Video/Voice Calls
class VoiceTranscriptionService {
    constructor() {
        this.recognition = null;
        this.isTranscribing = false;
        this.transcriptBuffer = [];
        this.onTranscriptCallback = null;
        this.language = 'en-US';
        this.isSupported = this.checkSupport();
    }

    checkSupport() {
        return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    }

    initialize(onTranscriptCallback) {
        if (!this.isSupported) {
            console.warn('Speech recognition not supported in this browser');
            return false;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        this.recognition = new SpeechRecognition();
        this.onTranscriptCallback = onTranscriptCallback;

        // Configure recognition
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = this.language;
        this.recognition.maxAlternatives = 1;

        // Event handlers
        this.recognition.onstart = () => {
            console.log('🎤 Voice transcription started');
            this.isTranscribing = true;
        };

        this.recognition.onresult = (event) => {
            let interimTranscript = '';
            let finalTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalTranscript += transcript;
                } else {
                    interimTranscript += transcript;
                }
            }

            if (this.onTranscriptCallback) {
                this.onTranscriptCallback({
                    final: finalTranscript,
                    interim: interimTranscript,
                    timestamp: new Date().toISOString()
                });
            }
        };

        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            if (event.error === 'no-speech') {
                // Restart recognition after brief pause
                setTimeout(() => {
                    if (this.isTranscribing) {
                        this.recognition.start();
                    }
                }, 1000);
            }
        };

        this.recognition.onend = () => {
            console.log('🎤 Voice transcription ended');
            if (this.isTranscribing) {
                // Restart recognition to keep it continuous
                setTimeout(() => {
                    if (this.isTranscribing) {
                        this.recognition.start();
                    }
                }, 100);
            }
        };

        return true;
    }

    startTranscription() {
        if (!this.recognition || this.isTranscribing) return false;
        
        try {
            this.recognition.start();
            return true;
        } catch (error) {
            console.error('Failed to start transcription:', error);
            return false;
        }
    }

    stopTranscription() {
        if (!this.recognition || !this.isTranscribing) return;
        
        this.isTranscribing = false;
        this.recognition.stop();
    }

    setLanguage(language) {
        this.language = language;
        if (this.recognition) {
            this.recognition.lang = language;
        }
    }

    getTranscriptHistory() {
        return this.transcriptBuffer;
    }

    clearTranscriptHistory() {
        this.transcriptBuffer = [];
    }

    saveTranscript(transcript) {
        this.transcriptBuffer.push({
            text: transcript,
            timestamp: new Date().toISOString(),
            speaker: 'local' // Will be enhanced to detect different speakers
        });
    }
}

// Export for use in video calls
window.VoiceTranscriptionService = VoiceTranscriptionService;