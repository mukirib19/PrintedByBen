import { useCallback, useRef, useState, useEffect } from 'react';
import { processUploadedImage } from '../../engine/imageUtils';
import { useProject } from '../../state/ProjectContext';

interface UploadDropzoneProps {
  onUploadStart?: () => void;
  onUploadSuccess?: () => void;
  onUploadError?: (error: Error) => void;
  className?: string;
  showApplyToAllHint?: boolean;
}

export function UploadDropzone({ 
  onUploadStart, 
  onUploadSuccess, 
  onUploadError, 
  className = '',
  showApplyToAllHint = false
}: UploadDropzoneProps) {
  const { dispatch } = useProject();
  const [isDragging, setIsDragging] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check hint status on mount if requested
  useEffect(() => {
    if (showApplyToAllHint) {
      const seen = localStorage.getItem('printedbyben_hint_apply_to_all_seen');
      if (!seen) {
        setShowHint(true);
      }
    }
  }, [showApplyToAllHint]);

  const dismissHint = (e: React.MouseEvent) => {
    e.stopPropagation();
    localStorage.setItem('printedbyben_hint_apply_to_all_seen', 'true');
    setShowHint(false);
  };

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      let uploadedCount = 0;
      onUploadStart?.();
      
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;

        try {
          const imageAsset = await processUploadedImage(file);
          dispatch({ type: 'ADD_IMAGE', image: imageAsset });
          uploadedCount++;
        } catch (err) {
          console.error('Failed to process image', err);
          onUploadError?.(err as Error);
        }
      }
      
      if (uploadedCount > 0) {
        onUploadSuccess?.();
      }
    },
    [dispatch, onUploadStart, onUploadSuccess, onUploadError],
  );

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <div
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50'
            : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'
        }`}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          multiple
          accept="image/*"
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <svg className="mx-auto h-8 w-8 text-slate-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
        </svg>
        <p className="text-sm font-medium text-slate-700">Click or drag photos here</p>
        <p className="text-xs text-slate-500 mt-1">JPEG, PNG up to 10MB</p>
      </div>

      {showHint && (
        <div className="absolute -bottom-16 left-0 right-0 z-50 animate-fade-in-up">
          <div className="bg-indigo-600 text-white text-xs font-medium px-4 py-3 rounded-lg shadow-soft-lg flex items-start gap-3 relative">
            <svg className="w-5 h-5 text-indigo-200 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1">
              Tip: fills every slot with this photo — you can still edit each one individually after.
            </div>
            <button 
              onClick={dismissHint}
              className="text-indigo-200 hover:text-white transition-colors"
              aria-label="Dismiss hint"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 border-8 border-transparent border-b-indigo-600" />
          </div>
        </div>
      )}
    </div>
  );
}
