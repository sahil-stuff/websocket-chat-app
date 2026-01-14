import { useState, useRef } from 'react';
import uploadService from '../services/uploadService';

export default function FileUpload({
  onUploadComplete,
  onUploadError,
  accept = '*/*',
  multiple = false,
  maxFiles = 5,
  type = 'general',
  showPreview = true,
  className = '',
}) {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [previews, setPreviews] = useState({});
  const fileInputRef = useRef(null);

  const handleFileSelect = async (e) => {
    const selectedFiles = Array.from(e.target.files);
    
    if (multiple && selectedFiles.length + files.length > maxFiles) {
      if (onUploadError) {
        onUploadError(`Maximum ${maxFiles} files allowed`);
      }
      return;
    }

    // Validate files
    const validFiles = [];
    for (const file of selectedFiles) {
      const validation = uploadService.validateFile(file, type);
      if (validation.valid) {
        validFiles.push(file);
        
        // Generate preview
        if (showPreview) {
          generatePreview(file);
        }
      } else {
        if (onUploadError) {
          onUploadError(`${file.name}: ${validation.error}`);
        }
      }
    }

    setFiles((prev) => (multiple ? [...prev, ...validFiles] : validFiles));
  };

  const generatePreview = (file) => {
    const fileCategory = uploadService.getFileCategory(file.type);

    if (fileCategory === 'image') {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviews((prev) => ({
          ...prev,
          [file.name]: { type: 'image', url: e.target.result },
        }));
      };
      reader.readAsDataURL(file);
    } else if (fileCategory === 'video') {
      const url = URL.createObjectURL(file);
      setPreviews((prev) => ({
        ...prev,
        [file.name]: { type: 'video', url },
      }));
    } else {
      setPreviews((prev) => ({
        ...prev,
        [file.name]: { type: 'file', icon: getFileIcon(file.type) },
      }));
    }
  };

  const getFileIcon = (mimeType) => {
    if (mimeType.includes('pdf')) return '📄';
    if (mimeType.includes('word')) return '📝';
    if (mimeType.includes('sheet') || mimeType.includes('excel')) return '📊';
    if (mimeType.includes('zip') || mimeType.includes('rar')) return '🗜️';
    if (mimeType.includes('audio')) return '🎵';
    return '📎';
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setUploading(true);

    try {
      const uploadPromises = files.map((file) =>
        uploadService.uploadFile(file, {
          type,
          onProgress: (progress) => {
            setUploadProgress((prev) => ({
              ...prev,
              [file.name]: progress,
            }));
          },
        })
      );

      const results = await Promise.all(uploadPromises);

      if (onUploadComplete) {
        onUploadComplete(multiple ? results : results[0]);
      }

      // Clear files after successful upload
      setFiles([]);
      setPreviews({});
      setUploadProgress({});
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Upload failed:', error);
      if (onUploadError) {
        onUploadError(error.message || 'Upload failed');
      }
    } finally {
      setUploading(false);
    }
  };

  const removeFile = (fileName) => {
    setFiles((prev) => prev.filter((f) => f.name !== fileName));
    setPreviews((prev) => {
      const newPreviews = { ...prev };
      delete newPreviews[fileName];
      return newPreviews;
    });
    setUploadProgress((prev) => {
      const newProgress = { ...prev };
      delete newProgress[fileName];
      return newProgress;
    });
  };

  return (
    <div className={className}>
      {/* File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Upload Button */}
      {files.length === 0 ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 hover:border-primary-500 dark:hover:border-primary-400 transition-colors text-center dark:bg-gray-800/50"
        >
          <svg className="w-12 h-12 mx-auto mb-4 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <p className="text-gray-600 dark:text-gray-300 font-medium">Click to upload files</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {multiple ? `Up to ${maxFiles} files` : 'Single file'}
          </p>
        </button>
      ) : (
        <div className="space-y-3">
          {/* File Previews */}
          {files.map((file) => (
            <div key={file.name} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
              <div className="flex items-center space-x-4">
                {/* Preview */}
                {showPreview && previews[file.name] && (
                  <div className="flex-shrink-0">
                    {previews[file.name].type === 'image' ? (
                      <img
                        src={previews[file.name].url}
                        alt={file.name}
                        className="w-16 h-16 object-cover rounded"
                      />
                    ) : previews[file.name].type === 'video' ? (
                      <video
                        src={previews[file.name].url}
                        className="w-16 h-16 object-cover rounded"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-gray-200 dark:bg-gray-600 rounded flex items-center justify-center text-3xl">
                        {previews[file.name].icon}
                      </div>
                    )}
                  </div>
                )}

                {/* File Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate dark:text-white">{file.name}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {uploadService.formatBytes(file.size)}
                  </p>

                  {/* Progress Bar */}
                  {uploading && uploadProgress[file.name] !== undefined && (
                    <div className="mt-2">
                      <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                        <div
                          className="bg-primary-600 dark:bg-primary-500 h-2 rounded-full transition-all"
                          style={{ width: `${uploadProgress[file.name]}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        {uploadProgress[file.name]}%
                      </p>
                    </div>
                  )}
                </div>

                {/* Remove Button */}
                {!uploading && (
                  <button
                    type="button"
                    onClick={() => removeFile(file.name)}
                    className="p-2 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full"
                  >
                    <svg className="w-5 h-5 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          ))}

          {/* Actions */}
          <div className="flex items-center space-x-3">
            {multiple && files.length < maxFiles && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary"
                disabled={uploading}
              >
                Add More
              </button>
            )}
            <button
              type="button"
              onClick={handleUpload}
              disabled={uploading || files.length === 0}
              className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
