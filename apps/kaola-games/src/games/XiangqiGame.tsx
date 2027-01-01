import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';

type Side = 'R' | 'B';
type PieceType = 'K' | 'A' | 'E' | 'H' | 'R' | 'C' | 'P';
type Piece = { side: Side; type: PieceType } | null;

const LABELS: Record<Side, Record<PieceType, string>> = {
  R: { K: '帥', A: '仕', E: '相', H: '傌', R: '俥', C: '炮', P: '兵' },
  B: { K: '將', A: '士', E: '象', H: '馬', R: '車', C: '砲', P: '卒' },
};

const VALUES: Record<PieceType, number> = { K: 10000, R: 90, C: 45, H: 40, E: 20, A: 20, P: 15 };

function initXiangqi(): Piece[][] {
  const b: Piece[][] = Array.from({ length: 10 }, () => Array<Piece>(9).fill(null));
  const back: PieceType[] = ['R', 'H', 'E', 'A', 'K', 'A', 'E', 'H', 'R'];
  back.forEach((t, c) => {
    b[0][c] = { side: 'B', type: t };
    b[9][c] = { side: 'R', type: t };
  });
  b[2][1] = { side: 'B', type: 'C' }; b[2][7] = { side: 'B', type: 'C' };
  b[7][1] = { side: 'R', type: 'C' }; b[7][7] = { side: 'R', type: 'C' };
  [0, 2, 4, 6, 8].forEach((c) => {
    b[3][c] = { side: 'B', type: 'P' };
    b[6][c] = { side: 'R', type: 'P' };
  });
  return b;
}

function isLegalMove(b: Piece[][], r1: number, c1: number, r2: number, c2: number): boolean {
  const p = b[r1][c1];
  if (!p) return false;
  if (r1 === r2 && c1 === c2) return false;
  const target = b[r2][c2];
  if (target && target.side === p.side) return false;

  const dr = r2 - r1, dc = c2 - c1;
  const adr = Math.abs(dr), adc = Math.abs(dc);

  if (p.type === 'K') {
    if (adr + adc !== 1) return false;
    if (c2 < 3 || c2 > 5) return false;
    return p.side === 'R' ? r2 >= 7 && r2 <= 9 : r2 >= 0 && r2 <= 2;
  }
  if (p.type === 'A') {
    if (adr !== 1 || adc !== 1) return false;
    if (c2 < 3 || c2 > 5) return false;
    return p.side === 'R' ? r2 >= 7 && r2 <= 9 : r2 >= 0 && r2 <= 2;
  }
  if (p.type === 'E') {
    if (adr !== 2 || adc !== 2) return false;
    if (b[r1 + dr / 2][c1 + dc / 2]) return false; // cản mắt tượng
    return p.side === 'R' ? r2 >= 5 : r2 <= 4;
  }
  if (p.type === 'H') {
    if (!((adr === 2 && adc === 1) || (adr === 1 && adc === 2))) return false;
    const legR = adr === 2 ? r1 + dr / 2 : r1;
    const legC = adc === 2 ? c1 + dc / 2 : c1;
    return !b[legR][legC]; // cản chân mã
  }
  if (p.type === 'R' || p.type === 'C') {
    if (r1 !== r2 && c1 !== c2) return false;
    let between = 0;
    const sr = Math.sign(dr), sc = Math.sign(dc);
    let r = r1 + sr, c = c1 + sc;
    while (r !== r2 || c !== c2) {
      if (b[r][c]) between++;
      r += sr; c += sc;
    }
    if (p.type === 'R') return between === 0;
    return target ? between === 1 : between === 0;
  }
  if (p.type === 'P') {
    const fwd = p.side === 'R' ? -1 : 1;
    const crossed = p.side === 'R' ? r1 <= 4 : r1 >= 5;
    if (dr === fwd && dc === 0) return true;
    if (crossed && dr === 0 && adc === 1) return true;
    return false;
  }
  return false;
}

function pickAiXiangqiMove(b: Piece[][]): [number, number, number, number] | null {
  let bestScore = -1e9;
  let bestMoves: [number, number, number, number][] = [];
  for (let r1 = 0; r1 < 10; r1++) {
    for (let c1 = 0; c1 < 9; c1++) {
      if (b[r1][c1]?.side !== 'B') continue;
      for (let r2 = 0; r2 < 10; r2++) {
        for (let c2 = 0; c2 < 9; c2++) {
          if (!isLegalMove(b, r1, c1, r2, c2)) continue;
          const cap = b[r2][c2] ? VALUES[b[r2][c2]!.type] : 0;
          const advance = (r2 - r1) * 1.5;
          const sc = cap * 10 + advance + Math.random() * 2;
          if (sc > bestScore) { bestScore = sc; bestMoves = [[r1, c1, r2, c2]]; }
        }
      }
    }
  }
  return bestMoves[0] || null;
}

