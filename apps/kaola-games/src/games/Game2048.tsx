import React, { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';

type Grid = number[][];

function spawn(grid: Grid): Grid {
  const empty: [number, number][] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (grid[r][c] === 0) empty.push([r, c]);
  if (empty.length === 0) return grid;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = grid.map((row) => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function initGrid(): Grid {
  const g: Grid = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  return spawn(spawn(g));
}

function slideRow(row: number[]): { row: number[]; gained: number } {
  const nz = row.filter((x) => x !== 0);
  let gained = 0;
  for (let i = 0; i < nz.length - 1; i++) {
    if (nz[i] === nz[i + 1]) {
      nz[i] *= 2;
      gained += nz[i];
      nz.splice(i + 1, 1);
    }
  }
  while (nz.length < 4) nz.push(0);
  return { row: nz, gained };
}

function rotateCW(g: Grid): Grid {
  return g[0].map((_, c) => g.map((row) => row[c]).reverse());
}

const TILE_COLORS: Record<number, { bg: string; fg: string }> = {
  0: { bg: '#cbd5e1', fg: 'transparent' },
  2: { bg: '#f8fafc', fg: '#0f172a' },
  4: { bg: '#e0f2fe', fg: '#0f172a' },
  8: { bg: '#7dd3fc', fg: '#0f172a' },
  16: { bg: '#38bdf8', fg: '#ffffff' },
  32: { bg: '#3b82f6', fg: '#ffffff' },
  64: { bg: '#20498B', fg: '#ffffff' },
  128: { bg: '#f59e0b', fg: '#ffffff' },
  256: { bg: '#ea580c', fg: '#ffffff' },
  512: { bg: '#dc2626', fg: '#ffffff' },
  1024: { bg: '#9333ea', fg: '#ffffff' },
  2048: { bg: '#15803d', fg: '#ffffff' },
};

export default function Game2048() {
  const [grid, setGrid] = useState<Grid>(initGrid);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('kaola_2048_best') || '0'));

  const move = useCallback((dir: 'left' | 'right' | 'up' | 'down') => {
    setGrid((prev) => {
      let work = prev.map((r) => [...r]);
      const rotCount = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3;
      for (let i = 0; i < rotCount; i++) work = rotateCW(work);

      let gained = 0;
      const slid = work.map((r) => {
        const res = slideRow(r);
        gained += res.gained;
        return res.row;
      });

      let restored = slid;
      for (let i = 0; i < (4 - rotCount) % 4; i++) restored = rotateCW(restored);

      const changed = JSON.stringify(prev) !== JSON.stringify(restored);
      if (!changed) return prev;

      if (gained > 0) {
        setScore((s) => {
          const ns = s + gained;
          setBest((b) => {
            const nb = Math.max(b, ns);
            localStorage.setItem('kaola_2048_best', String(nb));
            return nb;
          });
          return ns;
        });
      }
      return spawn(restored);
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) { e.preventDefault(); move('left'); }
      else if (['ArrowRight', 'd', 'D'].includes(e.key)) { e.preventDefault(); move('right'); }
      else if (['ArrowUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); move('up'); }
      else if (['ArrowDown', 's', 'S'].includes(e.key)) { e.preventDefault(); move('down'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  const reset = () => {
    setGrid(initGrid());
    setScore(0);
  };

  return (
    <div className="game-panel" style={{ minWidth: 420 }}>
      <div className="controls-bar">
        <div style={{ display: 'flex', gap: 10 }}>
          <span className="status-pill">Điểm: {score}</span>
          <span className="status-pill" style={{ background: '#dcfce7', color: '#15803d' }}>Kỷ lục: {best}</span>
        </div>
        <button className="btn" onClick={reset}><RotateCcw size={14} /> Chơi lại</button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 86px)',
          gap: 10,
          background: '#94a3b8',
          padding: 12,
          borderRadius: 12,
        }}
      >
        {grid.flat().map((val, idx) => {
          const style = TILE_COLORS[val] || { bg: '#0f172a', fg: '#ffffff' };
          return (
            <div
              key={idx}
              style={{
                width: 86,
                height: 86,
                borderRadius: 9,
                background: style.bg,
                color: style.fg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: val >= 1024 ? 24 : 30,
                fontWeight: 900,
              }}
            >
              {val || ''}
            </div>
          );
        })}
      </div>
      <div style={{ fontSize: 12, color: '#64748b' }}>Dùng phím mũi tên <strong>↑ ↓ ← →</strong> hoặc <strong>W A S D</strong> để gộp ô đạt mốc 2048.</div>
    </div>
  );
}
