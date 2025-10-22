import React from 'react';
import type { SearchResult } from '../types';
import { LinkIcon } from './icons';

interface ResultsDisplayProps {
  links: SearchResult[];
}

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ links }) => {
  
  const getFaviconUrl = (url: string) => {
    try {
        const { hostname } = new URL(url);
        return `https://icons.duckduckgo.com/ip3/${hostname}.ico`;
    } catch (error) {
        return `https://icons.duckduckgo.com/ip3/duckduckgo.com.ico`; // fallback
    }
  }

  return (
    <div className="w-full h-full flex flex-col animate-fade-in">
        <h2 className="text-xl font-bold text-indigo-300 mb-4 flex-shrink-0">Found Links</h2>
        <div className="overflow-y-auto flex-grow">
            <ul className="space-y-3">
            {links.length > 0 ? links.map((link, index) => (
                <li key={index} >
                <a href={link.uri} target="_blank" rel="noopener noreferrer" 
                    className="flex items-start space-x-4 group bg-gray-500/10 p-4 rounded-lg hover:bg-gray-500/20 hover:ring-1 hover:ring-indigo-500 transition-all duration-300 transform hover:-translate-y-1">
                    <img 
                        src={getFaviconUrl(link.uri)} 
                        alt="favicon" 
                        className="w-8 h-8 rounded-md mt-1 flex-shrink-0"
                        onError={(e) => { e.currentTarget.src = 'https://icons.duckduckgo.com/ip3/duckduckgo.com.ico'; }}
                    />
                    <div className="flex-1 min-w-0">
                        <p className="font-semibold text-indigo-400 group-hover:underline truncate">{link.title || "Untitled Page"}</p>
                        <p className="text-xs text-gray-400 break-all truncate">{link.uri}</p>
                    </div>
                    <div className="self-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <LinkIcon />
                    </div>
                </a>
                </li>
            )) : (
                <p className="text-gray-400">No relevant links were found by the search.</p>
            )}
            </ul>
        </div>
    </div>
  );
};

export default ResultsDisplay;