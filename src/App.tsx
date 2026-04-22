/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, VolumeX, Volume2, Trophy, RotateCcw, MonitorPlay } from 'lucide-react';

const GRID_SIZE = 20;

type Point = { x: number; y: number };

const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
];
const INITIAL_DIRECTION: Point = { x: 0, y: -1 };

const TRACKS = [
  {
    id: 1,
    title: "Neon City Lights",
    artist: "CyberAI",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    cover: "https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=400&q=80"
  },
  {
    id: 2,
    title: "Synthwave Groove",
    artist: "Neural Beatz",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    cover: "https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?w=400&q=80"
  },
  {
    id: 3,
    title: "Digital Dreams",
    artist: "DeepMind Audio",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    cover: "https://images.unsplash.com/photo-1517404215738-15263e9f9178?w=400&q=80"
  }
];

export default function App() {
  // Game State
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(true);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGamePlaying, setIsGamePlaying] = useState(false);

  // Music Player State
  const [currentTrackIdx, setCurrentTrackIdx] = useState(0);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const gameLoopRef = useRef<number | null>(null);

  // Refs for state inside game loop
  const snakeRef = useRef(snake);
  const directionRef = useRef(direction);
  const foodRef = useRef(food);
  const isGamePlayingRef = useRef(isGamePlaying);

  useEffect(() => {
    snakeRef.current = snake;
    directionRef.current = direction;
    foodRef.current = food;
    isGamePlayingRef.current = isGamePlaying;
  }, [snake, direction, food, isGamePlaying]);

  // Audio setup
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (isMusicPlaying && audioRef.current) {
      audioRef.current.play().catch(() => setIsMusicPlaying(false));
    } else if (audioRef.current) {
      audioRef.current.pause();
    }
  }, [isMusicPlaying, currentTrackIdx]);

  // Game functions
  const generateFood = useCallback((): Point => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Make sure food is not on snake
      // eslint-disable-next-line no-loop-func
      if (!snakeRef.current.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setFood(generateFood());
    setIsGamePlaying(true);
  };

  const gameLoop = useCallback(() => {
    if (!isGamePlayingRef.current) return;

    const currentSnake = snakeRef.current;
    const currentDir = directionRef.current;
    const head = currentSnake[0];

    const newHead = {
      x: head.x + currentDir.x,
      y: head.y + currentDir.y,
    };

    // Check collisions with walls
    if (
      newHead.x < 0 ||
      newHead.x >= GRID_SIZE ||
      newHead.y < 0 ||
      newHead.y >= GRID_SIZE
    ) {
      handleGameOver();
      return;
    }

    // Check collisions with self
    if (currentSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
      handleGameOver();
      return;
    }

    const newSnake = [newHead, ...currentSnake];

    // Check food collision
    if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
      setScore(s => s + 10);
      setFood(generateFood());
    } else {
      newSnake.pop();
    }

    setSnake(newSnake);
  }, [generateFood]);

  const handleGameOver = () => {
    setGameOver(true);
    setIsGamePlaying(false);
    setHighScore(prev => Math.max(prev, score));
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === " " && gameOver) {
        resetGame();
        return;
      }
      
      if (!isGamePlayingRef.current) return;

      switch (e.key) {
        case "ArrowUp":
        case "w":
        case "W":
          if (directionRef.current.y === 0) setDirection({ x: 0, y: -1 });
          break;
        case "ArrowDown":
        case "s":
        case "S":
          if (directionRef.current.y === 0) setDirection({ x: 0, y: 1 });
          break;
        case "ArrowLeft":
        case "a":
        case "A":
          if (directionRef.current.x === 0) setDirection({ x: -1, y: 0 });
          break;
        case "ArrowRight":
        case "d":
        case "D":
          if (directionRef.current.x === 0) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [gameOver]);

  // Game loop interval
  useEffect(() => {
    const speed = Math.max(50, 150 - Math.floor(score / 50) * 10); // Speed up as score increases
    const intervalId = setInterval(gameLoop, speed);
    return () => clearInterval(intervalId);
  }, [gameLoop, score]);

  // Audio handlers
  const togglePlayPause = () => setIsMusicPlaying(!isMusicPlaying);
  
  const handleNextTrack = () => {
    setCurrentTrackIdx((prev) => (prev + 1) % TRACKS.length);
    setIsMusicPlaying(true);
  };
  
  const handlePrevTrack = () => {
    setCurrentTrackIdx((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsMusicPlaying(true);
  };

  const handleAudioEnded = () => {
    handleNextTrack();
  };

  const currentTrack = TRACKS[currentTrackIdx];

  return (
    <div className="min-h-screen bg-[#050507] text-[#e0e0e0] font-sans flex flex-col p-4 md:p-6 overflow-hidden max-w-7xl mx-auto w-full">
      {/* Header Section with Bold Typography */}
      <header className="flex justify-between items-end mb-4 border-b border-white/10 pb-4">
        <div>
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter leading-none italic uppercase text-[#00f3ff] drop-shadow-[0_0_15px_rgba(0,243,255,0.5)]">
            Beat<br/><span className="text-[#ff00ff] drop-shadow-[0_0_15px_rgba(255,0,255,0.5)]">Snake</span>
          </h1>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-1 font-bold">Current Session</div>
          <div className="text-4xl md:text-5xl font-mono font-bold text-[#39ff14]">{score.toString().padStart(4, '0')}</div>
        </div>
      </header>

      {/* Main Content Layout */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        
        {/* Left Column: Playlist */}
        <section className="md:col-span-3 space-y-4 order-2 md:order-1">
          <div className="text-[11px] uppercase tracking-[0.2em] font-bold text-white/60 mb-2 border-l-2 border-[#00f3ff] pl-2">Playlist</div>
          <div className="space-y-2">
            {TRACKS.map((track, i) => {
              const isActive = i === currentTrackIdx;
              const numberPadding = (i + 1).toString().padStart(2, '0');
              
              if (isActive) {
                return (
                  <div key={track.id} className="p-3 bg-white/5 border border-white/10 rounded-sm flex items-center gap-3 border-l-4 border-l-[#ff00ff]">
                    <div className="w-8 h-8 bg-[#ff00ff]/20 flex items-center justify-center text-[10px] font-bold text-[#ff00ff] shrink-0">{numberPadding}</div>
                    <div className="overflow-hidden">
                      <div className="text-sm font-bold truncate uppercase">{track.title}</div>
                      <div className="text-[10px] text-white/40 uppercase truncate">{track.artist}</div>
                    </div>
                  </div>
                );
              }
              
              return (
                <div key={track.id} className="p-3 bg-white/2 border border-white/5 rounded-sm flex items-center gap-3 opacity-60 grayscale">
                  <div className="w-8 h-8 bg-white/10 flex items-center justify-center text-[10px] font-bold shrink-0">{numberPadding}</div>
                  <div className="overflow-hidden">
                    <div className="text-sm font-bold truncate uppercase">{track.title}</div>
                    <div className="text-[10px] text-white/40 uppercase truncate">{track.artist}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Center Column: Game Window */}
        <section className="md:col-span-6 flex flex-col items-center justify-center order-1 md:order-2 w-full">
          <div className="relative p-1 bg-[#00f3ff]/20 border-2 border-[#00f3ff] shadow-[0_0_30px_rgba(0,243,255,0.2)] w-full max-w-[400px] aspect-square">
            
            <div className="absolute inset-1 bg-black relative">
              {/* Food */}
              <div 
                className="absolute transition-all"
                style={{
                  left: `${(food.x / GRID_SIZE) * 100}%`,
                  top: `${(food.y / GRID_SIZE) * 100}%`,
                  width: `${100 / GRID_SIZE}%`,
                  height: `${100 / GRID_SIZE}%`,
                }}
              >
                <div className="w-full h-full p-[10%]">
                  <div className="w-full h-full bg-[#ff00ff] shadow-[0_0_10px_#ff00ff] animate-pulse" />
                </div>
              </div>

              {/* Snake */}
              {snake.map((segment, index) => {
                return (
                  <div
                    key={`${index}-${segment.x}-${segment.y}`}
                    className="absolute"
                    style={{
                      left: `${(segment.x / GRID_SIZE) * 100}%`,
                      top: `${(segment.y / GRID_SIZE) * 100}%`,
                      width: `${100 / GRID_SIZE}%`,
                      height: `${100 / GRID_SIZE}%`,
                      opacity: Math.max(0.5, 1 - (index / snake.length) * 0.5)
                    }}
                  >
                    <div className="w-full h-full p-[5%]">
                       <div className="w-full h-full bg-[#00f3ff] shadow-[0_0_5px_#00f3ff]" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Overlays */}
            {gameOver && (
              <div 
                className="absolute inset-0 flex items-center justify-center bg-black/80 text-center cursor-pointer z-20"
                onClick={resetGame}
              >
                <div>
                  <div className="text-2xl md:text-3xl font-black uppercase tracking-widest text-[#00f3ff] mb-4">Click to Initiate</div>
                  <div className="text-[10px] text-white/60 uppercase tracking-widest">Use WASD or Arrows to Move</div>
                </div>
              </div>
            )}
          </div>
          
          {/* Mobile Controls */}
          <div className="mt-6 grid grid-cols-3 gap-2 w-full max-w-[200px] md:hidden">
            <div />
            <button 
              onClick={(e) => { e.preventDefault(); directionRef.current.y === 0 && setDirection({ x: 0, y: -1 }); }}
              className="bg-white/5 active:bg-white/20 p-4 border border-white/10 flex items-center justify-center transition-colors shadow-[0_0_10px_rgba(0,243,255,0.1)] text-[#00f3ff]"
            >
              ▲
            </button>
            <div />
            <button 
              onClick={(e) => { e.preventDefault(); directionRef.current.x === 0 && setDirection({ x: -1, y: 0 }); }}
              className="bg-white/5 active:bg-white/20 p-4 border border-white/10 flex items-center justify-center transition-colors shadow-[0_0_10px_rgba(0,243,255,0.1)] text-[#00f3ff]"
            >
              ◀
            </button>
            <button 
              onClick={(e) => { e.preventDefault(); directionRef.current.y === 0 && setDirection({ x: 0, y: 1 }); }}
              className="bg-white/5 active:bg-white/20 p-4 border border-white/10 flex items-center justify-center transition-colors shadow-[0_0_10px_rgba(0,243,255,0.1)] text-[#00f3ff]"
            >
              ▼
            </button>
            <button 
              onClick={(e) => { e.preventDefault(); directionRef.current.x === 0 && setDirection({ x: 1, y: 0 }); }}
              className="bg-white/5 active:bg-white/20 p-4 border border-white/10 flex items-center justify-center transition-colors shadow-[0_0_10px_rgba(0,243,255,0.1)] text-[#00f3ff]"
            >
              ▶
            </button>
          </div>
        </section>

        {/* Right Column: Player Controls */}
        <section className="md:col-span-3 h-full flex flex-col justify-center gap-8 order-3">
          <div className="space-y-4 w-full">
            <div className="text-[11px] uppercase tracking-[0.2em] font-bold text-white/60 border-l-2 border-[#ff00ff] pl-2">Now Playing</div>
            
            <audio 
              ref={audioRef}
              src={currentTrack.url}
              onEnded={handleAudioEnded}
              preload="auto"
            />

            <div className="h-1 bg-white/10 relative overflow-hidden">
              <div 
                className="absolute left-0 top-0 bottom-0 bg-[#ff00ff] shadow-[0_0_10px_#ff00ff]" 
                style={{ width: isMusicPlaying ? '50%' : '0%' }}
              ></div>
            </div>
            
            <div className="flex justify-between items-center">
              <button onClick={handlePrevTrack} className="p-2 hover:text-[#00f3ff] transition-colors">
                <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg>
              </button>
              <button 
                onClick={togglePlayPause}
                className="w-16 h-16 rounded-full bg-[#ff00ff] text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-[0_0_20px_rgba(255,0,255,0.4)]"
              >
                {isMusicPlaying ? (
                  <svg width="32" height="32" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                ) : (
                  <svg width="32" height="32" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                )}
              </button>
              <button onClick={handleNextTrack} className="p-2 hover:text-[#00f3ff] transition-colors">
                 <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="m6 18 8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
              </button>
            </div>
          </div>
          
          <div className="p-4 border border-white/10 bg-white/5 space-y-2">
            <div className="text-[10px] uppercase font-bold text-white/40 mb-2">Volume Level</div>
            <div className="flex items-center gap-3">
              <VolumeX size={16} className="text-white/40 shrink-0" />
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.01" 
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="flex-1 h-1 bg-white/20 appearance-none cursor-pointer accent-[#ff00ff]"
              />
              <Volume2 size={16} className="text-white/40 shrink-0" />
            </div>
          </div>
          
          {/* Visualizer (Aesthetic only) */}
          <div className="p-4 border border-white/10 bg-white/5 space-y-2 hidden md:block">
            <div className="text-[10px] uppercase font-bold text-white/40">Visualizer</div>
            <div className="flex items-end gap-1 h-12">
              <div className="w-full bg-[#00f3ff]/40 h-1/2"></div>
              <div className="w-full bg-[#00f3ff]/60 h-3/4 animate-pulse"></div>
              <div className="w-full bg-[#00f3ff] h-1/4"></div>
              <div className="w-full bg-[#00f3ff]/80 h-full animate-[pulse_2s_infinite]"></div>
              <div className="w-full bg-[#00f3ff]/60 h-1/2"></div>
              <div className="w-full bg-[#00f3ff]/40 h-2/3 animate-pulse"></div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer Details */}
      <footer className="mt-8 flex justify-between items-center text-[10px] uppercase tracking-widest text-white/30 pt-4 border-t border-white/10">
         <div>OS v.4.0.2 // Terminal 09</div>
         <div className="flex gap-4">
           <span>High Score: {highScore.toString().padStart(4, '0')}</span>
           <span className="text-[#39ff14]">Status: Online</span>
         </div>
      </footer>
    </div>
  );
}

