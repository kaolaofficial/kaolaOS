import React, { useCallback, useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

const GRID = 18;
type Pt = [number, number];

function spawnFood(snake: Pt[]): Pt {
  while (true) {
    const p: Pt = [Math.floor(Math.random() * GRID), Math.floor(Math.random() * GRID)];
    if (!snake.some(([r, c]) => r === p[0] && c === p[1])) return p;
  }
}

export default function SnakeGame() {
  const [snake, setSnake] = useState<Pt[]>([[9, 9], [9, 8], [9, 7]]);
  const [dir, setDir] = useState<Pt>([0, 1]);
  const [food, setFood] = useState<Pt>([5, 12]);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('kaola_snake_best') || '0'));
  const [paused, setPaused] = useState(false);
  const [dead, setDead] = useState(false);

  const reset = () => {
    const init: Pt[] = [[9, 9], [9, 8], [9, 7]];
    setSnake(init);
    setDir([0, 1]);
    setFood(spawnFood(init));
    setScore(0);
    setPaused(false);
    setDead(false);
  };

  const step = useCallback(() => {
    if (paused || dead) return;
    setSnake((prev) => {
      const head: Pt = [prev[0][0] + dir[0], prev[0][1] + dir[1]];
      if (
        head[0] < 0 || head[0] >= GRID || head[1] < 0 || head[1] >= GRID ||
        prev.some(([r, c]) => r === head[0] && c === head[1])
      ) {
        setDead(true);
        return prev;
      }
      const ate = head[0] === food[0] && head[1] === food[1];
      const next = ate ? [head, ...prev] : [head, ...prev.slice(0, -1)];
      if (ate) {
        setFood(spawnFood(next));
        setScore((s) => {
          const ns = s + 10;
          setBest((b) => {
            const nb = Math.max(b, ns);
            localStorage.setItem('kaola_snake_best', String(nb));
            return nb;
          });
          return ns;
        });
      }
      return next;
    });
  }, [dir, food, paused, dead]);

  useEffect(() => {
    if (paused || dead) return;
    const speed = Math.max(70, 155 - Math.floor(score / 40) * 10);
    const id = setInterval(step, speed);
    return () => clearInterval(id);
  }, [step, paused, dead, score]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'ArrowUp' || e.key === 'w') && dir[0] !== 1) { e.preventDefault(); setDir([-1, 0]); }
      else if ((e.key === 'ArrowDown' || e.key === 's') && dir[0] !== -1) { e.preventDefault(); setDir([1, 0]); }
      else if ((e.key === 'ArrowLeft' || e.key === 'a') && dir[1] !== 1) { e.preventDefault(); setDir([0, -1]); }
      else if ((e.key === 'ArrowRight' || e.key === 'd') && dir[1] !== -1) { e.preventDefault(); setDir([0, 1]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dir]);

  const snakeSet = new Set(snake.map(([r, c]) => `${r}-${c}`));
  const headKey = `${snake[0][0]}-${snake[0][1]}`;
  const foodKey = `${food[0]}-${food[1]}`;

  return (
    <div className="game-panel">
      <div className="controls-bar">
        <div style={{ display: 'flex', gap: 8 }}>
          <span className="status-pill">{dead ? `Thua rồi · Điểm: ${score}` : `Điểm: ${score}`}</span>
          <span className="status-pill" style={{ background: '#dcfce7', color: '#15803d' }}>Kỷ lục: {best}</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={() => setPaused((p) => !p)}>
            {paused ? <><Play size={14} /> Tiếp tục</> : <><Pause size={14} /> Tạm dừng</>}
          </button>
          <button className="btn" onClick={reset}><RotateCcw size={14} /> Chơi lại</button>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${GRID}, 24px)`,
          gap: 1,
          background: '#1e293b',
          padding: 4,
          borderRadius: 10,
          border: '2px solid #20498B',
        }}
      >
        {Array.from({ length: GRID * GRID }).map((_, idx) => {
          const r = Math.floor(idx / GRID), c = idx % GRID;
          const k = `${r}-${c}`;
          const isHead = k === headKey;
          const isBody = snakeSet.has(k);
          const isFood = k === foodKey;
          return (
            <div
              key={k}
              style={{
                width: 24,
                height: 24,
                borderRadius: isFood ? '50%' : isBody ? 5 : 2,
                background: isHead ? '#38bdf8' : isBody ? '#22c55e' : isFood ? '#ef4444' : '#0f172a',
              }}
            />
          );
        })}
      </div>
      <div style={{ fontSize: 12, color: '#64748b' }}>Dùng phím mũi tên <strong>↑ ↓ ← →</strong> hoặc <strong>W A S D</strong> điều khiển rắn ăn mồi đỏ.</div>
    </div>
  );
}
