import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';

const ICONS = ['🐨', '🚀', '🌏', '⚡', '🎯', '🏆', '🎵', '🍀'];

type Card = { id: number; icon: string; flipped: boolean; matched: boolean };

function createDeck(): Card[] {
  const arr = [...ICONS, ...ICONS]
    .sort(() => Math.random() - 0.5)
    .map((icon, idx) => ({ id: idx, icon, flipped: false, matched: false }));
  return arr;
}

export default function MemoryGame() {
  const [cards, setCards] = useState<Card[]>(createDeck);
  const [picked, setPicked] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const reset = () => {
    setCards(createDeck());
    setPicked([]);
    setMoves(0);
    setLocked(false);
  };

  const handleFlip = (idx: number) => {
    if (locked || cards[idx].flipped || cards[idx].matched) return;
    const next = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    const nextPicked = [...picked, idx];
    setCards(next);
    setPicked(nextPicked);

    if (nextPicked.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextPicked;
      if (next[a].icon === next[b].icon) {
        setCards(next.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c)));
        setPicked([]);
      } else {
        setLocked(true);
        setTimeout(() => {
          setCards((cur) => cur.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c)));
          setPicked([]);
          setLocked(false);
        }, 650);
      }
    }
  };

  const won = cards.every((c) => c.matched);

  return (
    <div className="game-panel" style={{ minWidth: 420 }}>
      <div className="controls-bar">
        <span className="status-pill" style={won ? { background: '#dcfce7', color: '#15803d' } : undefined}>
          {won ? `🎉 Hoàn thành sau ${moves} lượt!` : `Số lượt lật: ${moves}`}
        </span>
        <button className="btn" onClick={reset}><RotateCcw size={14} /> Chơi lại</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 84px)', gap: 10 }}>
        {cards.map((card, idx) => (
          <button
            key={card.id}
            onClick={() => handleFlip(idx)}
            style={{
              width: 84,
              height: 84,
              borderRadius: 12,
              border: card.matched ? '2px solid #16a34a' : '2px solid #20498B',
              background: card.flipped || card.matched ? '#ffffff' : '#20498B',
              color: card.flipped || card.matched ? '#0f172a' : '#ffffff',
              fontSize: card.flipped || card.matched ? 34 : 22,
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 3px 8px rgba(15, 23, 42, 0.1)',
            }}
          >
            {card.flipped || card.matched ? card.icon : '?'}
          </button>
        ))}
      </div>
      <div style={{ fontSize: 12, color: '#64748b' }}>Tìm đủ 8 cặp biểu tượng giống nhau với số lượt lật ít nhất!</div>
    </div>
  );
}