export default function XiangqiGame() {
  const [board, setBoard] = useState<Piece[][]>(initXiangqi);
  const [turn, setTurn] = useState<Side>('R');
  const [vsAi, setVsAi] = useState(true);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [winner, setWinner] = useState<Side | null>(null);

  const reset = () => {
    setBoard(initXiangqi());
    setTurn('R');
    setSelected(null);
    setWinner(null);
  };

  const handleCell = (r: number, c: number) => {
    if (winner) return;
    const p = board[r][c];
    if (selected) {
      const [sr, sc] = selected;
      if (isLegalMove(board, sr, sc, r, c)) {
        const next = board.map((row) => [...row]);
        const captured = next[r][c];
        next[r][c] = next[sr][sc];
        next[sr][sc] = null;
        setSelected(null);

        if (captured?.type === 'K') {
          setBoard(next);
          setWinner(turn);
          return;
        }

        if (vsAi && turn === 'R') {
          const ai = pickAiXiangqiMove(next);
          if (ai) {
            const [ar1, ac1, ar2, ac2] = ai;
            const aiCap = next[ar2][ac2];
            next[ar2][ac2] = next[ar1][ac1];
            next[ar1][ac1] = null;
            if (aiCap?.type === 'K') {
              setBoard(next);
              setWinner('B');
              return;
            }
          }
          setBoard(next);
          setTurn('R');
        } else {
          setBoard(next);
          setTurn(turn === 'R' ? 'B' : 'R');
        }
        return;
      }
    }
    if (p && p.side === turn) setSelected([r, c]);
    else setSelected(null);
  };

  return (
    <div className="game-panel">
      <div className="controls-bar">
        <div className="status-pill">
          {winner
            ? winner === 'R'
              ? '🎉 Quân Đỏ (Bạn) thắng!'
              : vsAi
                ? '🤖 Quân Đen (Máy) thắng!'
                : '🎉 Quân Đen thắng!'
            : `Lượt đi: ${turn === 'R' ? 'Quân Đỏ' : vsAi ? 'Máy (Đen)' : 'Quân Đen'}`}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className={`btn ${vsAi ? 'btn-primary' : ''}`} onClick={() => { setVsAi(true); reset(); }}>Đấu với AI</button>
          <button className={`btn ${!vsAi ? 'btn-primary' : ''}`} onClick={() => { setVsAi(false); reset(); }}>2 Người chơi</button>
          <button className="btn" onClick={reset}><RotateCcw size={14} /> Chơi lại</button>
        </div>
      </div>

      <div
        style={{
          background: '#f3d9a4',
          border: '3px solid #78350f',
          borderRadius: 10,
          padding: 12,
          display: 'grid',
          gridTemplateColumns: 'repeat(9, 46px)',
          gap: 2,
        }}
      >
        {board.map((row, r) =>
          row.map((cell, c) => {
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const canGo = selected ? isLegalMove(board, selected[0], selected[1], r, c) : false;
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                style={{
                  width: 46,
                  height: 46,
                  border: '1px solid rgba(120, 53, 15, 0.35)',
                  borderBottom: r === 4 ? '3px solid #20498B' : '1px solid rgba(120, 53, 15, 0.35)',
                  background: isSel ? '#fde047' : canGo ? 'rgba(34, 197, 94, 0.25)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                {cell && (
                  <span
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: '50%',
                      background: '#fffbeb',
                      border: `2.5px solid ${cell.side === 'R' ? '#b91c1c' : '#1e293b'}`,
                      color: cell.side === 'R' ? '#b91c1c' : '#0f172a',
                      fontSize: 20,
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                    }}
                  >
                    {LABELS[cell.side][cell.type]}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>
      <div style={{ fontSize: 12, color: '#64748b' }}>Đường kẻ xanh ở giữa là <strong>Sở Hà – Hán Giới</strong>. Bấm quân để thấy các ô đi hợp lệ (tô xanh).</div>
    </div>
  );
}
