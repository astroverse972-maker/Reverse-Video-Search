import React, { useRef, useState, useCallback } from 'react';
import { UploadIcon, SearchIcon } from './icons';

interface VideoUploaderProps {
  onSearch: (videoFile: File) => void;
  isLoading: boolean;
}

const VideoUploader: React.FC<VideoUploaderProps> = ({ onSearch, isLoading }) => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback((file: File | undefined) => {
    if (file && file.type.startsWith('video/')) {
        setVideoFile(file);
        const previewUrl = URL.createObjectURL(file);
        setVideoPreviewUrl(previewUrl);
    } else {
        alert("Please select a valid video file.");
    }
  }, []);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    processFile(event.target.files?.[0]);
  }, [processFile]);

  const handleDragEvents = (e: React.DragEvent<HTMLDivElement>, dragState: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(dragState);
  };
  
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    processFile(e.dataTransfer.files?.[0]);
  }, [processFile]);


  const handleSearchClick = () => {
    if (videoFile && !isLoading) {
      onSearch(videoFile);
    }
  };

  const handleRemoveVideo = () => {
      if(videoPreviewUrl) {
          URL.revokeObjectURL(videoPreviewUrl);
      }
      setVideoFile(null);
      setVideoPreviewUrl(null);
      if(fileInputRef.current) {
          fileInputRef.current.value = "";
      }
  }

  return (
    <div className="w-full animate-fade-in">
      {!videoPreviewUrl ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragEnter={(e) => handleDragEvents(e, true)}
          onDragLeave={(e) => handleDragEvents(e, false)}
          onDragOver={(e) => handleDragEvents(e, true)}
          onDrop={handleDrop}
          className={`group relative block w-full border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-all duration-300 ${isDragging ? 'border-indigo-400 bg-gray-800/50 scale-105' : 'border-gray-600 hover:border-indigo-500 hover:bg-gray-800/30'}`}
        >
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="video/*"
                className="hidden"
            />
            <div className="flex flex-col items-center">
              <UploadIcon />
              <span className="mt-2 block text-sm font-semibold text-gray-300">
                <span className="text-indigo-400">Upload a file</span> or drag and drop
              </span>
               <p className="text-xs text-gray-500 mt-1">Any common video format</p>
            </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative group glassmorphism rounded-lg p-2">
            <video src={videoPreviewUrl} controls className="w-full rounded-lg shadow-lg"></video>
            <button
              onClick={handleRemoveVideo}
              className="absolute top-4 right-4 bg-black bg-opacity-60 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-0 hover:scale-110"
              aria-label="Remove video"
              disabled={isLoading}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <button
            onClick={handleSearchClick}
            disabled={isLoading || !videoFile}
            className="w-full flex items-center justify-center py-3 px-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:from-indigo-500/50 disabled:to-purple-500/50 disabled:cursor-not-allowed text-white font-bold rounded-lg transition-all duration-300 shadow-lg shadow-indigo-500/30 transform hover:scale-105"
          >
            <SearchIcon />
            <span className="ml-2">{isLoading ? 'Searching...' : 'Find Similar Videos'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default VideoUploader;