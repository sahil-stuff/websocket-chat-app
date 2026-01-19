import { useMemo } from 'react';

// File type icons mapping
const FILE_TYPE_ICONS = {
  pdf: '📄',
  image: '🖼️',
  video: '🎬',
  audio: '🎵',
  document: '📝',
  archive: '📦',
  unknown: '📎',
};

// Get file type category
const getFileTypeCategory = (file) => {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();

  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/')) return 'video';
  if (type.startsWith('audio/')) return 'audio';
  if (type.includes('pdf') || name.endsWith('.pdf')) return 'pdf';
  if (
    type.includes('document') ||
    type.includes('word') ||
    type.includes('text') ||
    name.match(/\.(doc|docx|txt|rtf)$/)
  ) return 'document';
  if (
    type.includes('zip') ||
    type.includes('compressed') ||
    name.match(/\.(zip|rar|7z|tar|gz)$/)
  ) return 'archive';
  
  return 'unknown';
};

// Format file size
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

export default function FilePreview({ files, onRemoveFile, uploadProgress }) {
  if (!files || files.length === 0) return null;

  return (
    <div className="mb-2 space-y-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
          {files.length} file{files.length > 1 ? 's' : ''} selected
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
        {files.map((file, index) => {
          const fileType = getFileTypeCategory(file);
          const icon = FILE_TYPE_ICONS[fileType];
          const progress = uploadProgress?.[index];
          const isUploading = progress !== undefined && progress < 100;

          return (
            <div
              key={`${file.name}-${index}`}
              className="relative bg-gray-50 dark:bg-gray-700 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-600 group"
            >
              {/* Preview/Icon */}
              <div className="aspect-square relative">
                {fileType === 'image' ? (
                  <img
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-600 dark:to-gray-700">
                    <span className="text-5xl" role="img" aria-label={fileType}>
                      {icon}
                    </span>
                  </div>
                )}

                {/* Upload Progress Overlay */}
                {isUploading && (
                  <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <div className="text-center">
                      <div className="w-12 h-12 rounded-full border-4 border-white border-t-transparent animate-spin mb-2"></div>
                      <span className="text-white text-xs font-semibold">{progress}%</span>
                    </div>
                  </div>
                )}

                {/* Progress Bar */}
                {isUploading && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-300 dark:bg-gray-600">
                    <div
                      className="h-full bg-primary-500 transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                )}

                {/* Remove Button */}
                {!isUploading && (
                  <button
                    onClick={() => onRemoveFile(index)}
                    className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                    title="Remove file"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              {/* File Info */}
              <div className="p-2 border-t border-gray-200 dark:border-gray-600">
                <p className="text-xs font-medium text-gray-700 dark:text-gray-200 truncate" title={file.name}>
                  {file.name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {formatFileSize(file.size)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
