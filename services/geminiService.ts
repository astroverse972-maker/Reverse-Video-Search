
import { GoogleGenAI } from "@google/genai";
import type { GroundingChunk } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const textModel = 'gemini-2.5-flash';
const visionModel = 'gemini-2.5-flash';

const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64data = reader.result as string;
            resolve(base64data.split(',')[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

export const extractFrameFromVideo = (videoFile: File, timeInSeconds: number = 1): Promise<string> => {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.src = URL.createObjectURL(videoFile);
        video.muted = true;
        video.crossOrigin = "anonymous";

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        if (!context) {
            return reject(new Error('Could not get canvas context'));
        }

        video.addEventListener('loadeddata', () => {
            video.currentTime = timeInSeconds;
        });
        
        video.addEventListener('seeked', () => {
            requestAnimationFrame(() => {
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                context.drawImage(video, 0, 0, canvas.width, canvas.height);
                canvas.toBlob(async (blob) => {
                    URL.revokeObjectURL(video.src);
                    if (blob) {
                        try {
                            const base64String = await blobToBase64(blob);
                            resolve(base64String);
                        } catch (error) {
                            reject(error);
                        }
                    } else {
                        reject(new Error('Canvas toBlob returned null'));
                    }
                }, 'image/jpeg', 0.9);
            });
        });

        video.addEventListener('error', () => {
            URL.revokeObjectURL(video.src);
            reject(new Error(`Video loading error: ${video.error?.message}`));
        });

        video.load();
    });
};

export const describeImage = async (base64Image: string): Promise<string> => {
    const imagePart = {
        inlineData: {
            mimeType: 'image/jpeg',
            data: base64Image,
        },
    };
    const textPart = {
        text: 'Describe this image from a video in detail. Focus on the main subjects, actions, setting, and any prominent text or logos. Be objective and concise.'
    };

    try {
        const response = await ai.models.generateContent({
            model: visionModel,
            contents: { parts: [imagePart, textPart] },
        });
        return response.text;
    } catch (error) {
        console.error("Error describing image:", error);
        throw new Error("Failed to generate description from the video frame.");
    }
};

export const searchWeb = async (description: string): Promise<{ summary: string; links: GroundingChunk[] }> => {
    try {
        const response = await ai.models.generateContent({
            model: textModel,
            contents: `Based on the following description of a video, find relevant web pages, articles, and similar videos. Summarize your findings in a paragraph. Description: "${description}"`,
            config: {
                tools: [{ googleSearch: {} }],
            },
        });

        const summary = response.text;
        const links = response.candidates?.[0]?.groundingMetadata?.groundingChunks as GroundingChunk[] || [];

        return { summary, links };
    } catch (error) {
        console.error("Error searching web:", error);
        throw new Error("Failed to perform web search.");
    }
};
