/**
 * Invite Modal Component
 * 
 * Modal for sharing meeting invite link with QR code
 */

import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import GlassModal from '../ui/GlassModal';
import toast from 'react-hot-toast';
import QRCode from 'qrcode';

const InviteModal = ({ isOpen, onClose, meetingId, meetingTitle }) => {
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [copied, setCopied] = useState(false);
  
  const meetingLink = `${window.location.origin}/meetings/${meetingId}`;

  // Generate QR code
  useEffect(() => {
    if (isOpen && meetingId) {
      QRCode.toDataURL(meetingLink, {
        width: 256,
        margin: 2,
        color: {
          dark: '#0d59f2',
          light: '#ffffff'
        }
      })
        .then(url => setQrCodeUrl(url))
        .catch(err => console.error('Error generating QR code:', err));
    }
  }, [isOpen, meetingId, meetingLink]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(meetingLink);
    setCopied(true);
    toast.success('Meeting link copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: meetingTitle || 'Join my meeting',
          text: `Join me in this meeting: ${meetingTitle || 'Meeting'}`,
          url: meetingLink
        });
        toast.success('Shared successfully!');
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Error sharing:', error);
          toast.error('Failed to share');
        }
      }
    } else {
      // Fallback: copy to clipboard
      handleCopyLink();
    }
  };

  const handleDownloadQR = () => {
    if (!qrCodeUrl) return;
    
    const link = document.createElement('a');
    link.download = `meeting-${meetingId}-qr.png`;
    link.href = qrCodeUrl;
    link.click();
    toast.success('QR code downloaded!');
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title="Invite Others"
      size="md"
    >
      <div className="space-y-6">
        {/* Meeting Info */}
        <div className="text-center">
          <p className="text-sm text-slate-400 mb-2">
            Share this link to invite others to join
          </p>
          {meetingTitle && (
            <h3 className="text-lg font-bold text-white mb-4">{meetingTitle}</h3>
          )}
        </div>

        {/* QR Code */}
        <div className="flex justify-center">
          <div className="bg-white p-4 rounded-xl">
            {qrCodeUrl ? (
              <img 
                src={qrCodeUrl} 
                alt="Meeting QR Code" 
                className="w-64 h-64"
              />
            ) : (
              <div className="w-64 h-64 flex items-center justify-center bg-slate-100">
                <span className="material-symbols-outlined text-4xl text-slate-400 animate-spin">
                  progress_activity
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Download QR Button */}
        <button
          onClick={handleDownloadQR}
          disabled={!qrCodeUrl}
          className="w-full py-2 px-4 rounded-lg bg-slate-800 border border-slate-700 text-white text-sm font-medium hover:bg-slate-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-sm">download</span>
          Download QR Code
        </button>

        {/* Meeting Link */}
        <div>
          <label className="block text-sm font-medium mb-2 text-white">Meeting Link</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={meetingLink}
              readOnly
              className="flex-1 px-4 py-3 rounded-lg bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-primary"
              onClick={(e) => e.target.select()}
            />
            <button
              onClick={handleCopyLink}
              className={`px-4 py-3 rounded-lg font-medium transition-all flex items-center gap-2 ${
                copied
                  ? 'bg-green-500 text-white'
                  : 'bg-primary text-white hover:bg-primary/90'
              }`}
            >
              <span className="material-symbols-outlined text-sm">
                {copied ? 'check' : 'content_copy'}
              </span>
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        {/* Share Button */}
        <button
          onClick={handleShare}
          className="w-full py-3 px-4 rounded-lg bg-primary text-white font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined">share</span>
          Share Meeting Link
        </button>

        {/* Social Share Options */}
        <div>
          <p className="text-xs text-slate-400 text-center mb-3">Or share via</p>
          <div className="flex justify-center gap-3">
            {/* WhatsApp */}
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Join my meeting: ${meetingLink}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-12 h-12 rounded-full bg-[#25D366] hover:bg-[#20BA5A] flex items-center justify-center transition-all"
              title="Share on WhatsApp"
            >
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
              </svg>
            </a>

            {/* Telegram */}
            <a
              href={`https://t.me/share/url?url=${encodeURIComponent(meetingLink)}&text=${encodeURIComponent('Join my meeting')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-12 h-12 rounded-full bg-[#0088cc] hover:bg-[#0077b5] flex items-center justify-center transition-all"
              title="Share on Telegram"
            >
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
              </svg>
            </a>

            {/* Email */}
            <a
              href={`mailto:?subject=${encodeURIComponent('Join my meeting')}&body=${encodeURIComponent(`Join me in this meeting: ${meetingLink}`)}`}
              className="w-12 h-12 rounded-full bg-slate-700 hover:bg-slate-600 flex items-center justify-center transition-all"
              title="Share via Email"
            >
              <span className="material-symbols-outlined text-white">email</span>
            </a>

            {/* Copy Link */}
            <button
              onClick={handleCopyLink}
              className="w-12 h-12 rounded-full bg-slate-700 hover:bg-slate-600 flex items-center justify-center transition-all"
              title="Copy Link"
            >
              <span className="material-symbols-outlined text-white">link</span>
            </button>
          </div>
        </div>
      </div>
    </GlassModal>
  );
};

InviteModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  meetingId: PropTypes.string.isRequired,
  meetingTitle: PropTypes.string
};

export default InviteModal;
