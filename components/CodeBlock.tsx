import React, { useState } from 'react';

interface CodeBlockProps {
  code: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ code }) => {
  const [copied, setCopied] = useState(false);
  const lines = code.split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <div className="relative rounded-md overflow-hidden bg-[#1e1e1e] border border-zinc-200 dark:border-zinc-800 font-mono group">
      <div className="flex bg-slate-50 dark:bg-[#252526] border-b border-zinc-200 dark:border-zinc-800/50 px-5 py-2.5 justify-between items-center select-none">
         <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700"></div>
         </div>
         <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em]">Source · Code</span>
      </div>

      <button 
        onClick={handleCopy}
        className="absolute top-12 right-4 p-2 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-md opacity-0 group-hover:opacity-100 transition-all text-[10px] font-bold uppercase tracking-widest border border-zinc-700 z-10"
      >
        {copied ? 'Copied' : 'Copy'}
      </button>

      <div className="flex p-6 overflow-x-auto">
        <div className="flex flex-col pr-6 border-r border-zinc-200 dark:border-zinc-800/50 select-none text-right">
          {lines.map((_, i) => (
            <span key={i} className="text-zinc-500 dark:text-zinc-600 text-[11px] leading-6 block h-6 min-w-[1.2rem]">{i + 1}</span>
          ))}
        </div>
        <pre className="pl-6 text-[13px] leading-6 text-[#d4d4d4]">
          <code dangerouslySetInnerHTML={{ __html: highlightCode(code) }} />
        </pre>
      </div>
    </div>
  );
};

function highlightCode(code: string) {
  // Use professional VS Code Dark+ color palette
  const processed = code
    // Strings (orange-ish)
    .replace(/"[^"]*"|'[^']*'|`[^`]*`/g, m => `<span style="color: #ce9178;">${m}</span>`) 
    // Comments (green-ish) - ensure it only matches // if preceded by whitespace or at start of line
    .replace(/(^|\s)\/\/.*/g, m => `<span style="color: #6a9955; font-style: italic;">${m}</span>`) 
    // Keywords (blue)
    .replace(/\b(function|const|let|var|return|if|else|import|export|from|await|async|class|extends|interface|type|default|new|try|catch|finally|throw|break|continue|switch|case|while|for|of|in)\b/g, m => `<span style="color: #569cd6;">${m}</span>`) 
    // Literals (blue)
    .replace(/\b(true|false|null|undefined)\b/g, m => `<span style="color: #569cd6;">${m}</span>`) 
    // Numbers (light green)
    .replace(/\b\d+\b/g, m => `<span style="color: #b5cea8;">${m}</span>`) 
    // Types/Classes (teal)
    .replace(/\b[A-Z]\w+\b/g, m => `<span style="color: #4ec9b0;">${m}</span>`) 
    // Function calls (yellow-ish)
    .replace(/\b\w+(?=\()/g, m => `<span style="color: #dcdcaa;">${m}</span>`); 
  
  return processed;
}

export default CodeBlock;