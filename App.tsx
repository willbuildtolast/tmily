import React from 'react';
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom';
import Home from './screens/Home';
import SelectDates from './screens/SelectDates';
import SelectTimeSlots from './screens/SelectTimeSlots';
import ShareLink from './screens/ShareLink';
import ParallelTimeline from './screens/ParallelTimeline';

const ScrollToTop = () => {
  const { pathname } = useLocation();

  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

const App: React.FC = () => {
  return (
    <HashRouter>
      <ScrollToTop />
      <div className="w-full min-h-screen flex justify-center bg-background-light dark:bg-background-dark overflow-x-hidden">
        {/* Global background pattern */}
        <div className="fixed inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.05] z-0"
          style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '32px 32px' }}>
        </div>

        <div className="w-full h-full min-h-screen relative z-10">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/dates" element={<SelectDates />} />
            <Route path="/slots" element={<SelectTimeSlots />} />
            <Route path="/share" element={<ShareLink />} />
            <Route path="/timeline" element={<ParallelTimeline />} />
          </Routes>
        </div>
      </div>
    </HashRouter>
  );
};

export default App;