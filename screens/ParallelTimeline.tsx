import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { format, toZonedTime } from 'date-fns-tz';
import { getSession } from '../utils/api';
import { TimeSession } from '../utils/urlState';

// Standardized Timezone List w/ Codes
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

const PX_PER_HOUR = 60;
const PX_PER_MS = PX_PER_HOUR / (60 * 60 * 1000);
const LONG_PRESS_DELAY = 500; // ms

// --- Tutorial Component ---
const TutorialOverlay: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
    const [step, setStep] = useState(0);

    const steps = [
        {
            title: "Welcome to Tmily!",
            desc: "Let's quickly show you how to find the perfect meeting time across timezones.",
            icon: "waving_hand"
        },
        {
            title: "Check Your Timezone",
            desc: "The times you see are automatically converted to YOUR local time. Tap 'Viewing In' to change it if needed.",
            icon: "public",
            highlight: "timezone-btn"
        },
        {
            title: "Find Available Slots",
            desc: "Green blocks show when everyone is free. Tap or drag on these blocks to select a specific time.",
            icon: "event_available",
            highlight: "timeline-area"
        },
        {
            title: "Pro Tip: Mobile Selection",
            desc: "On mobile/touch devices, LONG PRESS on a slot to start selecting, then drag to adjust the duration.",
            icon: "touch_app"
        },
        {
            title: "Copy & Share",
            desc: "Once you've picked a time, the details appear at the bottom. Tapping 'Copy' gives you a formatted message ready to send!",
            icon: "content_copy",
            highlight: "bottom-sheet"
        }
    ];

    const currentStep = steps[step];

    const handleNext = () => {
        if (step < steps.length - 1) {
            setStep(step + 1);
        } else {
            onComplete();
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-6">
            <div className="bg-white dark:bg-surface-dark rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden flex flex-col animate-fade-in-up">
                <div className="p-8 flex flex-col items-center text-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-primary-dark dark:text-primary mb-2">
                        <span className="material-symbols-outlined text-[32px]">{currentStep.icon}</span>
                    </div>
                    <h3 className="text-2xl font-bold text-charcoal dark:text-white">{currentStep.title}</h3>
                    <p className="text-charcoal/70 dark:text-white/70 leading-relaxed">
                        {currentStep.desc}
                    </p>
                </div>

                <div className="p-6 bg-background-light dark:bg-black/20 flex items-center justify-between">
                    <div className="flex gap-2">
                        {steps.map((_, i) => (
                            <div key={i} className={`h-2 rounded-full transition-all duration-300 ${i === step ? 'w-6 bg-primary' : 'w-2 bg-charcoal/20 dark:bg-white/20'}`} />
                        ))}
                    </div>
                    <button
                        onClick={handleNext}
                        className="px-6 py-2.5 bg-charcoal dark:bg-white text-white dark:text-charcoal rounded-xl font-bold shadow-lg shadow-charcoal/20 active:scale-95 transition-transform"
                    >
                        {step === steps.length - 1 ? "Let's Go!" : "Next"}
                    </button>
                </div>
            </div>
        </div>
    );
};


