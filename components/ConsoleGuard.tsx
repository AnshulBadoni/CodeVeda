
import React, { useState, useEffect } from 'react';

const ConsoleGuard: React.FC = () => {
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    const threshold = 160;
    
    const check = () => {
      // Method 1: Dimension check (Docked console)
      const widthDiff = window.outerWidth - window.innerWidth > threshold;
      const heightDiff = window.outerHeight - window.innerHeight > threshold;
      
      // Method 2: Debugger timing check (Catch-all)
      const start = performance.now();
      debugger;
      const end = performance.now();
      const isDebugging = end - start > 100;

      if (widthDiff || heightDiff || isDebugging) {
        setIsLocked(true);
      } else {
        setIsLocked(false);
      }
    };

    // Continuous polling for security state
    const interval = setInterval(check, 800);
    window.addEventListener('resize', check);

    return () => {
      clearInterval(interval);
      window.removeEventListener('resize', check);
    };
  }, []);

  if (!isLocked) return null;

  return (
    <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-3xl flex items-center justify-center p-6 select-none animate-in fade-in duration-300">
      <div className="w-full max-w-lg bg-[#0c0c0e] border border-red-900/50 rounded-2xl p-12 shadow-[0_0_100px_rgba(220,38,38,0.15)] text-center space-y-8">
        <div className="flex justify-center">
          <div className="w-20 h-20 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center animate-pulse">
            <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-black text-white tracking-tighter uppercase">Security Violation</h2>
          <div className="h-px w-24 bg-red-900/50 mx-auto" />
          <p className="text-zinc-400 text-sm font-medium leading-relaxed">
            Developer Tools / Console inspection detected. 
            <br />
            <span className="text-red-500 font-bold">Please close the console to resume workspace access.</span>
          </p>
        </div>

        <div className="bg-black/50 border border-zinc-800 rounded-lg p-4 font-mono">
          <div className="flex items-center gap-2 text-[10px] text-zinc-600 uppercase font-bold mb-2">
            <div className="w-2 h-2 rounded-full bg-red-500" />
            System Status: Locked
          </div>
          <p className="text-[10px] text-zinc-500 text-left">
            [SYS_LOG]: Unauthorized DOM inspection attempt. <br />
            [SYS_LOG]: Session frozen for integrity protection. <br />
            [SYS_LOG]: Waiting for console.close() event...
          </p>
        </div>

        <p className="text-[9px] font-black uppercase tracking-[0.3em] text-zinc-700 animate-pulse">
          Monitoring registry integrity...
        </p>
      </div>
    </div>
  );
};

export default ConsoleGuard;
