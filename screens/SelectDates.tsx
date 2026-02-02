import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

// Standardized Timezone List with Codes/Acronyms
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

const SelectDates: React.FC = () => {
  const navigate = useNavigate();
  const [viewDate, setViewDate] = useState(new Date());

  // Selection State
  const [selectedDates, setSelectedDates] = useState<Set<string>>(new Set());

  // Drag Selection State
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<Date | null>(null);
  const [dragCurrent, setDragCurrent] = useState<Date | null>(null);
  const [isSelectionMode, setIsSelectionMode] = useState(true); // true = add, false = remove

  // Timezone State
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [showTimezoneModal, setShowTimezoneModal] = useState(false);
  const [timezoneSearch, setTimezoneSearch] = useState('');

  // Find the current active timezone object from the preset list
  const currentTzObj = useMemo(() => {
    return PRESET_TIMEZONES.find(t => t.iana === timezone) || { code: 'LOC', label: 'Local Time', iana: timezone };
  }, [timezone]);

  // Filter timezones based on code or label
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

  // Helper: Format date as YYYY-MM-DD for storage
  const formatDateKey = (date: Date) => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  // Initialize with today selected if empty for better UX
  useEffect(() => {
    if (selectedDates.size === 0) {
      const today = new Date();
      setSelectedDates(new Set([formatDateKey(today)]));
    }
  }, []);

  // Handle global mouse up to stop dragging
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

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const handlePrevMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  };

  // --- Drag Logic ---

  const onPointerDown = (date: Date, e: React.PointerEvent) => {
    // Determine selection mode based on start date state
    const key = formatDateKey(date);
    const isCurrentlySelected = selectedDates.has(key);

    setIsDragging(true);
    setDragStart(date);
    setDragCurrent(date);
    setIsSelectionMode(!isCurrentlySelected);
  };

  const onPointerEnter = (date: Date) => {
    if (isDragging) {
      setDragCurrent(date);
    }
  };

  const getDatesInRange = (start: Date, end: Date) => {
    const dates: Date[] = [];
    const current = new Date(start);
    current.setHours(0, 0, 0, 0);
    const endNorm = new Date(end);
    endNorm.setHours(0, 0, 0, 0);

    const step = endNorm >= current ? 1 : -1;

    while (true) {
      dates.push(new Date(current));
      if (current.getTime() === endNorm.getTime()) break;
      current.setDate(current.getDate() + step);
    }
    return dates;
  };

  const commitDragSelection = () => {
    if (!dragStart || !dragCurrent) {
      setIsDragging(false);
      setDragStart(null);
      setDragCurrent(null);
      return;
    }

    const range = getDatesInRange(dragStart, dragCurrent);
    const newSelected = new Set(selectedDates);

    range.forEach(d => {
      const key = formatDateKey(d);
      if (isSelectionMode) {
        newSelected.add(key);
      } else {
        newSelected.delete(key);
      }
    });

    setSelectedDates(newSelected);
    setIsDragging(false);
    setDragStart(null);
    setDragCurrent(null);
  };

  const isDateEffectivelySelected = (date: Date) => {
    const key = formatDateKey(date);
    const isCommitted = selectedDates.has(key);

    if (!isDragging || !dragStart || !dragCurrent) {
      return isCommitted;
    }

    const start = dragStart.getTime();
    const current = dragCurrent.getTime();
    const d = date.getTime();

    const dTime = new Date(d).setHours(0, 0, 0, 0);
    const sTime = new Date(start).setHours(0, 0, 0, 0);
    const cTime = new Date(current).setHours(0, 0, 0, 0);

    const inRange = (dTime >= Math.min(sTime, cTime) && dTime <= Math.max(sTime, cTime));

    if (inRange) {
      return isSelectionMode;
    }
    return isCommitted;
  };

  // --- Range Shortcuts ---

  const selectRange = (daysCount: number) => {
    const newSelected = new Set<string>();
    const today = new Date();
    for (let i = 0; i < daysCount; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      newSelected.add(formatDateKey(d));
    }
    setSelectedDates(newSelected);
    setViewDate(new Date());
  };

  const selectThisMonth = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const newSelected = new Set<string>();

    for (let i = today.getDate(); i <= daysInMonth; i++) {
      const d = new Date(year, month, i);
      newSelected.add(formatDateKey(d));
    }
    setSelectedDates(newSelected);
    setViewDate(new Date());
  };

  const generateGrid = () => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const startDay = getFirstDayOfMonth(year, month);

    const prevMonthDays = [];
    const prevMonthYear = month === 0 ? year - 1 : year;
    const prevMonthIdx = month === 0 ? 11 : month - 1;
    const prevMonthTotal = getDaysInMonth(prevMonthYear, prevMonthIdx);

    for (let i = 0; i < startDay; i++) {
      prevMonthDays.unshift(prevMonthTotal - i);
    }

    const currentDays = Array.from({ length: daysInMonth }, (_, i) => i + 1);

    const totalCells = startDay + daysInMonth;
    const nextMonthDaysCount = (totalCells % 7 === 0) ? 0 : 7 - (totalCells % 7);
    const nextMonthDays = Array.from({ length: nextMonthDaysCount }, (_, i) => i + 1);

    return { prevMonthDays, currentDays, nextMonthDays, year, month };
  };

  const { prevMonthDays, currentDays, nextMonthDays, year, month } = generateGrid();

  const monthName = viewDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const handleContinue = () => {
    const sortedDates = Array.from(selectedDates).sort();
    navigate('/slots', { state: { dates: sortedDates, timezone } });
  };

  return (
    <div className="relative flex h-full min-h-screen w-full flex-col overflow-hidden shadow-2xl bg-background-light dark:bg-background-dark md:max-w-4xl md:mx-auto md:rounded-3xl md:my-8 md:border md:border-white/20 md:min-h-[800px]">
      <header className="flex flex-col pt-8 pb-4 px-6 md:px-10 bg-background-light dark:bg-background-dark sticky top-0 z-20">
        <div className="flex items-center justify-between mb-6 relative">
          <button
            onClick={() => navigate('/')}
            className="flex items-center justify-center p-2 -ml-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <span className="material-symbols-outlined text-[24px]">arrow_back</span>
          </button>

          {/* Centered Logo - Hidden on smaller mobile if needed, or kept */}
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

          <div className="flex gap-3">
            <div className="hidden md:block">
              {/* Desktop steps indicator could go here */}
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl md:text-4xl font-light tracking-tight text-charcoal dark:text-white">
              Select your<br /><span className="font-bold">dates</span>
            </h1>
            <p className="text-charcoal/60 dark:text-white/60 text-sm font-medium mt-1">
              Drag to select multiple days.
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 md:pb-0">
            <button onClick={() => selectRange(7)} className="whitespace-nowrap px-4 py-2 rounded-full bg-primary text-charcoal text-sm font-bold shadow-sm transition-transform active:scale-95 border border-primary hover:bg-primary-dark">
              Next 7 Days
            </button>
            <button onClick={() => selectRange(14)} className="whitespace-nowrap px-4 py-2 rounded-full bg-white dark:bg-white/5 text-charcoal dark:text-white text-sm font-medium border border-charcoal/10 dark:border-white/10 hover:bg-charcoal/5 dark:hover:bg-white/10 transition-colors active:scale-95">
              Next 14 Days
            </button>
            <button onClick={selectThisMonth} className="whitespace-nowrap px-4 py-2 rounded-full bg-white dark:bg-white/5 text-charcoal dark:text-white text-sm font-medium border border-charcoal/10 dark:border-white/10 hover:bg-charcoal/5 dark:hover:bg-white/10 transition-colors active:scale-95">
              This Month
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 relative w-full overflow-hidden flex flex-col px-6 md:px-10 select-none">
        <div className="glass-panel rounded-2xl p-4 md:p-6 mb-4 flex-1 flex flex-col">
          <div className="flex items-center justify-between py-2 mb-4">
            <button onClick={handlePrevMonth} className="p-2 rounded-full hover:bg-charcoal/5 dark:hover:bg-white/5 transition-colors">
              <span className="material-symbols-outlined text-[24px]">chevron_left</span>
            </button>
            <h2 className="text-xl font-bold text-charcoal dark:text-white">{monthName}</h2>
            <button onClick={handleNextMonth} className="p-2 rounded-full hover:bg-charcoal/5 dark:hover:bg-white/5 transition-colors">
              <span className="material-symbols-outlined text-[24px]">chevron_right</span>
            </button>
          </div>

          <div className="grid grid-cols-7 gap-y-6 md:gap-y-8 text-center flex-1" style={{ touchAction: 'none' }}>
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
              <div key={d} className="text-xs md:text-sm font-bold text-charcoal/40 dark:text-white/40 uppercase tracking-wider py-2">{d}</div>
            ))}

            {prevMonthDays.map((d, i) => (
              <div key={`prev-${i}`} className="flex items-center justify-center aspect-square opacity-30 pointer-events-none">
                <span className="text-charcoal dark:text-white text-sm md:text-base font-medium">{d}</span>
              </div>
            ))}

            {currentDays.map(d => {
              const dateObj = new Date(year, month, d);
              const isSelected = isDateEffectivelySelected(dateObj);
              const prevDayDate = new Date(year, month, d - 1);
              const nextDayDate = new Date(year, month, d + 1);
              const isPrevSelected = isDateEffectivelySelected(prevDayDate) && d !== 1;
              const isNextSelected = isDateEffectivelySelected(nextDayDate) && d !== currentDays.length;

              return (
                <div
                  key={d}
                  className="flex items-center justify-center aspect-square relative group"
                  onPointerDown={(e) => {
                    (e.target as Element).releasePointerCapture(e.pointerId);
                    onPointerDown(dateObj, e);
                  }}
                  onPointerEnter={() => onPointerEnter(dateObj)}
                >
                  {isSelected && isNextSelected && (
                    <div className="absolute top-1/2 -translate-y-1/2 right-0 w-1/2 h-10 md:h-12 bg-primary/20 -z-0"></div>
                  )}
                  {isSelected && isPrevSelected && (
                    <div className="absolute top-1/2 -translate-y-1/2 left-0 w-1/2 h-10 md:h-12 bg-primary/20 -z-0"></div>
                  )}

                  <button
                    className={`
                        relative w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center text-sm md:text-base font-medium transition-all duration-200 z-10
                        ${isSelected ? 'bg-primary text-charcoal font-bold shadow-md scale-110' : 'hover:bg-charcoal/5 dark:hover:bg-white/10 text-charcoal dark:text-white group-hover:scale-110'}
                    `}
                  >
                    {d}
                  </button>
                </div>
              );
            })}

            {nextMonthDays.map((d, i) => (
              <div key={`next-${i}`} className="flex items-center justify-center aspect-square opacity-30 pointer-events-none">
                <span className="text-charcoal dark:text-white text-sm md:text-base font-medium">{d}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-auto pb-4 md:pb-8 flex flex-col md:flex-row gap-4">
          <button
            onClick={() => setShowTimezoneModal(true)}
            className="flex-1 flex items-center justify-between px-4 py-3 bg-white/50 dark:bg-charcoal-light/20 rounded-xl border border-white dark:border-white/5 backdrop-blur-sm hover:bg-white/80 dark:hover:bg-charcoal-light/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-lemon-icing dark:bg-charcoal-light flex items-center justify-center border border-charcoal/5 dark:border-white/10">
                <span className="text-sm font-bold text-charcoal dark:text-white">{currentTzObj.code}</span>
              </div>
              <div className="flex flex-col items-start">
                <span className="text-xs font-bold text-charcoal dark:text-white uppercase tracking-wider">Timezone</span>
                <span className="text-sm font-medium text-charcoal/80 dark:text-white/80 truncate max-w-[150px] md:max-w-xs text-left">
                  {currentTzObj.label}
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-charcoal/40 dark:text-white/40">edit</span>
          </button>

          <button
            onClick={handleContinue}
            disabled={selectedDates.size === 0}
            className="flex-[2] flex items-center justify-center gap-3 h-14 rounded-xl bg-charcoal dark:bg-white text-white dark:text-charcoal font-bold text-lg shadow-xl shadow-charcoal/10 transition-transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span>Continue to Time Slots</span>
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </button>
        </div>
      </main>

      {/* Timezone Modal - Reuse as is but ensure good z-index and centering */}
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

export default SelectDates;