import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { fromZonedTime } from 'date-fns-tz';
import { generatePayload, TimeSession } from '../utils/urlState';
import { createSession } from '../utils/api';

// Standardized Timezone List with Codes/Acronyms (Duplicated for standalone capability)
const PRESET_TIMEZONES = [
  { code: 'UTC', label: 'Coordinated Universal Time', iana: 'Etc/UTC' },
  { code: 'GMT', label: 'Greenwich Mean Time', iana: 'Europe/London' },
  { code: 'CET', label: 'Central European Time', iana: 'Europe/Paris' },
  { code: 'EET', label: 'Eastern European Time', iana: 'Europe/Athens' },
  { code: 'WET', label: 'Western European Time', iana: 'Europe/Lisbon' },
  { code: 'CAT', label: 'Central Africa Time', iana: 'Africa/Maputo' },
  { code: 'EAT', label: 'East Africa Time', iana: 'Africa/Nairobi' },
  { code: 'WAT', label: 'West Africa Time', iana: 'Africa/Lagos' },
  { code: 'SAST', label: 'South Africa Standard Time', iana: 'Africa/Johannesburg' },
  { code: 'MSK', label: 'Moscow Standard Time', iana: 'Europe/Moscow' },
  { code: 'IST', label: 'India Standard Time', iana: 'Asia/Kolkata' },
  { code: 'PKT', label: 'Pakistan Standard Time', iana: 'Asia/Karachi' },
  { code: 'BST', label: 'Bangladesh Standard Time', iana: 'Asia/Dhaka' },
  { code: 'ICT', label: 'Indochina Time', iana: 'Asia/Bangkok' },
  { code: 'WIB', label: 'Western Indonesia Time', iana: 'Asia/Jakarta' },
  { code: 'SGT', label: 'Singapore Time', iana: 'Asia/Singapore' },
  { code: 'CST', label: 'China Standard Time', iana: 'Asia/Shanghai' },
  { code: 'HKT', label: 'Hong Kong Time', iana: 'Asia/Hong_Kong' },
  { code: 'TPE', label: 'Taipei Standard Time', iana: 'Asia/Taipei' },
  { code: 'JST', label: 'Japan Standard Time', iana: 'Asia/Tokyo' },
  { code: 'KST', label: 'Korea Standard Time', iana: 'Asia/Seoul' },
  { code: 'AEST', label: 'Australian Eastern Standard Time', iana: 'Australia/Sydney' },
  { code: 'ACST', label: 'Australian Central Standard Time', iana: 'Australia/Adelaide' },
  { code: 'AWST', label: 'Australian Western Standard Time', iana: 'Australia/Perth' },
  { code: 'NZST', label: 'New Zealand Standard Time', iana: 'Pacific/Auckland' },
  { code: 'HST', label: 'Hawaii-Aleutian Standard Time', iana: 'Pacific/Honolulu' },
  { code: 'AKST', label: 'Alaska Standard Time', iana: 'America/Anchorage' },
  { code: 'PST', label: 'Pacific Standard Time', iana: 'America/Los_Angeles' },
  { code: 'MST', label: 'Mountain Standard Time', iana: 'America/Denver' },
  { code: 'CST', label: 'Central Standard Time (North America)', iana: 'America/Chicago' },
  { code: 'EST', label: 'Eastern Standard Time (North America)', iana: 'America/New_York' },
  { code: 'AST', label: 'Atlantic Standard Time', iana: 'America/Halifax' },
  { code: 'NST', label: 'Newfoundland Standard Time', iana: 'America/St_Johns' },
  { code: 'BRT', label: 'Brasilia Time', iana: 'America/Sao_Paulo' },
  { code: 'ART', label: 'Argentina Time', iana: 'America/Argentina/Buenos_Aires' },
];

