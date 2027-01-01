import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';

const SIZE = 15;
type Cell = '' | 'X' | 'O';

function checkWin(board: Cell[][], r: number, c: number, p: Cell): [number, number][] | null {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of dirs) {
    const line: [number, number][] = [[r, c]];
    for (let k = 1; k < 5; k++) {
      const nr = r + dr * k, nc = c + dc * k;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === p) line.push([nr, nc]);
      else break;
    }
    for (let k = 1; k < 5; k++) {
      const nr = r - dr * k, nc = c - dc * k;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === p) line.push([nr, nc]);
      else break;
    }
    if (line.length >= 5) return line;
  }
  return null;
}

function scoreCell(board: Cell[][], r: number, c: number, p: Cell): number {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  let total = 0;
  for (const [dr, dc] of dirs) {
    let count = 1, open = 0;
    for (let s = 1; s <= 4; s++) {
      const nr = r + dr * s, nc = c + dc * s;
      if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) break;
      if (board[nr][nc] === p) count++;
      else { if (board[nr][nc] === '') open++; break; }
    }
    for (let s = 1; s <= 4; s++) {
      const nr = r - dr * s, nc = c - dc * s;
      if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) break;
      if (board[nr][nc] === p) count++;
      else { if (board[nr][nc] === '') open++; break; }
    }
    if (count >= 5) total += 100000;
    else if (count === 4 && open === 2) total += 15000;
    else if (count === 4 && open === 1) total += 3000;
    else if (count === 3 && open === 2) total += 1200;
    else if (count === 3 && open === 1) total += 250;
    else if (count === 2 && open === 2) total += 80;
    else total += count * 5;
  }
  return total;
}

function pickAiMove(board: Cell[][]): [number, number] | null {
  let bestScore = -1;
  let bestMove: [number, number] | null = null;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] !== '') continue;
      const atk = scoreCell(board, r, c, 'O');
      const def = scoreCell(board, r, c, 'X');
      const centerBonus = 10 - (Math.abs(r - 7) + Math.abs(c - 7)) * 0.5;
      const sc = atk * 1.08 + def + centerBonus;
      if (sc > bestScore) {
        bestScore = sc;
        bestMove = [r, c];
      }
    }
  }
  return bestMove;
}

const emptyBoard = (): Cell[][] => Array.from({ length: SIZE }, () => Array<Cell>(SIZE).fill(''));

export default function CaroGame() {
  const [board, setBoard] = useState<Cell[][]>(emptyBoard);
  const [turn, setTurn] = useState<Cell>('X');
  const [vsAi, setVsAi] = useState(true);
  const [winner, setWinner] = useState<Cell>('');
  const [winLine, setWinLine] = useState<[number, number][]>([]);
  const [lastMove, setLastMove] = useState<[number, number] | null>(null);

  const reset = () => {
    setBoard(emptyBoard());
    setTurn('X');
    setWinner('');
    setWinLine([]);
    setLastMove(null);
  };

  const handleClick = (r: number, c: number) => {
    if (winner || board[r][c] !== '') return;
    const next = board.map((row) => [...row]);
    next[r][c] = turn;
    setLastMove([r, c]);

    const win = checkWin(next, r, c, turn);
    if (win) {
      setBoard(next);
      setWinner(turn);
      setWinLine(win);
      return;
    }

    if (vsAi && turn === 'X') {
      const ai = pickAiMove(next);
      if (ai) {
        next[ai[0]][ai[1]] = 'O';
        setLastMove(ai);
        const aiWin = checkWin(next, ai[0], ai[1], 'O');
        if (aiWin) {
          setBoard(next);
          setWinner('O');
          setWinLine(aiWin);
          return;
        }
      }
      setBoard(next);
      setTurn('X');
    } else {
      setBoard(next);
      setTurn(turn === 'X' ? 'O' : 'X');
    }
  };

  const isWinCell = (r: number, c: number) => winLine.some(([wr, wc]) => wr === r && wc === c);

  return (
    <div className="game-panel">
      <div className="controls-bar">
        <div className="status-pill">
          {winner
            ? winner === 'X'
              ? '🎉 Người chơi X thắng!'
              : vsAi
                ? '🤖 Máy (O) thắng!'
                : '🎉 Người chơi O thắng!'
            : `Lượt đi: ${turn === 'X' ? 'X (Đỏ)' : vsAi ? 'Máy (O)' : 'O (Xanh)'}`}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className={`btn ${vsAi ? 'btn-primary' : ''}`}
            onClick={() => { setVsAi(true); reset(); }}
          >
            Đấu với AI
          </button>
          <button
            className={`btn ${!vsAi ? 'btn-primary' : ''}`}
            onClick={() => { setVsAi(false); reset(); }}
          >
            2 Người chơi
          </button>
          <button className="btn" onClick={reset}><RotateCcw size={14} /> Chơi lại</button>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${SIZE}, 32px)`,
          border: '2px solid #20498B',
          background: '#fffdf7',
        }}
      >
        {board.map((row, r) =>
          row.map((cell, c) => {
            const isLast = lastMove?.[0] === r && lastMove?.[1] === c;
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleClick(r, c)}
                style={{
                  width: 32,
                  height: 32,
                  border: '1px solid #cbd5e1',
                  background: isWinCell(r, c) ? '#fef08a' : isLast ? '#e0f2fe' : 'transparent',
                  fontSize: 17,
                  fontWeight: 900,
                  color: cell === 'X' ? '#dc2626' : '#20498B',
                  cursor: 'pointer',
                  lineHeight: '30px',
                }}
              >
                {cell}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
