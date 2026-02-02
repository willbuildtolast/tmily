import React from 'react';
import { useNavigate } from 'react-router-dom';

const Home: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen w-full overflow-hidden bg-background-light dark:bg-background-dark text-charcoal dark:text-white px-6 md:px-12 selection:bg-primary selection:text-charcoal group/design-root">

      {/* Decorative ambient glow */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-primary/20 rounded-full blur-[120px] pointer-events-none mix-blend-multiply dark:mix-blend-screen opacity-50 animate-pulse-slow"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] bg-lemon-icing/30 dark:bg-primary-dark/10 rounded-full blur-[120px] pointer-events-none mix-blend-multiply dark:mix-blend-screen opacity-50 animate-pulse-slow" style={{ animationDelay: '1.5s' }}></div>

      <nav className="absolute top-0 w-full z-50">
        {/* Placeholder for future Nav items */}
        <div className="max-w-7xl mx-auto flex items-center justify-between p-6 md:p-8">
          <div className="opacity-0">Logo</div> {/* Hidden for spacing balance if needed */}
        </div>
      </nav>

      <main className="relative z-10 flex flex-col items-center max-w-4xl mx-auto w-full text-center">

        {/* Hero Illustration / Logo */}
        <div className="mb-12 md:mb-16 animate-fade-in-up">
          <div className="relative inline-flex items-center justify-center p-8 md:p-12 glass-panel rounded-full shadow-glass dark:shadow-glass-dark">
            <div className="scale-[1.5] md:scale-[2.0] flex items-center justify-center">
              <svg aria-label="T" className="w-[60px] h-[60px]" fill="none" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <line stroke="currentColor" strokeLinecap="round" strokeWidth="12" x1="12" x2="40" y1="26" y2="26" className="text-charcoal dark:text-white"></line>
                <line stroke="currentColor" strokeLinecap="round" strokeWidth="12" x1="60" x2="88" y1="26" y2="26" className="text-charcoal dark:text-white"></line>
                <line stroke="currentColor" strokeLinecap="round" strokeWidth="12" x1="50" x2="50" y1="50" y2="90" className="text-charcoal dark:text-white"></line>
                <circle cx="50" cy="38" fill="#a5d8f3" r="7.5"></circle>
              </svg>
            </div>
          </div>
        </div>

        {/* Hero Text */}
        <div className="space-y-6 md:space-y-8 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <h1 className="flex flex-col items-center gap-2 md:gap-4 font-display text-5xl md:text-7xl lg:text-8xl font-extrabold tracking-tighter leading-[1.1]">
            <span className="bg-clip-text text-transparent bg-gradient-to-br from-charcoal to-charcoal/70 dark:from-white dark:to-white/70">
              Share the link.
            </span>
            <span className="text-primary dark:text-primary-dark">
              Sync in a blink.
            </span>
          </h1>

          <p className="max-w-lg mx-auto text-xl md:text-2xl font-medium text-text-sub dark:text-text-dark-sub leading-relaxed md:leading-relaxed">
            The easiest way to coordinate global meetings without doing timezone math.
          </p>
        </div>

        {/* Action Button */}
        <div className="mt-12 md:mt-16 w-full flex justify-center animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          <button
            onClick={() => navigate('/dates')}
            className="group relative w-full max-w-xs md:max-w-sm overflow-hidden rounded-2xl bg-charcoal dark:bg-white text-white dark:text-charcoal shadow-2xl shadow-charcoal/20 dark:shadow-white/10 hover:shadow-charcoal/40 dark:hover:shadow-white/20 transition-all duration-300 transform hover:-translate-y-1 active:translate-y-0 active:scale-[0.98]"
          >
            <div className="relative z-10 flex items-center justify-center h-16 md:h-20 px-8">
              <span className="text-xl md:text-2xl font-bold tracking-tight mr-3">Set Availability</span>
              <span className="material-symbols-outlined text-[28px] md:text-[32px] group-hover:translate-x-1 transition-transform">arrow_forward</span>
            </div>
            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
          </button>
        </div>

      </main>

      <footer className="absolute bottom-6 w-full text-center">
        <p className="text-sm font-medium text-charcoal/40 dark:text-white/30 tracking-wide">
          Tmily © {new Date().getFullYear()}
        </p>
      </footer>
    </div>
  );
};

export default Home;