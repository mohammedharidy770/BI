import {
  ChevronDown,
  ChevronUp,
  Flower2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Video,
} from 'lucide-react';
import { CHAPTER_START_TIMES, TOTAL_DURATION } from '../engine/TimelineDirector';

export interface SilentCinemaControlsProps {
  isPlaying: boolean;
  currentTime: number;
  activeChapter: number;
  autoCamera: boolean;
  collapsed: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onSelectChapter: (chapterIdx: number) => void;
  onPrevChapter: () => void;
  onNextChapter: () => void;
  onRestart: () => void;
  onReattachCamera: () => void;
  onToggleCollapse: () => void;
}

/** Purely visual botanical chapter icons (zero text, zero letters, zero numbers). */
function ChapterGlyph({ index, active }: { index: number; active: boolean }) {
  const stroke = active ? '#0b1410' : 'currentColor';
  switch (index) {
    case 0:
      // Scene 1: Flower Structure
      return <Flower2 className="w-4 h-4" strokeWidth={2} />;
    case 1:
      // Scene 2: Anther / 4 Pollen Chambers & Spore
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke={stroke} strokeWidth="2">
          <circle cx="8.5" cy="8.5" r="3" />
          <circle cx="15.5" cy="8.5" r="3" />
          <circle cx="8.5" cy="15.5" r="3" />
          <circle cx="15.5" cy="15.5" r="3" />
        </svg>
      );
    case 2:
      // Scene 3: Ovule & 8-Nucleate Embryo Sac
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke={stroke} strokeWidth="1.9">
          <path d="M12 3C7.5 3 5 7 5 11.5C5 15.5 7 18.5 10 20.5M12 3C16.5 3 19 7 19 11.5C19 15.5 17 18.5 14 20.5" strokeLinecap="round" />
          <ellipse cx="12" cy="12" rx="3.5" ry="5.5" />
          <circle cx="12" cy="12" r="1.2" fill={stroke} />
        </svg>
      );
    case 3:
      // Scene 4: Pollination & Double Fertilization
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke={stroke} strokeWidth="1.9">
          <circle cx="12" cy="5" r="2.2" />
          <path d="M12 7.5V15.5C12 17.5 10 19 8.5 19" strokeLinecap="round" />
          <path d="M12 13.5C14 13.5 15.5 15 15.5 17" strokeLinecap="round" />
          <circle cx="8.5" cy="19" r="1.4" fill={stroke} />
          <circle cx="15.5" cy="17" r="1.4" fill={stroke} />
        </svg>
      );
    case 4:
      // Scene 5: Seed & Fruit Development
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke={stroke} strokeWidth="1.9">
          <path d="M12 4C8 4 5 7.5 5 12.5C5 17.2 8 20.5 12 20.5C16 20.5 19 17.2 19 12.5C19 7.5 16 4 12 4Z" />
          <ellipse cx="12" cy="13" rx="2.4" ry="3.8" />
        </svg>
      );
    default:
      // Final Shot: Opening Ripe Fruit & Flowering Meadow
      return <Sparkles className="w-4 h-4" strokeWidth={2} />;
  }
}

export function SilentCinemaControls({
  isPlaying,
  currentTime,
  activeChapter,
  autoCamera,
  collapsed,
  onTogglePlay,
  onSeek,
  onSelectChapter,
  onPrevChapter,
  onNextChapter,
  onRestart,
  onReattachCamera,
  onToggleCollapse,
}: SilentCinemaControlsProps) {
  const progressPct = Math.min(100, Math.max(0, (currentTime / TOTAL_DURATION) * 100));

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex flex-col items-center px-4">
      <div
        className={`pointer-events-auto flex flex-col items-center transition-transform duration-300 ease-out ${
          collapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Expand Cinema Toggle Tab */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Toggle controls"
          className="mb-1.5 flex h-8 w-12 items-center justify-center rounded-t-xl border border-b-0 border-white/15 bg-[#0b1511]/90 text-emerald-100/80 transition-colors hover:bg-[#13241d] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          {collapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {/* Compact Iconographic Bottom Dock (Zero Text / Zero Numbers) */}
        <div className="flex w-[min(780px,92vw)] flex-col gap-2.5 rounded-2xl border border-white/15 bg-[#0b1511]/90 px-4 py-3 shadow-2xl">
          {/* Timeline Scrubber with Chapter Stop Marks */}
          <div className="relative flex h-6 items-center">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-amber-400"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Subtle Chapter Tick Indicators */}
            {CHAPTER_START_TIMES.map((startT, idx) => {
              if (idx === 0) return null;
              const leftPct = (startT / TOTAL_DURATION) * 100;
              return (
                <span
                  key={startT}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 h-2.5 w-0.5 -translate-y-1/2 rounded-full bg-white/35"
                  style={{ left: `${leftPct}%` }}
                />
              );
            })}

            <input
              type="range"
              min={0}
              max={TOTAL_DURATION}
              step={0.05}
              value={currentTime}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              aria-label="Timeline"
              className="cinema-scrubber absolute inset-0 h-full w-full opacity-100"
            />
          </div>

          {/* Pure Icon Controls Row */}
          <div className="flex items-center justify-between gap-2">
            {/* Transport Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onPrevChapter}
                aria-label="Previous scene"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-emerald-100/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <SkipBack className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-300 text-[#0b1410] transition-transform hover:scale-105 hover:bg-amber-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 translate-x-0.5 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={onNextChapter}
                aria-label="Next scene"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-emerald-100/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            {/* 6 Botanical Chapter Icon Selectors */}
            <div className="flex items-center gap-1 rounded-xl bg-white/5 p-1">
              {CHAPTER_START_TIMES.map((_, idx) => {
                const isActive = activeChapter === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onSelectChapter(idx)}
                    aria-label={`Scene ${idx + 1}`}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:w-10 ${
                      isActive
                        ? 'bg-emerald-300 text-[#0b1410] shadow-sm'
                        : 'text-emerald-100/70 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <ChapterGlyph index={idx} active={isActive} />
                  </button>
                );
              })}
            </div>

            {/* Camera Re-Center & Restart Icon Actions */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onReattachCamera}
                aria-label="Auto camera"
                className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  autoCamera
                    ? 'bg-emerald-400/20 text-emerald-300'
                    : 'bg-amber-400/20 text-amber-300 hover:bg-amber-400/30'
                }`}
              >
                <Video className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onRestart}
                aria-label="Restart"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-emerald-100/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
