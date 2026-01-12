import { useState, useCallback } from 'react';
import uploadService from '../services/uploadService';

export default function useFileUpload(options = {}) {
  const {
    type = 'general',
    multiple = false,
    maxFiles = 5,
    autoUpload = false,
    onSuccess,
    onError,
  } = options;

  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [uploadedFiles, setUploadedFiles] = useState([]);

  const selectFiles = useCallback(
    (selectedFiles) => {
      const fileArray = Array.from(selectedFiles);

      if (multiple && fileArray.length + files.length > maxFiles) {
        if (onError) {
          onError(`Maximum ${maxFiles} files allowed`);
        }
        return;
      }

      const validFiles = fileArray.filter((file) => {
        const validation = uploadService.validateFile(file, type);
        if (!validation.valid) {
          if (onError) {
            onError(`${file.name}: ${validation.error}`);
          }
          return false;
        }
        return true;
      });

      setFiles((prev) => (multiple ? [...prev, ...validFiles] : validFiles));

      if (autoUpload && validFiles.length > 0) {
        uploadFiles(validFiles);
      }
    },
    [files, multiple, maxFiles, type, autoUpload, onError]
  );

  const uploadFiles = useCallback(
    async (filesToUpload = files) => {
      if (filesToUpload.length === 0) return;

      setUploading(true);

      try {
        const uploadPromises = filesToUpload.map((file) =>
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
        setUploadedFiles(results);

        if (onSuccess) {
          onSuccess(multiple ? results : results[0]);
        }

        // Clear files after successful upload
        clearFiles();
      } catch (error) {
        console.error('Upload failed:', error);
        if (onError) {
          onError(error.message || 'Upload failed');
        }
      } finally {
        setUploading(false);
      }
    },
    [files, type, multiple, onSuccess, onError]
  );

  const removeFile = useCallback((fileName) => {
    setFiles((prev) => prev.filter((f) => f.name !== fileName));
    setUploadProgress((prev) => {
      const newProgress = { ...prev };
      delete newProgress[fileName];
      return newProgress;
    });
  }, []);

  const clearFiles = useCallback(() => {
    setFiles([]);
    setUploadProgress({});
  }, []);

  const reset = useCallback(() => {
    setFiles([]);
    setUploadProgress({});
    setUploadedFiles([]);
    setUploading(false);
  }, []);

  return {
    files,
    uploading,
    uploadProgress,
    uploadedFiles,
    selectFiles,
    uploadFiles,
    removeFile,
    clearFiles,
    reset,
  };
}
