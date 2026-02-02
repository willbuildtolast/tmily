import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const ShareLink: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState('');

  useEffect(() => {
    const id = location.state?.id;
    if (id) {
      const baseUrl = window.location.href.split('#')[0];
      // Construct the link pointing to the timeline view with the id
      setShareUrl(`${baseUrl}#/timeline?id=${id}`);
    } else {
      // Fallback or redirect if no id
      setShareUrl(`${window.location.origin}`);
    }
  }, [location.state]);

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-background-light dark:bg-background-dark text-text-main dark:text-white font-display antialiased min-h-screen flex flex-col items-center justify-center">
      <div className="relative flex h-full min-h-screen w-full max-w-md flex-col overflow-x-hidden bg-background-light dark:bg-background-dark shadow-2xl">
        <header className="flex items-center p-4 pb-2 justify-between z-10">
          <button
            onClick={() => navigate('/slots')}
            className="p-2 -ml-2 text-text-main dark:text-white hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>

          {/* Centered Logo */}
          <div className="flex items-center gap-0.5 opacity-90 select-none">
            <svg aria-label="T" className="w-6 h-6" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
              <line stroke="currentColor" strokeLinecap="round" strokeWidth="12" x1="12" x2="40" y1="26" y2="26" className="text-charcoal dark:text-white"></line>
              <line stroke="currentColor" strokeLinecap="round" strokeWidth="12" x1="60" x2="88" y1="26" y2="26" className="text-charcoal dark:text-white"></line>
              <line stroke="currentColor" strokeLinecap="round" strokeWidth="12" x1="50" x2="50" y1="50" y2="90" className="text-charcoal dark:text-white"></line>
              <circle cx="50" cy="38" fill="#a5d8f3" r="7.5"></circle>
            </svg>
            <span className="font-display font-extrabold text-xl tracking-tight text-charcoal dark:text-white leading-none">mily</span>
          </div>

          <div className="w-10"></div>
        </header>

        <main className="flex-1 flex flex-col px-6 pt-6 pb-8">
          <div className="flex flex-col items-center text-center space-y-4 mb-8">
            <div className="w-16 h-16 bg-surface-light dark:bg-surface-dark shadow-sm rounded-full flex items-center justify-center mb-2 animate-bounce-short">
              <span className="material-symbols-outlined text-primary text-4xl filled-icon">check_circle</span>
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-bold leading-tight text-text-main dark:text-white">
                Your link is ready
              </h1>
              <p className="text-text-sub dark:text-gray-400 text-base font-normal">
                Share this link to coordinate times.
              </p>
            </div>
          </div>

          <div className="w-full bg-surface-light dark:bg-surface-dark rounded-xl p-4 shadow-sm border border-black/5 dark:border-gray-800 mb-6">
            <label className="block text-xs font-semibold text-text-sub dark:text-gray-400 uppercase tracking-wider mb-2 ml-1">
              Your unique link
            </label>
            <div className="flex items-center justify-between bg-background-light dark:bg-background-dark rounded-lg border border-black/5 dark:border-gray-700 px-4 py-3">
              <span className="text-text-main dark:text-white font-medium truncate mr-4 select-all text-xs opacity-70">
                {shareUrl}
              </span>
              <button
                onClick={handleCopy}
                aria-label="Copy URL"
                className="text-text-sub dark:text-gray-400 hover:text-primary transition-colors flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">{copied ? 'check' : 'content_copy'}</span>
              </button>
            </div>
          </div>

          <button
            onClick={handleCopy}
            className="w-full flex items-center justify-center rounded-lg h-14 bg-primary text-text-main text-lg font-bold shadow-lg shadow-primary/20 hover:bg-primary/80 active:scale-[0.98] transition-all mb-8"
          >
            <span className="material-symbols-outlined mr-2">link</span>
            {copied ? 'Copied!' : 'Copy Link'}
          </button>

          <div className="mt-auto text-center">
            <p className="text-xs text-text-sub dark:text-gray-500 mb-2">Demo Recipient View:</p>
            <a
              href={shareUrl}
              className="text-primary hover:underline text-sm font-semibold"
            >
              View Parallel Timeline
            </a>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ShareLink;