const ParallelTimeline: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [session, setSession] = useState<TimeSession | null>(null);
    const [receiverZone, setReceiverZone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
    const [loading, setLoading] = useState(true);

    // Selection State
    const [selection, setSelection] = useState<{ start: number, end: number } | null>(null);
    const [isDragSelecting, setIsDragSelecting] = useState(false);
    const [copied, setCopied] = useState(false);

    // Drag Constraint State
    const dragConstraints = useRef<{ min: number, max: number } | null>(null);

    // Mobile Long Press State
    const longPressTimer = useRef<NodeJS.Timeout | null>(null);
    const isLongPressActive = useRef(false);
    const initialTouchPos = useRef<{ x: number, y: number } | null>(null);

    // Timezone Modal State
    const [showTimezoneModal, setShowTimezoneModal] = useState(false);
    const [timezoneSearch, setTimezoneSearch] = useState('');

    // Tutorial State
    const [showTutorial, setShowTutorial] = useState(false);

    // Parse URL Data (ID or Legacy Query Param)
    useEffect(() => {
        const fetchData = async () => {
            const id = searchParams.get('id');
            if (id) {
                const data = await getSession(id);
                if (data) {
                    setSession(data);
                }
            }
            setLoading(false);
        };
        fetchData();
    }, [searchParams]);

    // Check Tutorial on Load
    useEffect(() => {
        const hasSeen = localStorage.getItem('tmily_tutorial_seen');
        if (!hasSeen && !loading && session) {
            setShowTutorial(true);
        }
    }, [loading, session]);

    const handleTutorialComplete = () => {
        setShowTutorial(false);
        localStorage.setItem('tmily_tutorial_seen', 'true');
    };

    // Derived Data: Timezone Objects
    const currentTzObj = useMemo(() => {
        return PRESET_TIMEZONES.find(t => t.iana === receiverZone) || { code: 'LOC', label: 'Local Time', iana: receiverZone };
    }, [receiverZone]);

    const senderTzObj = useMemo(() => {
        if (!session) return { code: 'SENDER', label: 'Sender Time', iana: 'UTC' };
        return PRESET_TIMEZONES.find(t => t.iana === session.senderZone) || { code: 'SENDER', label: session.senderZone, iana: session.senderZone };
    }, [session]);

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

    // --- Grouping Logic ---
    const groupedDays = useMemo(() => {
        if (!session || session.slots.length === 0) return [];

        const groups: Record<string, { date: Date, slots: typeof session.slots, startTime: number, endTime: number, height: number, ticks: number[] }> = {};

        session.slots.forEach(slot => {
            const startTs = new Date(slot.start).getTime();
            const zonedStart = toZonedTime(startTs, receiverZone);
            const dayKey = format(zonedStart, 'yyyy-MM-dd');

            if (!groups[dayKey]) {
                groups[dayKey] = { date: zonedStart, slots: [], startTime: 0, endTime: 0, height: 0, ticks: [] };
            }
            groups[dayKey].slots.push(slot);
        });

        return Object.values(groups).sort((a, b) => a.date.getTime() - b.date.getTime()).map(group => {
            const timestamps = group.slots.flatMap(s => [new Date(s.start).getTime(), new Date(s.end).getTime()]);
            const minTime = Math.min(...timestamps);
            const maxTime = Math.max(...timestamps);

            const startBuffer = 1 * 60 * 60 * 1000;
            const endBuffer = 1 * 60 * 60 * 1000;

            const startDate = new Date(minTime - startBuffer);
            startDate.setMinutes(0, 0, 0);

            const endDate = new Date(maxTime + endBuffer);
            if (endDate.getMinutes() !== 0) {
                endDate.setHours(endDate.getHours() + 1);
                endDate.setMinutes(0, 0, 0);
            }

            const startTime = startDate.getTime();
            const endTime = endDate.getTime();
            const height = (endTime - startTime) * PX_PER_MS;

            const ticks = [];
            let t = startTime;
            while (t <= endTime) {
                ticks.push(t);
                t += 60 * 60 * 1000;
            }

            return { ...group, startTime, endTime, height, ticks };
        });
    }, [session, receiverZone]);


    // --- Interaction Handlers (Refined for Mobile) ---

    const startSelection = (y: number, dayMetrics: any, target: Element, pointerId: number) => {
        const rawTime = dayMetrics.startTime + (y / PX_PER_MS);

        const clickedSlot = dayMetrics.slots.find((slot: any) => {
            const s = new Date(slot.start).getTime();
            const e = new Date(slot.end).getTime();
            return rawTime >= s && rawTime <= e;
        });

        if (!clickedSlot) return;

        // Vibrate if available (haptic feedback for long press)
        if (navigator.vibrate) navigator.vibrate(50);

        const sortedDaySlots = [...dayMetrics.slots].sort((a: any, b: any) =>
            new Date(a.start).getTime() - new Date(b.start).getTime()
        );

        const clickedIndex = sortedDaySlots.indexOf(clickedSlot);
        let minTime = new Date(clickedSlot.start).getTime();
        let maxTime = new Date(clickedSlot.end).getTime();

        for (let i = clickedIndex - 1; i >= 0; i--) {
            const prev = sortedDaySlots[i];
            const prevEnd = new Date(prev.end).getTime();
            const currStart = minTime;
            if (Math.abs(currStart - prevEnd) <= 1000) {
                minTime = new Date(prev.start).getTime();
            } else {
                break;
            }
        }

        for (let i = clickedIndex + 1; i < sortedDaySlots.length; i++) {
            const next = sortedDaySlots[i];
            const nextStart = new Date(next.start).getTime();
            const currEnd = maxTime;
            if (Math.abs(nextStart - currEnd) <= 1000) {
                maxTime = new Date(next.end).getTime();
            } else {
                break;
            }
        }

        dragConstraints.current = { min: minTime, max: maxTime };
        const step = 15 * 60 * 1000;
        const t = Math.round(rawTime / step) * step;
        const clampedStart = Math.max(minTime, Math.min(maxTime, t));

        target.setPointerCapture(pointerId);
        setIsDragSelecting(true);
        setSelection({ start: clampedStart, end: clampedStart });
    };

    const handlePointerDown = (e: React.PointerEvent, dayMetrics: any) => {
        e.stopPropagation(); // Prevent parent scrolling interference if needed (usually defaults allow it)
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const y = e.clientY - rect.top;

        // Desktop: Instant select
        // Mobile: Long press required
        const isTouch = e.pointerType === 'touch';

        if (isTouch) {
            initialTouchPos.current = { x: e.clientX, y: e.clientY };
            isLongPressActive.current = false;

            // Start Long Press Timer
            longPressTimer.current = setTimeout(() => {
                isLongPressActive.current = true;
                startSelection(y, dayMetrics, e.target as Element, e.pointerId);
            }, LONG_PRESS_DELAY);
        } else {
            // Mouse behavior: immediate selection
            startSelection(y, dayMetrics, e.target as Element, e.pointerId);
        }
    };

    const handlePointerMove = (e: React.PointerEvent, dayMetrics: any) => {
        // Mobile: Detect Scroll vs Hold
        if (e.pointerType === 'touch' && !isDragSelecting && initialTouchPos.current) {
            const moveX = Math.abs(e.clientX - initialTouchPos.current.x);
            const moveY = Math.abs(e.clientY - initialTouchPos.current.y);

            // If moved significantly before timer fires, cancel timer (it's a scroll)
            if (moveX > 10 || moveY > 10) {
                if (longPressTimer.current) clearTimeout(longPressTimer.current);
            }
        }

        if (!isDragSelecting || !selection || !dragConstraints.current) return;

        // Use clientY relative to the container for updates
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const y = e.clientY - rect.top;

        // Auto-scroll logic could go here, but omitted for simplicity

        const rawTime = dayMetrics.startTime + (y / PX_PER_MS);
        const step = 15 * 60 * 1000;
        let t = Math.round(rawTime / step) * step;

        t = Math.max(dragConstraints.current.min, Math.min(dragConstraints.current.max, t));

        setSelection(prev => prev ? { ...prev, end: t } : null);
    };

    const handlePointerUp = (e: React.PointerEvent) => {
        if (longPressTimer.current) clearTimeout(longPressTimer.current);
        initialTouchPos.current = null;

        if (isDragSelecting) {
            setIsDragSelecting(false);
            dragConstraints.current = null;
            try {
                (e.target as Element).releasePointerCapture(e.pointerId);
            } catch (err) { /* ignore if lost capture */ }

            if (selection && selection.end < selection.start) {
                setSelection({ start: selection.end, end: selection.start });
            }
        }
    };

    const getSelectionDetails = () => {
        if (!selection) return null;
        const s = Math.min(selection.start, selection.end);
        const e = Math.max(selection.start, selection.end);

        const myStart = toZonedTime(s, currentTzObj.iana);
        const myEnd = toZonedTime(e, currentTzObj.iana);

        const theirStart = toZonedTime(s, senderTzObj.iana);
        const theirEnd = toZonedTime(e, senderTzObj.iana);

        return {
            myTime: `${format(myStart, 'h:mm a')} - ${format(myEnd, 'h:mm a')}`,
            theirTime: `${format(theirStart, 'h:mm a')} - ${format(theirEnd, 'h:mm a')}`,
            myDate: format(myStart, 'EEE, MMM d'),
            theirDate: format(theirStart, 'EEE, MMM d'),
            theirZone: senderTzObj.code
        };
    }

    const handleCopy = () => {
        if (!selection) return;
        const details = getSelectionDetails();
        if (!details) return;

        const text = `Let's meet at ${details.myTime} (${currentTzObj.code}) / ${details.theirTime} (${details.theirZone})`;

        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const getDurationFullLabel = () => {
        if (!selection) return "1 Hour";
        const mins = Math.abs(selection.end - selection.start) / 60000;
        if (mins < 60) return `${mins.toFixed(0)} Minutes`;
        const hours = mins / 60;
        return Number.isInteger(hours) ? `${hours} Hours` : `${hours.toFixed(1)} Hours`;
    };

    const getDurationLabel = () => {
        if (!selection) return "1H";
        const mins = Math.abs(selection.end - selection.start) / 60000;
        if (mins < 60) return `${mins.toFixed(0)}m`;
        const hours = mins / 60;
        return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
    };

    if (loading) return (
        <div className="flex h-screen items-center justify-center bg-background-light dark:bg-background-dark p-6">
            <div className="flex flex-col items-center gap-4 text-center">
                <div className="w-12 h-12 rounded-full border-4 border-charcoal/10 border-t-primary animate-spin"></div>
                <p className="text-charcoal/60 dark:text-white/60 font-medium">Loading timeline...</p>
            </div>
        </div>
    );

    if (!session || groupedDays.length === 0) return (
        <div className="flex h-screen items-center justify-center bg-background-light dark:bg-background-dark p-6">
            <div className="glass-panel p-8 rounded-2xl text-center max-w-sm">
                <span className="material-symbols-outlined text-[48px] text-charcoal/20 dark:text-white/20 mb-4">link_off</span>
                <h2 className="text-xl font-bold text-charcoal dark:text-white mb-2">Invalid or Expired Link</h2>
                <p className="text-charcoal/60 dark:text-white/60 mb-6">We couldn't find the availability session you are looking for.</p>
                <button onClick={() => navigate('/')} className="px-6 py-2.5 bg-charcoal dark:bg-white text-white dark:text-charcoal rounded-lg font-bold">Go Home</button>
            </div>
        </div>
    );

    return (
        <div className="relative flex h-full min-h-screen w-full flex-col overflow-hidden max-w-md md:max-w-full mx-auto bg-background-light dark:bg-background-dark font-display text-charcoal dark:text-white md:px-8 md:py-8">

            {showTutorial && <TutorialOverlay onComplete={handleTutorialComplete} />}

            {/* Desktop Wrapper */}
            <div className="md:max-w-6xl md:mx-auto md:w-full md:bg-surface-light md:dark:bg-surface-dark md:rounded-3xl md:shadow-2xl md:overflow-hidden md:flex md:flex-col md:h-[85vh]">

                {/* 1. Improved Sticky Header */}
                <header className="flex flex-col z-40 bg-background-light/95 dark:bg-surface-dark/95 backdrop-blur-md shadow-sm border-b border-black/5 dark:border-white/5 sticky top-0 transition-all md:relative md:bg-transparent md:border-b-charcoal/5">
                    <div className="flex items-center justify-between px-4 pt-3 pb-1 md:p-6">
                        <button
                            onClick={() => navigate('/')}
                            className="p-2 -ml-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                        >
                            <span className="material-symbols-outlined text-charcoal dark:text-white">arrow_back</span>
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

                        <div className="w-8"></div>
                    </div>

                    {/* Redesigned Timezone Control Bar */}
                    <div className="px-4 pb-4 md:px-6 md:pb-6" id="timezone-btn">
                        <button
                            onClick={() => setShowTimezoneModal(true)}
                            className="w-full flex items-center justify-between bg-white dark:bg-black/20 rounded-xl px-4 py-3 shadow-sm border border-black/5 dark:border-white/5 active:scale-[0.99] transition-transform hover:border-black/10 dark:hover:border-white/10"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary-dark dark:text-primary">
                                    <span className="material-symbols-outlined text-[18px]">public</span>
                                </div>
                                <div className="flex flex-col items-start">
                                    <span className="text-[10px] font-bold text-text-sub uppercase tracking-wider">Viewing In</span>
                                    <div className="text-sm font-bold text-charcoal dark:text-white flex items-center gap-1">
                                        {currentTzObj.label}
                                        <span className="font-normal opacity-60">({currentTzObj.code})</span>
                                    </div>
                                </div>
                            </div>
                            <span className="material-symbols-outlined text-charcoal/40 dark:text-white/40">expand_more</span>
                        </button>
                    </div>
                </header>

                <div className="flex-1 flex flex-col md:flex-row overflow-hidden" id="timeline-area">
                    {/* 2. Horizontal Scroll Area for Days (Snap + Visuals) */}
                    <div className="flex-1 w-full overflow-x-auto overflow-y-hidden bg-[#E6E4DF] dark:bg-black/20 snap-x snap-mandatory md:bg-transparent md:dark:bg-transparent">
                        <div className="flex gap-4 px-4 py-6 h-full items-start md:p-6 md:gap-6">
                            {groupedDays.map((day, index) => {
                                // Calculate available range for badge
                                const slotCount = day.slots.length;

                                return (
                                    <div key={index} className="snap-center shrink-0 flex-none w-[85vw] max-w-[340px] md:w-[360px] flex flex-col h-full bg-surface-light dark:bg-surface-dark rounded-2xl border border-charcoal/5 dark:border-white/5 shadow-md overflow-hidden relative md:shadow-lg">
                                        {/* Day Header with Availability Badge */}
                                        <div className="p-4 bg-surface-light dark:bg-surface-dark border-b border-charcoal/5 dark:border-white/5 flex items-center justify-between z-10 relative">
                                            <div>
                                                <span className="text-xs font-bold text-primary-dark dark:text-primary uppercase tracking-wider block mb-0.5">
                                                    {format(day.date, 'EEEE')}
                                                </span>
                                                <span className="text-xl font-extrabold text-charcoal dark:text-white">
                                                    {format(day.date, 'MMMM d')}
                                                </span>
                                            </div>
                                            {slotCount > 0 ? (
                                                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-800">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                                                    <span className="text-[10px] font-bold text-green-800 dark:text-green-300 uppercase tracking-wide">
                                                        {slotCount} Slot{slotCount > 1 ? 's' : ''}
                                                    </span>
                                                </div>
                                            ) : (
                                                <div className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">No Slots</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Column Labels */}
                                        <div className="flex border-b border-black/5 dark:border-white/5 bg-background-light dark:bg-background-dark/50 z-10 relative shadow-sm">
                                            <div className="flex-1 py-2 text-center border-r border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02]">
                                                <span className="text-[9px] font-bold text-text-sub/50 dark:text-white/40 uppercase tracking-widest block mb-0.5">THEM</span>
                                                <span className="text-[10px] font-bold text-text-sub dark:text-white uppercase tracking-widest">
                                                    {senderTzObj.code}
                                                </span>
                                            </div>
                                            <div className="flex-1 py-2 text-center">
                                                <span className="text-[9px] font-bold text-text-sub/50 dark:text-white/40 uppercase tracking-widest block mb-0.5">YOU</span>
                                                <span className="text-[10px] font-bold text-text-sub dark:text-white uppercase tracking-widest">
                                                    {currentTzObj.code}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Vertical Timeline for Day */}
                                        <div className="flex-1 overflow-y-auto relative bg-[#F9F9F9] dark:bg-[#151b20]">
                                            <div
                                                className="relative w-full"
                                                style={{ height: `${day.height}px` }}
                                                onPointerDown={(e) => handlePointerDown(e, day)}
                                                onPointerMove={(e) => handlePointerMove(e, day)}
                                                onPointerUp={handlePointerUp}
                                                onPointerCancel={handlePointerUp}
                                            >
                                                {/* Layer 1: Backgrounds & Grid Lines (z-0) */}
                                                {day.ticks.map((tick) => {
                                                    const top = (tick - day.startTime) * PX_PER_MS;
                                                    const dateObj = new Date(tick);
                                                    const senderZoned = toZonedTime(dateObj, senderTzObj.iana);
                                                    const receiverZoned = toZonedTime(dateObj, currentTzObj.iana);

                                                    const senderHour = parseInt(format(senderZoned, 'H'));
                                                    const receiverHour = parseInt(format(receiverZoned, 'H'));

                                                    const isSenderNight = senderHour < 6 || senderHour >= 20;
                                                    const isReceiverNight = receiverHour < 6 || receiverHour >= 20;

                                                    return (
                                                        <div
                                                            key={`bg-${tick}`}
                                                            className="absolute left-0 right-0 border-t border-dashed border-charcoal/5 dark:border-white/5 flex pointer-events-none z-0"
                                                            style={{ top: `${top}px`, height: `${PX_PER_HOUR}px` }}
                                                        >
                                                            {/* Left Column (Sender) */}
                                                            <div className={`flex-1 relative border-r border-charcoal/5 dark:border-white/5 ${isSenderNight ? 'bg-indigo-950/10 dark:bg-indigo-950/30' : 'bg-orange-50/20 dark:bg-amber-500/5'}`}>
                                                                {isSenderNight ? (
                                                                    <span className="absolute top-1.5 left-12 material-symbols-outlined text-xs opacity-20 text-indigo-800 dark:text-indigo-200">bedtime</span>
                                                                ) : (
                                                                    senderHour === 12 && <span className="absolute top-1.5 left-12 material-symbols-outlined text-xs opacity-20 text-orange-500">sunny</span>
                                                                )}
                                                            </div>

                                                            {/* Right Column (Receiver) */}
                                                            <div className={`flex-1 relative ${isReceiverNight ? 'bg-indigo-950/5 dark:bg-indigo-950/20' : ''}`}>
                                                                {isReceiverNight ? (
                                                                    <span className="absolute top-1.5 right-12 material-symbols-outlined text-xs opacity-20 text-indigo-800 dark:text-indigo-200">bedtime</span>
                                                                ) : (
                                                                    receiverHour === 12 && <span className="absolute top-1.5 right-12 material-symbols-outlined text-xs opacity-20 text-orange-500">sunny</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                })}

                                                {/* Center Divider */}
                                                <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-charcoal/10 dark:bg-white/10 -translate-x-1/2 pointer-events-none z-0"></div>

                                                {/* Layer 2: Available Slots (z-10) - High Contrast Islands */}
                                                {day.slots.map((slot, i) => {
                                                    const s = new Date(slot.start).getTime();
                                                    const e = new Date(slot.end).getTime();
                                                    const top = (s - day.startTime) * PX_PER_MS;
                                                    const height = (e - s) * PX_PER_MS;

                                                    if (e <= day.startTime || s >= day.endTime) return null;

                                                    return (
                                                        <React.Fragment key={i}>
                                                            <div
                                                                className="absolute left-0 w-1/2 bg-white/90 dark:bg-surface-dark/90 backdrop-blur-sm pointer-events-none border-y border-l border-r border-charcoal/10 dark:border-white/20 z-10 shadow-sm"
                                                                style={{ top: `${Math.max(0, top)}px`, height: `${height}px` }}
                                                            >
                                                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-green-500"></div>
                                                            </div>
                                                            <div
                                                                className="absolute right-0 w-1/2 bg-white/90 dark:bg-surface-dark/90 backdrop-blur-sm pointer-events-none border-y border-r border-charcoal/10 dark:border-white/20 z-10 shadow-sm"
                                                                style={{ top: `${Math.max(0, top)}px`, height: `${height}px` }}
                                                            >
                                                                <div className="absolute right-0 top-0 bottom-0 w-1 bg-green-500"></div>
                                                            </div>
                                                        </React.Fragment>
                                                    );
                                                })}

                                                {/* Layer 3: Selection (z-20) */}
                                                {selection && selection.start >= day.startTime && selection.end <= day.endTime && (
                                                    <>
                                                        <div
                                                            className="absolute left-0 right-0 bg-primary/90 pointer-events-none z-20 shadow-md ring-1 ring-primary-dark/20"
                                                            style={{
                                                                top: `${(Math.min(selection.start, selection.end) - day.startTime) * PX_PER_MS}px`,
                                                                height: `${Math.max(1, Math.abs(selection.end - selection.start) * PX_PER_MS)}px`
                                                            }}
                                                        >
                                                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white text-charcoal text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm whitespace-nowrap border border-charcoal/10">
                                                                {getDurationLabel()}
                                                            </div>
                                                        </div>
                                                        <div
                                                            className="absolute left-0 right-0 h-0.5 bg-charcoal dark:bg-white z-20 pointer-events-none"
                                                            style={{
                                                                top: `${(Math.min(selection.start, selection.end) - day.startTime) * PX_PER_MS}px`
                                                            }}
                                                        >
                                                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-charcoal dark:bg-white rounded-full"></div>
                                                        </div>
                                                    </>
                                                )}

                                                {/* Layer 4: Text Labels (z-30) */}
                                                {day.ticks.map((tick) => {
                                                    const top = (tick - day.startTime) * PX_PER_MS;
                                                    const dateObj = new Date(tick);
                                                    const senderZoned = toZonedTime(dateObj, senderTzObj.iana);
                                                    const receiverZoned = toZonedTime(dateObj, currentTzObj.iana);

                                                    const senderLabel = format(senderZoned, 'h a').replace(':00', '').replace(' ', '');
                                                    const receiverLabel = format(receiverZoned, 'h a').replace(':00', '').replace(' ', '');

                                                    const senderHour = parseInt(format(senderZoned, 'H'));
                                                    const receiverHour = parseInt(format(receiverZoned, 'H'));
                                                    const isSenderNight = senderHour < 6 || senderHour >= 20;
                                                    const isReceiverNight = receiverHour < 6 || receiverHour >= 20;

                                                    return (
                                                        <div
                                                            key={`txt-${tick}`}
                                                            className="absolute left-0 right-0 flex pointer-events-none z-30"
                                                            style={{ top: `${top}px`, height: `${PX_PER_HOUR}px` }}
                                                        >
                                                            <div className="flex-1 relative">
                                                                <span className={`absolute top-1 left-3 text-sm font-bold ${isSenderNight ? 'text-charcoal/30 dark:text-white/30' : 'text-charcoal/50 dark:text-white/50'}`}>
                                                                    {senderLabel}
                                                                </span>
                                                            </div>
                                                            <div className="flex-1 relative">
                                                                <span className={`absolute top-1 right-3 text-sm font-bold ${isReceiverNight ? 'text-charcoal/30 dark:text-white/30' : 'text-charcoal/50 dark:text-white/50'}`}>
                                                                    {receiverLabel}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* 4. Bottom Sheet (Desktop: Sidebar) */}
                    <div className="bg-surface-light dark:bg-surface-dark rounded-t-3xl shadow-[0_-4px_20px_rgba(0,0,0,0.1)] p-6 z-30 md:w-[350px] md:rounded-none md:border-l md:border-charcoal/5 md:bg-white md:dark:bg-black/10" id="bottom-sheet">
                        {!selection ? (
                            <div className="text-center py-2 opacity-50 flex flex-col items-center justify-center h-full">
                                <span className="material-symbols-outlined text-4xl mb-2 opacity-30">touch_app</span>
                                <p className="text-sm font-bold">Tap timeline to select a time</p>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-5 animate-fade-in justify-center h-full">
                                <div className="flex flex-col gap-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-text-sub dark:text-gray-400 uppercase tracking-wider">Selection Details</span>
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-primary/20 text-charcoal dark:text-white uppercase tracking-wider">
                                            {getDurationFullLabel()}
                                        </span>
                                    </div>

                                    <div className="flex gap-4 flex-col sm:flex-row md:flex-col">
                                        {/* Your Time */}
                                        <div className="flex-1 bg-white dark:bg-white/5 rounded-xl p-3 border border-charcoal/5 dark:border-white/5">
                                            <div className="text-[10px] font-bold text-text-sub/70 dark:text-white/40 uppercase tracking-widest mb-1">Your Time</div>
                                            <div className="text-lg font-bold text-charcoal dark:text-white leading-tight">
                                                {getSelectionDetails()?.myTime}
                                            </div>
                                            <div className="text-xs text-text-sub dark:text-gray-400 mt-1 font-medium">
                                                {getSelectionDetails()?.myDate}
                                            </div>
                                        </div>

                                        {/* Their Time */}
                                        <div className="flex-1 bg-black/[0.03] dark:bg-white/5 rounded-xl p-3 border border-charcoal/5 dark:border-white/5">
                                            <div className="text-[10px] font-bold text-text-sub/70 dark:text-white/40 uppercase tracking-widest mb-1">Their Time</div>
                                            <div className="text-lg font-bold text-charcoal/80 dark:text-white/80 leading-tight">
                                                {getSelectionDetails()?.theirTime}
                                            </div>
                                            <div className="text-xs text-text-sub/70 dark:text-gray-500 mt-1 font-medium flex items-center justify-between">
                                                <span>{getSelectionDetails()?.theirDate}</span>
                                                <span className="opacity-75">{getSelectionDetails()?.theirZone}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <button
                                    onClick={handleCopy}
                                    className="w-full h-12 bg-[#A5D8F3] hover:bg-[#8CCDF0] active:scale-[0.98] rounded-xl flex items-center justify-center gap-2 text-charcoal font-bold text-base shadow-sm transition-all"
                                >
                                    <span className="material-symbols-outlined">{copied ? 'check' : 'content_copy'}</span>
                                    <span>{copied ? 'Copied Details!' : 'Copy to Clipboard'}</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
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
                                const isSelected = receiverZone === tz.iana;
                                const now = new Date();
                                const timeInZone = toZonedTime(now, tz.iana);
                                const timeStr = format(timeInZone, 'h:mm a');
                                const offset = new Intl.DateTimeFormat('en-US', {
                                    timeZone: tz.iana,
                                    timeZoneName: 'longOffset'
                                }).formatToParts(now).find(p => p.type === 'timeZoneName')?.value || '';

                                const hour = parseInt(format(timeInZone, 'H'));
                                const isNight = hour < 6 || hour >= 20;

                                return (
                                    <button
                                        key={tz.iana}
                                        onClick={() => {
                                            setReceiverZone(tz.iana);
                                            setShowTimezoneModal(false);
                                            setTimezoneSearch('');
                                        }}
                                        className={`w-full text-left px-4 py-3 rounded-lg flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 transition-colors ${isSelected ? 'bg-primary/10' : ''}`}
                                    >
                                        <div className="flex flex-col flex-1 min-w-0 mr-4">
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <span className={`text-base font-bold w-12 ${isSelected ? 'text-charcoal dark:text-white' : 'text-charcoal dark:text-white'}`}>
                                                    {tz.code}
                                                </span>
                                                <span className="text-sm font-bold text-charcoal dark:text-white flex items-center gap-1">
                                                    {timeStr}
                                                    {isNight ? (
                                                        <span className="material-symbols-outlined text-[14px] text-indigo-400">bedtime</span>
                                                    ) : (
                                                        <span className="material-symbols-outlined text-[14px] text-orange-400">sunny</span>
                                                    )}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2 text-xs text-text-sub dark:text-white/60">
                                                <span className="truncate">{tz.label}</span>
                                                <span className="w-1 h-1 rounded-full bg-current opacity-50 shrink-0"></span>
                                                <span className="whitespace-nowrap font-mono opacity-80">{offset}</span>
                                            </div>
                                        </div>
                                        {isSelected && <span className="material-symbols-outlined text-primary text-[20px]">check</span>}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ParallelTimeline;