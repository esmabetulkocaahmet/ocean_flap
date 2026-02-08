
import React, { useRef, useEffect, useCallback } from 'react';
import { GameState, Bird, Pipe, BackgroundFish } from '../types';

interface GameProps {
  gameState: GameState;
  onGameOver: (score: number) => void;
  onScoreUpdate: (score: number) => void;
}

const Game: React.FC<GameProps> = ({ gameState, onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scoreRef = useRef(0);
  
  // Dynamic Difficulty Constants
  const GRAVITY = 0.52;
  const JUMP_FORCE = -8.2;
  const BASE_PIPE_SPEED = 4.2;
  const FISH_RADIUS = 16;

  const fishRef = useRef<Bird>({ y: 300, velocity: 0, radius: FISH_RADIUS });
  const pipesRef = useRef<Pipe[]>([]);
  const bgFishRef = useRef<BackgroundFish[]>([]);
  const frameCountRef = useRef(0);
  const requestRef = useRef<number>(0);
  
  // Predator State
  const predatorXRef = useRef<number>(-400); // Starts far left
  const predatorActiveRef = useRef<boolean>(false);

  const resetGame = useCallback(() => {
    fishRef.current = { y: 300, velocity: 0, radius: FISH_RADIUS };
    pipesRef.current = [];
    frameCountRef.current = 0;
    scoreRef.current = 0;
    predatorXRef.current = -400;
    predatorActiveRef.current = false;
    onScoreUpdate(0);

    // Initialize background fish
    bgFishRef.current = Array.from({ length: 10 }, () => ({
      x: Math.random() * 800,
      y: Math.random() * 600,
      speed: 0.5 + Math.random() * 1.5,
      size: 5 + Math.random() * 10,
      opacity: 0.1 + Math.random() * 0.3
    }));
  }, [onScoreUpdate]);

  const jump = useCallback(() => {
    if (gameState === GameState.PLAYING) {
      fishRef.current.velocity = JUMP_FORCE;
      // During chase, jump pushes us slightly forward/predator slightly back
      if (predatorActiveRef.current) {
        predatorXRef.current = Math.max(-400, predatorXRef.current - 4);
      }
    }
  }, [gameState]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') jump();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [jump]);

  const update = () => {
    if (gameState !== GameState.PLAYING) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const score = scoreRef.current;
    const currentPipeSpeed = BASE_PIPE_SPEED + (score > 50 ? (score - 50) * 0.15 : 0);
    
    // 1. Background Fish Movement
    bgFishRef.current.forEach(f => {
      f.x -= f.speed;
      if (f.x < -50) f.x = canvas.width + 50;
    });

    // 2. Fish Physics
    fishRef.current.velocity += GRAVITY;
    fishRef.current.y += fishRef.current.velocity;

    if (fishRef.current.y + fishRef.current.radius > canvas.height || fishRef.current.y - fishRef.current.radius < 0) {
      onGameOver(scoreRef.current);
      return;
    }

    // 3. Predator Logic (Score >= 50)
    if (score >= 50) {
      predatorActiveRef.current = true;
      const predatorSpeedMultiplier = 1 + (score - 50) * 0.04;
      predatorXRef.current += 1.0 * predatorSpeedMultiplier;

      // Collision with Predator (if predator head touches fish)
      if (predatorXRef.current + 190 > 100 - FISH_RADIUS) {
        onGameOver(scoreRef.current);
        return;
      }

      // Continuous scoring during chase
      if (frameCountRef.current % 50 === 0) {
        scoreRef.current += 1;
        onScoreUpdate(scoreRef.current);
      }
    }

    // 4. Pipe Management (Stop spawning after score 50)
    frameCountRef.current++;
    const spawnRate = Math.max(50, 90 - Math.floor(score / 5));
    if (score < 50 && frameCountRef.current % spawnRate === 0) {
      const gap = Math.max(150, 180 - Math.floor(score / 1.5));
      const minHeight = 80;
      const maxHeight = canvas.height - gap - 80;
      const topHeight = Math.floor(Math.random() * (maxHeight - minHeight + 1)) + minHeight;
      pipesRef.current.push({
        x: canvas.width,
        topHeight,
        gap,
        width: 85,
        passed: false,
        offsetY: 0
      });
    }

    pipesRef.current.forEach((pipe) => {
      pipe.x -= currentPipeSpeed;

      // Vertical movement after score 30
      if (score >= 30) {
        // Limit amplitude so gap stays within canvas
        const amp = 60;
        pipe.offsetY = Math.sin(frameCountRef.current * 0.04 + pipe.x * 0.01) * amp;
      }

      const bx = 100;
      const by = fishRef.current.y;
      const br = fishRef.current.radius - 3; // Forgiving hitbox
      const currentTopY = pipe.topHeight + (pipe.offsetY || 0);
      const currentBottomY = currentTopY + pipe.gap;

      // Collision detection with moving pipes
      if (bx + br > pipe.x && bx - br < pipe.x + pipe.width) {
        if (by - br < currentTopY || by + br > currentBottomY) {
          onGameOver(scoreRef.current);
          return;
        }
      }

      if (!pipe.passed && pipe.x + pipe.width < bx) {
        pipe.passed = true;
        scoreRef.current += 1;
        onScoreUpdate(scoreRef.current);
      }
    });

    pipesRef.current = pipesRef.current.filter(p => p.x + p.width > -100);
  };

  const drawPredator = (ctx: CanvasRenderingContext2D) => {
    if (predatorXRef.current < -500) return;
    
    ctx.save();
    ctx.translate(predatorXRef.current, fishRef.current.y + Math.sin(frameCountRef.current * 0.1) * 15);
    
    // Shark-like Body
    const grad = ctx.createLinearGradient(0, 0, 220, 0);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#334155');
    grad.addColorStop(1, '#64748b');
    ctx.fillStyle = grad;
    
    // Main Body
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(110, -90, 220, 0); // Top
    ctx.quadraticCurveTo(110, 90, 0, 0);   // Bottom
    ctx.fill();

    // Eye
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(180, -15, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(185, -15, 3, 0, Math.PI * 2);
    ctx.fill();

    // Teeth (Jagged)
    ctx.fillStyle = '#f8fafc';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(180 + i * 6, 5);
      ctx.lineTo(183 + i * 6, 20);
      ctx.lineTo(186 + i * 6, 5);
      ctx.fill();
    }

    // Dorsal Fin
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(90, -40);
    ctx.lineTo(120, -80);
    ctx.lineTo(145, -35);
    ctx.fill();

    ctx.restore();
  };

  const drawFish = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    ctx.translate(100, fishRef.current.y);
    const rotation = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, fishRef.current.velocity * 0.08));
    ctx.rotate(rotation);
    
    // Fish Body
    const fishGradient = ctx.createRadialGradient(-5, -5, 2, 0, 0, 20);
    fishGradient.addColorStop(0, '#fbbf24'); 
    fishGradient.addColorStop(1, '#b45309'); 
    
    ctx.fillStyle = fishGradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tail Fin
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    const tailFlap = Math.sin(frameCountRef.current * 0.4) * 6;
    ctx.lineTo(-35, -12 + tailFlap);
    ctx.lineTo(-28, 0);
    ctx.lineTo(-35, 12 - tailFlap);
    ctx.closePath();
    ctx.fill();

    // Eye
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(12, -5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(14, -5, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  const drawCoral = (ctx: CanvasRenderingContext2D, pipe: Pipe) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const offsetY = pipe.offsetY || 0;
    const currentTopY = pipe.topHeight + offsetY;
    const currentBottomY = currentTopY + pipe.gap;

    const drawFormations = (x: number, startY: number, endY: number, isTop: boolean) => {
      ctx.save();
      const grad = ctx.createLinearGradient(x, startY, x + pipe.width, startY);
      grad.addColorStop(0, isTop ? '#991b1b' : '#065f46'); 
      grad.addColorStop(0.5, isTop ? '#ef4444' : '#34d399'); 
      grad.addColorStop(1, isTop ? '#991b1b' : '#065f46');
      ctx.fillStyle = grad;

      ctx.beginPath();
      if (isTop) {
        // From top of canvas to currentTopY
        ctx.moveTo(x, 0);
        ctx.lineTo(x + pipe.width, 0);
        ctx.lineTo(x + pipe.width, endY);
        // Jagged surface at the gap
        for (let i = pipe.width; i >= 0; i -= 10) {
          ctx.lineTo(x + i, endY - (Math.sin(i * 0.1 + frameCountRef.current * 0.05) * 8 + 5));
        }
      } else {
        // From currentBottomY to bottom of canvas
        ctx.moveTo(x, canvas.height);
        ctx.lineTo(x + pipe.width, canvas.height);
        ctx.lineTo(x + pipe.width, startY);
        for (let i = pipe.width; i >= 0; i -= 10) {
          ctx.lineTo(x + i, startY + (Math.sin(i * 0.1 + frameCountRef.current * 0.05) * 8 + 5));
        }
      }
      ctx.closePath();
      ctx.fill();

      // Seaweed/Growth details
      ctx.strokeStyle = isTop ? '#450a0a' : '#064e3b';
      ctx.lineWidth = 2;
      const baseLineY = isTop ? endY : startY;
      for (let s = 10; s < pipe.width; s += 25) {
        ctx.beginPath();
        ctx.moveTo(x + s, baseLineY);
        const wave = Math.sin(frameCountRef.current * 0.08 + s) * 12;
        ctx.bezierCurveTo(
          x + s + wave, baseLineY + (isTop ? 20 : -20),
          x + s - wave, baseLineY + (isTop ? 40 : -40),
          x + s + wave/2, baseLineY + (isTop ? 60 : -60)
        );
        ctx.stroke();
      }
      ctx.restore();
    };

    // Draw Top
    drawFormations(pipe.x, 0, currentTopY, true);
    // Draw Bottom
    drawFormations(pipe.x, currentBottomY, canvas.height, false);
  };

  const drawBackground = (ctx: CanvasRenderingContext2D) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Deep water gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bgGrad.addColorStop(0, '#0284c7'); 
    bgGrad.addColorStop(1, '#082f49'); 
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Distant ocean floor shapes
    ctx.fillStyle = 'rgba(12, 74, 110, 0.4)';
    for (let i = -100; i < canvas.width + 100; i += 250) {
      ctx.beginPath();
      ctx.moveTo(i, canvas.height);
      ctx.bezierCurveTo(i + 100, canvas.height - 180, i + 150, canvas.height - 100, i + 250, canvas.height);
      ctx.fill();
    }

    // Background swimming fish
    bgFishRef.current.forEach(f => {
      ctx.save();
      ctx.globalAlpha = f.opacity;
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.size, f.size/2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tail fin
      ctx.beginPath();
      ctx.moveTo(f.x - f.size, f.y);
      ctx.lineTo(f.x - f.size - 6, f.y - 6);
      ctx.lineTo(f.x - f.size - 6, f.y + 6);
      ctx.fill();
      ctx.restore();
    });

    // Bubbles rising
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    for (let i = 0; i < 25; i++) {
      const x = ((i * 120 + frameCountRef.current * 0.4) % (canvas.width + 100)) - 50;
      const y = (Math.sin(i * 0.5 + frameCountRef.current * 0.02) + 1) * 0.5 * canvas.height;
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const loop = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      update();
      drawBackground(ctx);
      pipesRef.current.forEach(pipe => drawCoral(ctx, pipe));
      drawPredator(ctx);
      drawFish(ctx);
    }
    requestRef.current = requestAnimationFrame(loop);
  }, [gameState]);

  useEffect(() => {
    if (gameState === GameState.START) {
      resetGame();
    }
    requestRef.current = requestAnimationFrame(loop);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState, loop, resetGame]);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden" onClick={jump}>
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        className="rounded-xl shadow-2xl border-8 border-sky-900 bg-sky-950 max-w-full h-auto cursor-pointer"
      />
    </div>
  );
};

export default Game;
