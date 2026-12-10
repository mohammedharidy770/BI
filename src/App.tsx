import { useCallback, useEffect, useRef, useState } from 'react';
import { BotanicalViewport } from './components/BotanicalViewport';
import { SilentCinemaControls } from './components/SilentCinemaControls';
import { CHAPTER_START_TIMES, TOTAL_DURATION } from './engine/TimelineDirector';

export default function App() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeChapter, setActiveChapter] = useState(0);
  const [autoCamera, setAutoCamera] = useState(true);
  const [collapsed, setCollapsed] = useState(false);

  const timelineTimeRef = useRef(0);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && timelineTimeRef.current >= TOTAL_DURATION - 0.1) {
        timelineTimeRef.current = 0;
        setCurrentTime(0);
        setActiveChapter(0);
        setAutoCamera(true);
      }
      return !prev;
    });
  }, []);

  const handleSeek = useCallback((time: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_DURATION, time));
    timelineTimeRef.current = clamped;
    setCurrentTime(clamped);
    let ch = 0;
    for (let i = CHAPTER_START_TIMES.length - 1; i >= 0; i--) {
      if (clamped >= CHAPTER_START_TIMES[i]) {
        ch = i;
        break;
      }
    }
    setActiveChapter(ch);
  }, []);

  const handleSelectChapter = useCallback((chapterIdx: number) => {
    const target = CHAPTER_START_TIMES[chapterIdx] ?? 0;
    timelineTimeRef.current = target;
    setCurrentTime(target);
    setActiveChapter(chapterIdx);
    setAutoCamera(true);
    setIsPlaying(true);
  }, []);

  const handlePrevChapter = useCallback(() => {
    const prevIdx = Math.max(0, activeChapter - 1);
    handleSelectChapter(prevIdx);
  }, [activeChapter, handleSelectChapter]);

  const handleNextChapter = useCallback(() => {
    const nextIdx = Math.min(CHAPTER_START_TIMES.length - 1, activeChapter + 1);
    handleSelectChapter(nextIdx);
  }, [activeChapter, handleSelectChapter]);

  const handleRestart = useCallback(() => {
    timelineTimeRef.current = 0;
    setCurrentTime(0);
    setActiveChapter(0);
    setAutoCamera(true);
    setIsPlaying(true);
  }, []);

  const handleReattachCamera = useCallback(() => {
    setAutoCamera(true);
  }, []);

  const handleUserOrbitStart = useCallback(() => {
    setAutoCamera(false);
  }, []);

  const handleTimeSync = useCallback((time: number, chapter: number) => {
    setCurrentTime(time);
    setActiveChapter(chapter);
  }, []);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    setCurrentTime(TOTAL_DURATION);
    setActiveChapter(CHAPTER_START_TIMES.length - 1);
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setCollapsed((prev) => !prev);
  }, []);

  // Keyboard shortcuts: Space (Play/Pause), H (Collapse/Expand HUD), ArrowLeft/Right (Chapter)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'h' || e.key === 'H') {
        handleToggleCollapse();
      } else if (e.key === 'ArrowRight') {
        handleNextChapter();
      } else if (e.key === 'ArrowLeft') {
        handlePrevChapter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNextChapter, handlePrevChapter, handleToggleCollapse, handleTogglePlay]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0b1410]">
      <BotanicalViewport
        isPlaying={isPlaying}
        timelineTimeRef={timelineTimeRef}
        autoCamera={autoCamera}
        onUserOrbitStart={handleUserOrbitStart}
        onTimeSync={handleTimeSync}
        onEnded={handleEnded}
      />

      <SilentCinemaControls
        isPlaying={isPlaying}
        currentTime={currentTime}
        activeChapter={activeChapter}
        autoCamera={autoCamera}
        collapsed={collapsed}
        onTogglePlay={handleTogglePlay}
        onSeek={handleSeek}
        onSelectChapter={handleSelectChapter}
        onPrevChapter={handlePrevChapter}
        onNextChapter={handleNextChapter}
        onRestart={handleRestart}
        onReattachCamera={handleReattachCamera}
        onToggleCollapse={handleToggleCollapse}
      />
    </main>
  );
}
