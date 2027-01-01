import React, { useCallback, useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

const ROWS = 18;
const COLS = 10;

const SHAPES = [
  { color: '#38bdf8', cells: [[1, 1, 1, 1]] },
  { color: '#facc15', cells: [[1, 1], [1, 1]] },
  { color: '#a855f7', cells: [[0, 1, 0], [1, 1, 1]] },
  { color: '#22c55e', cells: [[0, 1, 1], [1, 1, 0]] },
  { color: '#ef4444', cells: [[1, 1, 0], [0, 1, 1]] },
  { color: '#20498B', cells: [[1, 0, 0], [1, 1, 1]] },
  { color: '#f97316', cells: [[0, 0, 1], [1, 1, 1]] },
];

type Piece = { r: number; c: number; color: string; cells: number[][] };

function randomPiece(): Piece {
  const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  return { r: 0, c: Math.floor((COLS - s.cells[0].length) / 2), color: s.color, cells: s.cells };
}

function emptyBoard(): string[][] {
  return Array.from({ length: ROWS }, () => Array<string>(COLS).fill(''));
}

function collides(board: string[][], p: Piece, dr = 0, dc = 0, cells = p.cells): boolean {
  for (let r = 0; r < cells.length; r++) {
    for (let c = 0; c < cells[r].length; c++) {
      if (!cells[r][c]) continue;
      const nr = p.r + r + dr;
      const nc = p.c + c + dc;
      if (nc < 0 || nc >= COLS || nr >= ROWS) return true;
      if (nr >= 0 && board[nr][nc]) return true;
    }
  }
  return false;
}

function rotateMatrix(m: number[][]): number[][] {
  return m[0].map((_, c) => m.map((row) => row[c]).reverse());
}

export default function BlocksGame() {
  const [board, setBoard] = useState<string[][]>(emptyBoard);
  const [piece, setPiece] = useState<Piece>(randomPiece);
  const [score, setScore] = useState(0);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const reset = () => {
    setBoard(emptyBoard());
    setPiece(randomPiece());
    setScore(0);
    setPaused(false);
    setGameOver(false);
  };

  const lockAndSpawn = useCallback((curBoard: string[][], curPiece: Piece) => {
    const next = curBoard.map((r) => [...r]);
    for (let r = 0; r < curPiece.cells.length; r++) {
      for (let c = 0; c < curPiece.cells[r].length; c++) {
        if (curPiece.cells[r][c]) {
          const nr = curPiece.r + r;
          const nc = curPiece.c + c;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) next[nr][nc] = curPiece.color;
        }
      }
    }
    const kept = next.filter((row) => row.some((cell) => !cell));
    const cleared = ROWS - kept.length;
    while (kept.length < ROWS) kept.unshift(Array<string>(COLS).fill(''));
    if (cleared > 0) setScore((s) => s + [0, 100, 300, 500, 800][cleared]);

    const np = randomPiece();
    setBoard(kept);
    if (collides(kept, np)) setGameOver(true);
    else setPiece(np);
  }, []);

  const stepDown = useCallback(() => {
    if (paused || gameOver) return;
    if (!collides(board, piece, 1, 0)) {
      setPiece((p) => ({ ...p, r: p.r + 1 }));
    } else {
      lockAndSpawn(board, piece);
    }
  }, [board, piece, paused, gameOver, lockAndSpawn]);

  useEffect(() => {
    if (paused || gameOver) return;
    const speed = Math.max(150, 520 - Math.floor(score / 400) * 40);
    const id = setInterval(stepDown, speed);
    return () => clearInterval(id);
  }, [stepDown, paused, gameOver, score]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (paused || gameOver) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') {
        e.preventDefault();
        if (!collides(board, piece, 0, -1)) setPiece((p) => ({ ...p, c: p.c - 1 }));
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        e.preventDefault();
        if (!collides(board, piece, 0, 1)) setPiece((p) => ({ ...p, c: p.c + 1 }));
      } else if (e.key === 'ArrowDown' || e.key === 's') {
        e.preventDefault();
        stepDown();
      } else if (e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        const rot = rotateMatrix(piece.cells);
        if (!collides(board, piece, 0, 0, rot)) setPiece((p) => ({ ...p, cells: rot }));
      } else if (e.key === ' ') {
        e.preventDefault();
        let drop = 0;
        while (!collides(board, piece, drop + 1, 0)) drop++;
        lockAndSpawn(board, { ...piece, r: piece.r + drop });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [board, piece, paused, gameOver, stepDown, lockAndSpawn]);

  // Render composite board
  const display = board.map((r) => [...r]);
  if (!gameOver) {
    for (let r = 0; r < piece.cells.length; r++) {
      for (let c = 0; c < piece.cells[r].length; c++) {
        if (piece.cells[r][c]) {
          const nr = piece.r + r, nc = piece.c + c;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) display[nr][nc] = piece.color;
        }
      }
    }
  }

  return (
    <div className="game-panel">
      <div className="controls-bar">
        <span className="status-pill">{gameOver ? `Hết lượt · Điểm: ${score}` : `Điểm: ${score}`}</span>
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
          gridTemplateColumns: `repeat(${COLS}, 26px)`,
          gap: 1,
          background: '#1e293b',
          padding: 4,
          borderRadius: 8,
          border: '2px solid #20498B',
        }}
      >
        {display.flat().map((color, idx) => (
          <div
            key={idx}
            style={{
              width: 26,
              height: 26,
              borderRadius: 3,
              background: color || '#0f172a',
              boxShadow: color ? 'inset 0 0 0 2px rgba(255,255,255,0.22)' : 'none',
            }}
          />
        ))}
      </div>
      <div style={{ fontSize: 12, color: '#64748b' }}>
        <strong>← →</strong> di chuyển · <strong>↑</strong> xoay khối · <strong>↓</strong> hạ nhanh · <strong>Space</strong> thả thẳng.
      </div>
    </div>
  );
}
