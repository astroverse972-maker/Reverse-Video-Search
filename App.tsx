import React, { useState, useCallback, useEffect } from 'react';
import VideoUploader from './components/VideoUploader';
import LoadingSpinner from './components/LoadingSpinner';
import ResultsDisplay from './components/ResultsDisplay';
import { extractFrameFromVideo, describeImage, searchWeb } from './services/geminiService';
import type { GroundingChunk } from './types';
import { SearchIcon } from './components/icons';

// Background animation utility
const createBackgroundAnimation = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};

    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    let circles: any[] = [];

    const resize = () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);

    class Circle {
        x: number;
        y: number;
        radius: number;
        dx: number;
        dy: number;
        color: string;
        
        constructor(x: number, y: number, radius: number, dx: number, dy: number, color: string) {
            this.x = x;
            this.y = y;
            this.radius = radius;
            this.dx = dx;
            this.dy = dy;
            this.color = color;
        }

        draw() {
            if (!ctx) return;
            ctx.beginPath();
            const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
            gradient.addColorStop(0, this.color + '33');
            gradient.addColorStop(1, this.color + '00');
            ctx.fillStyle = gradient;
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2, false);
            ctx.fill();
        }

        update() {
            if (this.x + this.radius > width || this.x - this.radius < 0) {
                this.dx = -this.dx;
            }
            if (this.y + this.radius > height || this.y - this.radius < 0) {
                this.dy = -this.dy;
            }
            this.x += this.dx;
            this.y += this.dy;
            this.draw();
        }
    }

    const init = () => {
        circles = [];
        const colors = ['#4f46e5', '#a855f7', '#3b82f6'];
        for (let i = 0; i < 3; i++) {
            const radius = Math.random() * 200 + 100;
            const x = Math.random() * (width - radius * 2) + radius;
            const y = Math.random() * (height - radius * 2) + radius;
            const dx = (Math.random() - 0.5) * 0.5;
            const dy = (Math.random() - 0.5) * 0.5;
            const color = colors[i % colors.length];
            circles.push(new Circle(x, y, radius, dx, dy, color));
        }
    };

    let animationFrameId: number;
    const animate = () => {
        animationFrameId = requestAnimationFrame(animate);
        ctx.clearRect(0, 0, width, height);
        ctx.filter = 'blur(100px)';
        for (const circle of circles) {
            circle.update();
        }
    };
    
    init();
    animate();

    return () => {
        window.removeEventListener('resize', resize);
        cancelAnimationFrame(animationFrameId);
    };
};


const App: React.FC = () => {
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [loadingMessage, setLoadingMessage] = useState<string>('');
    const [error, setError] = useState<string | null>(null);
    const [searchResults, setSearchResults] = useState<GroundingChunk[] | null>(null);
    const [videoFile, setVideoFile] = useState<File | null>(null);

    useEffect(() => {
        const canvas = document.getElementById('background-canvas') as HTMLCanvasElement;
        if (canvas) {
            const cleanup = createBackgroundAnimation(canvas);
            return cleanup;
        }
    }, []);

    const handleSearch = useCallback(async (file: File) => {
        setIsLoading(true);
        setError(null);
        setSearchResults(null);
        setVideoFile(file);

        try {
            setLoadingMessage('Extracting frame from video...');
            const base64Frame = await extractFrameFromVideo(file, 1);
            
            setLoadingMessage('Analyzing frame with vision model...');
            const description = await describeImage(base64Frame);

            setLoadingMessage('Searching the web...');
            const { links } = await searchWeb(description);
            setSearchResults(links);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
            console.error(err);
            setError(`Search failed: ${errorMessage}`);
            setVideoFile(null); 
        } finally {
            setIsLoading(false);
            setLoadingMessage('');
        }
    }, []);

    const resetState = () => {
        setIsLoading(false);
        setError(null);
        setSearchResults(null);
        setVideoFile(null);
    };

    const renderRightColumnContent = () => {
        if (isLoading) {
            return <LoadingSpinner message={loadingMessage} />;
        }
        if (error) {
            return (
                <div className="w-full text-center animate-fade-in p-8">
                    <div className="bg-red-500/10 border border-red-500/30 text-red-300 px-4 py-3 rounded-lg flex items-center justify-center space-x-3" role="alert">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        <div>
                             <strong className="font-bold">Error: </strong>
                             <span className="block sm:inline">{error}</span>
                        </div>
                    </div>
                     <button
                        onClick={resetState}
                        className="mt-6 py-2 px-6 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg shadow-indigo-500/30"
                    >
                        Try Again
                    </button>
                </div>
            );
        }
        if (searchResults) {
            return <ResultsDisplay links={searchResults.map(chunk => chunk.web).filter(web => web.uri && web.title)} />;
        }
        return (
            <div className="text-center">
                 <h2 className="text-2xl font-bold text-gray-400">Search Results</h2>
                 <p className="text-gray-500 mt-2">Upload a video to begin your search.</p>
            </div>
        )
    }

    return (
        <>
            <style>{`
                @keyframes fade-in {
                    0% { opacity: 0; transform: translateY(10px); }
                    100% { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in {
                    animation: fade-in 0.5s ease-out forwards;
                }
                .glassmorphism {
                    background: rgba(255, 255, 255, 0.05);
                    backdrop-filter: blur(10px);
                    -webkit-backdrop-filter: blur(10px);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                }
            `}</style>
            <div className="min-h-screen bg-gray-900 text-gray-200 flex flex-col items-center p-4 sm:p-8 font-sans overflow-hidden relative">
                <div className="absolute inset-0 bg-black/50 -z-5"></div>
                
                <header className="text-center mb-10 z-10 w-full max-w-7xl mx-auto">
                    <div className="inline-flex items-center justify-center space-x-3">
                         <SearchIcon className="h-10 w-10 text-indigo-400" />
                        <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
                            Reverse Video Search
                        </h1>
                    </div>
                    <p className="mt-2 text-lg text-gray-400 max-w-2xl mx-auto">
                        Uncover the origins and similar content of any video by analyzing a frame and searching the web.
                    </p>
                </header>
                
                <main className="w-full max-w-7xl mx-auto flex-grow z-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                   {/* Left Column */}
                   <div className="md:sticky md:top-8 w-full">
                        {!videoFile ? (
                            <VideoUploader onSearch={handleSearch} isLoading={isLoading} />
                        ) : (
                            <div className="w-full space-y-4 animate-fade-in">
                                <video src={URL.createObjectURL(videoFile)} controls className="w-full rounded-lg shadow-2xl shadow-black/30"></video>
                                <button
                                    onClick={resetState}
                                    className="w-full py-3 px-8 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg"
                                >
                                    Search Another Video
                                </button>
                            </div>
                        )}
                   </div>

                   {/* Right Column */}
                   <div className="w-full glassmorphism rounded-xl p-6 shadow-2xl shadow-black/20 min-h-[400px] md:min-h-0 md:h-full flex flex-col justify-center">
                        {renderRightColumnContent()}
                   </div>
                </main>
            </div>
        </>
    );
};

export default App;