const SelectTimeSlots: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Data State
  const [dates, setDates] = useState<{ name: string, date: number, fullDate: string }[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Timezone State
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [showTimezoneModal, setShowTimezoneModal] = useState(false);
  const [timezoneSearch, setTimezoneSearch] = useState('');

  // Selection State
  const [selectedSlots, setSelectedSlots] = useState<Set<string>>(new Set());

  // Drag Selection State (Updated to track grid indices)
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ dIndex: number, hIndex: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ dIndex: number, hIndex: number } | null>(null);
  const [isSelectionMode, setIsSelectionMode] = useState(true); // true = add, false = remove

  // Find current timezone info
  const currentTzObj = useMemo(() => {
    return PRESET_TIMEZONES.find(t => t.iana === timezone) || { code: 'LOC', label: 'Local Time', iana: timezone };
  }, [timezone]);

  // Filter timezones
  const filteredTimezones = useMemo(() => {
    const search = timezoneSearch.toLowerCase().trim();
    if (!search) return PRESET_TIMEZONES;
    return PRESET_TIMEZONES.filter((tz) => {
      return (
        tz.code.toLowerCase().includes(search) ||
        tz.label.toLowerCase().includes(search)
      );
    });
  }, [timezoneSearch]);


  // --- Initialization ---
  useEffect(() => {
    let dateStrings: string[] = location.state?.dates;

    if (location.state?.timezone) {
      setTimezone(location.state.timezone);
    }

    // Fallback logic
    if (!dateStrings || dateStrings.length === 0) {
      const today = new Date();
      dateStrings = [];
      for (let i = 0; i < 5; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() + i);
        dateStrings.push(
          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        );
      }
    }

    const formattedDates = dateStrings.map(ds => {
      const [y, m, d] = ds.split('-').map(Number);
      const dateObj = new Date(y, m - 1, d);
      return {
        name: dateObj.toLocaleDateString('en-US', { weekday: 'short' }),
        date: d,
        fullDate: ds
      };
    });
    setDates(formattedDates);
  }, [location.state]);


  // --- Grid Constants ---
  // Start from 6 AM: 6, 7, ... 23, 0, 1, ... 5
  const hours = useMemo(() => {
    return Array.from({ length: 24 }, (_, i) => (i + 6) % 24);
  }, []);

  const formatHour = (h: number) => {
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h > 12 ? h - 12 : (h === 0 || h === 24 ? 12 : h);
    return `${hour12} ${ampm}`;
  };

  // --- Drag Logic ---

  // Handle global mouse up
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isDragging) {
        commitDragSelection();
      }
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);
    window.addEventListener('touchend', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      window.removeEventListener('touchend', handleGlobalMouseUp);
    };
  }, [isDragging, dragStart, dragCurrent]);


  const onPointerDown = (dIndex: number, hIndex: number, e: React.PointerEvent) => {
    (e.target as Element).releasePointerCapture(e.pointerId);

    const fullDate = dates[dIndex].fullDate;
    const hour = hours[hIndex];
    const key = `${fullDate}-${hour}`;
    const isCurrentlySelected = selectedSlots.has(key);

    setIsDragging(true);
    setDragStart({ dIndex, hIndex });
    setDragCurrent({ dIndex, hIndex });
    setIsSelectionMode(!isCurrentlySelected);
  };

  const onPointerEnter = (dIndex: number, hIndex: number) => {
    if (isDragging) {
      setDragCurrent({ dIndex, hIndex });
    }
  };

  const isSlotEffectivelySelected = (dIndex: number, hIndex: number) => {
    const fullDate = dates[dIndex].fullDate;
    const hour = hours[hIndex];
    const key = `${fullDate}-${hour}`;
    const isCommitted = selectedSlots.has(key);

    if (!isDragging || !dragStart || !dragCurrent) {
      return isCommitted;
    }

    const minD = Math.min(dragStart.dIndex, dragCurrent.dIndex);
    const maxD = Math.max(dragStart.dIndex, dragCurrent.dIndex);
    const minH = Math.min(dragStart.hIndex, dragCurrent.hIndex);
    const maxH = Math.max(dragStart.hIndex, dragCurrent.hIndex);

    const inRange = (dIndex >= minD && dIndex <= maxD && hIndex >= minH && hIndex <= maxH);

    if (inRange) {
      return isSelectionMode;
    }
    return isCommitted;
  };

  const commitDragSelection = () => {
    if (!dragStart || !dragCurrent) {
      setIsDragging(false);
      setDragStart(null);
      setDragCurrent(null);
      return;
    }

    const minD = Math.min(dragStart.dIndex, dragCurrent.dIndex);
    const maxD = Math.max(dragStart.dIndex, dragCurrent.dIndex);
    const minH = Math.min(dragStart.hIndex, dragCurrent.hIndex);
    const maxH = Math.max(dragStart.hIndex, dragCurrent.hIndex);

    const newSlots = new Set(selectedSlots);

    for (let d = minD; d <= maxD; d++) {
      for (let hIdx = minH; hIdx <= maxH; hIdx++) {
        const h = hours[hIdx];
        const key = `${dates[d].fullDate}-${h}`;
        if (isSelectionMode) {
          newSlots.add(key);
        } else {
          newSlots.delete(key);
        }
      }
    }

    setSelectedSlots(newSlots);
    setIsDragging(false);
    setDragStart(null);
    setDragCurrent(null);
  };

  // --- Confirm & Serialize ---

  const handleConfirm = async () => {
    const slots = [];
    const sortedKeys = Array.from(selectedSlots).sort() as string[];

    for (const key of sortedKeys) {
      // Key format: YYYY-MM-DD-H (e.g., 2023-10-27-14)
      const lastDashIndex = key.lastIndexOf('-');
      const datePart = key.substring(0, lastDashIndex);
      const hourPart = parseInt(key.substring(lastDashIndex + 1));

      // Construct local time string "YYYY-MM-DD HH:00:00"
      const localTimeString = `${datePart} ${String(hourPart).padStart(2, '0')}:00:00`;

      // Convert to UTC
      const utcDate = fromZonedTime(localTimeString, timezone);
      const endUtcDate = new Date(utcDate.getTime() + 60 * 60 * 1000); // 1 hour duration

      slots.push({
        start: utcDate.toISOString(),
        end: endUtcDate.toISOString()
      });
    }

    const sessionData: TimeSession = {
      senderZone: timezone,
      slots: slots
    };

    setIsSubmitting(true);
    const id = await createSession(sessionData);
    setIsSubmitting(false);

    if (id) {
      navigate('/share', { state: { id } });
    } else {
      alert("Failed to create session. Please try again.");
    }
  };

  // --- Render ---

  return (
    <div className="relative flex h-full min-h-screen w-full flex-col overflow-hidden shadow-2xl bg-background-light dark:bg-background-dark md:max-w-6xl md:mx-auto md:rounded-3xl md:my-8 md:border md:border-white/20 md:min-h-[800px]">
      <header className="flex flex-col pt-6 pb-2 px-4 md:px-8 bg-background-light dark:bg-background-dark sticky top-0 z-40 border-b border-charcoal/5 dark:border-white/5">
        <div className="flex items-center justify-between mb-4 relative">
          <button
            onClick={() => navigate('/dates')}
            className="flex items-center justify-center p-2 -ml-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <span className="material-symbols-outlined text-[24px]">arrow_back</span>
          </button>

          {/* Centered Logo */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none">
            <div className="flex items-center gap-0.5 opacity-90">
              <svg aria-label="T" className="w-6 h-6" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <line stroke="currentColor" strokeLinecap="round" strokeWidth="12" x1="12" x2="40" y1="26" y2="26" className="text-charcoal dark:text-white"></line>
                <line stroke="currentColor" strokeLinecap="round" strokeWidth="12" x1="60" x2="88" y1="26" y2="26" className="text-charcoal dark:text-white"></line>
                <line stroke="currentColor" strokeLinecap="round" strokeWidth="12" x1="50" x2="50" y1="50" y2="90" className="text-charcoal dark:text-white"></line>
                <circle cx="50" cy="38" fill="#a5d8f3" r="7.5"></circle>
              </svg>
              <span className="font-display font-extrabold text-xl tracking-tight text-charcoal dark:text-white leading-none">mily</span>
            </div>
          </div>

          <button
            onClick={() => setShowTimezoneModal(true)}
            className="flex items-center gap-x-2 rounded-full bg-lemon-icing dark:bg-charcoal-light border border-charcoal/10 dark:border-white/10 px-3 py-1.5 shadow-sm transition-transform active:scale-95"
          >
            <span className="material-symbols-outlined text-[16px] text-charcoal/70 dark:text-white/70">public</span>
            <p className="hidden md:block text-xs font-bold leading-normal text-charcoal dark:text-white uppercase tracking-wide">
              {currentTzObj.label}
            </p>
            <p className="block md:hidden text-xs font-bold leading-normal text-charcoal dark:text-white uppercase tracking-wide">
              {currentTzObj.code}
            </p>
            <span className="material-symbols-outlined text-[18px] text-charcoal dark:text-white">arrow_drop_down</span>
          </button>
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-charcoal dark:text-white">Select time slots</h1>
          <p className="text-sm md:text-base text-charcoal/50 dark:text-white/50">Drag across grid to select multiple times.</p>
        </div>
      </header>

      {/* Grid Container */}
      <div className="flex-1 overflow-hidden relative w-full flex flex-col bg-charcoal/5 dark:bg-black/20">
        {/* Scrollable Area */}
        <div className="flex-1 overflow-auto w-full relative">
          <style>{`
                /* Custom Scrollbar */
                ::-webkit-scrollbar {
                    width: 8px;
                    height: 8px;
                }
                ::-webkit-scrollbar-track {
                    background: transparent;
                }
                ::-webkit-scrollbar-thumb {
                    background: rgba(0,0,0,0.1);
                    border-radius: 4px;
                }
                .dark ::-webkit-scrollbar-thumb {
                    background: rgba(255,255,255,0.1);
                }
            `}</style>
          <div
            className="grid w-full pb-32 bg-background-light dark:bg-background-dark"
            style={{
              gridTemplateColumns: `80px repeat(${dates.length}, minmax(100px, 1fr))`,
              gridTemplateRows: `auto repeat(${hours.length}, 48px)`
            }}
          >
            {/* 1. Top Left Corner (Sticky) */}
            <div className="sticky top-0 left-0 z-30 bg-background-light dark:bg-background-dark border-r border-b border-charcoal/5 dark:border-white/5 backdrop-blur-md bg-opacity-90 dark:bg-opacity-90"></div>

            {/* 2. Header Row (Dates) (Sticky Top) */}
            {dates.map((d, i) => (
              <div
                key={d.fullDate}
                className="sticky top-0 z-20 bg-background-light dark:bg-background-dark border-b border-charcoal/5 dark:border-white/5 border-r border-charcoal/5 dark:border-white/5 last:border-r-0 flex flex-col items-center justify-center py-3 min-w-[100px] select-none cursor-pointer backdrop-blur-md bg-opacity-90 dark:bg-opacity-90"
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal/60 dark:text-white/60 mb-1">{d.name}</span>
                <div className={`w-8 h-8 flex items-center justify-center rounded-full text-base font-bold bg-black/5 dark:bg-white/10 text-charcoal dark:text-white`}>
                  {d.date}
                </div>
              </div>
            ))}

            {/* 3. Rows (Hours + Cells) */}
            {hours.map((h, hIndex) => (
              <React.Fragment key={h}>
                {/* Sidebar Cell (Sticky Left) */}
                <div className="sticky left-0 z-20 bg-background-light dark:bg-background-dark border-r border-charcoal/5 dark:border-white/5 flex items-start justify-end pr-3 pt-2.5 select-none backdrop-blur-md bg-opacity-90 dark:bg-opacity-90">
                  <span className="text-xs font-semibold text-charcoal/40 dark:text-white/40">{formatHour(h)}</span>
                </div>

                {/* Data Cells */}
                {dates.map((d, dIndex) => {
                  const isSelected = isSlotEffectivelySelected(dIndex, hIndex);
                  return (
                    <div
                      key={`${d.fullDate}-${h}`}
                      className="relative border-r border-b border-charcoal/5 dark:border-white/5 last:border-r-0 select-none group"
                      style={{ touchAction: 'none' }}
                      onPointerDown={(e) => onPointerDown(dIndex, hIndex, e)}
                      onPointerEnter={() => onPointerEnter(dIndex, hIndex)}
                    >
                      <div className={`w-full h-full transition-all duration-150 ${isSelected ? 'bg-primary' : 'hover:bg-black/5 dark:hover:bg-white/5'}`}>
                        {isSelected && <div className="w-full h-full animate-fade-in bg-primary shadow-inner"></div>}
                        {!isSelected && <div className="hidden group-hover:block absolute inset-0 bg-primary/20 pointer-events-none"></div>}
                      </div>
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="absolute bottom-6 md:bottom-8 left-0 right-0 px-4 md:px-8 z-40 flex flex-col gap-3 pointer-events-none">
        <button
          onClick={handleConfirm}
          disabled={selectedSlots.size === 0 || isSubmitting}
          className="w-full md:w-auto md:mx-auto md:min-w-[300px] pointer-events-auto flex items-center justify-center gap-2 h-14 rounded-2xl bg-charcoal dark:bg-white text-white dark:text-charcoal font-bold text-lg shadow-xl shadow-charcoal/20 transition-transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <span>Creating Link...</span>
          ) : (
            <>
              <span>Confirm Availability</span>
              <span className="material-symbols-outlined text-[20px]">check</span>
            </>
          )}
        </button>
      </div>

      {/* Timezone Modal */}
      {showTimezoneModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in p-0 sm:p-4">
          <div className="w-full max-w-md h-[80vh] sm:h-[600px] bg-background-light dark:bg-background-dark rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="p-4 border-b border-charcoal/5 dark:border-white/5 flex items-center gap-2">
              <span className="material-symbols-outlined text-charcoal dark:text-white">search</span>
              <input
                type="text"
                placeholder="Search code (e.g. EST) or name..."
                className="flex-1 bg-transparent border-none outline-none text-charcoal dark:text-white placeholder-charcoal/40 dark:placeholder-white/40 font-medium"
                autoFocus
                value={timezoneSearch}
                onChange={(e) => setTimezoneSearch(e.target.value)}
              />
              <button
                onClick={() => setShowTimezoneModal(false)}
                className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
              >
                <span className="material-symbols-outlined text-charcoal dark:text-white">close</span>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {filteredTimezones.map(tz => {
                const isSelected = timezone === tz.iana;
                return (
                  <button
                    key={tz.iana}
                    onClick={() => {
                      setTimezone(tz.iana);
                      setShowTimezoneModal(false);
                      setTimezoneSearch('');
                    }}
                    className={`w-full text-left px-4 py-3 rounded-lg flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 transition-colors ${isSelected ? 'bg-primary/10' : ''}`}
                  >
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className={`text-base font-bold w-12 ${isSelected ? 'text-charcoal dark:text-white' : 'text-charcoal dark:text-white'}`}>
                          {tz.code}
                        </span>
                        <span className="text-sm font-medium text-charcoal/80 dark:text-white/80">
                          {tz.label}
                        </span>
                      </div>
                    </div>
                    {isSelected && <span className="material-symbols-outlined text-primary text-[20px]">check</span>}
                  </button>
                );
              })}
              {filteredTimezones.length === 0 && (
                <div className="p-8 text-center text-charcoal/40 dark:text-white/40 font-medium">
                  No standard timezones found matching "{timezoneSearch}"
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SelectTimeSlots;