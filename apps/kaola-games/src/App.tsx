import React, { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import CaroGame from './games/CaroGame';
import Game2048 from './games/Game2048';
import BlocksGame from './games/BlocksGame';
import XiangqiGame from './games/XiangqiGame';
import SnakeGame from './games/SnakeGame';
import MemoryGame from './games/MemoryGame';

type GameId = 'caro' | 'xiangqi' | '2048' | 'blocks' | 'snake' | 'memory';

const GAME_META: Record<GameId, { title: string; sub: string }> = {
  caro: { title: 'Cờ Caro AI', sub: 'Bàn 15×15 đấu với máy · 100% Offline & Miễn phí' },
  xiangqi: { title: 'Cờ Tướng', sub: 'Đấu trí truyền thống Việt Nam · 100% Offline & Miễn phí' },
  '2048': { title: '2048 Cổ Điển', sub: 'Ghép số trí tuệ siêu nhẹ · 100% Offline & Miễn phí' },
  blocks: { title: 'Xếp Gạch Cổ Điển', sub: 'Xếp khối giải trí nhẹ nhàng · 100% Offline & Miễn phí' },
  snake: { title: 'Rắn Săn Mồi', sub: 'Trò chơi kinh điển mượt mà · 100% Offline & Miễn phí' },
  memory: { title: 'Lật Hình Trí Nhớ', sub: 'Rèn luyện trí nhớ thư giãn · 100% Offline & Miễn phí' },
};

const VALID_GAMES = new Set<GameId>(['caro', 'xiangqi', '2048', 'blocks', 'snake', 'memory']);

function getInitialLockedGame(): GameId | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('game') as GameId | null;
  return raw && VALID_GAMES.has(raw) ? raw : null;
}

export default function App() {
  const lockedGame = getInitialLockedGame();
  const [active, setActive] = useState<GameId>(lockedGame ?? 'caro');
  const current = lockedGame ?? active;
  const meta = GAME_META[current];

  return (
    <div className="games-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-badge"><Gamepad2 size={18} /></div>
          <div>
            <div className="brand-title">{lockedGame ? meta.title : 'Kaola Mini Games'}</div>
            <div className="brand-sub">
              {lockedGame ? meta.sub : 'Bộ 6 game trí tuệ thuần Việt · 100% Offline & Miễn phí'}
            </div>
          </div>
        </div>

        {!lockedGame && (
          <div className="tabs">
            <button className={`tab-btn ${active === 'caro' ? 'active' : ''}`} onClick={() => setActive('caro')}>Cờ Caro</button>
            <button className={`tab-btn ${active === 'xiangqi' ? 'active' : ''}`} onClick={() => setActive('xiangqi')}>Cờ Tướng</button>
            <button className={`tab-btn ${active === '2048' ? 'active' : ''}`} onClick={() => setActive('2048')}>2048</button>
            <button className={`tab-btn ${active === 'blocks' ? 'active' : ''}`} onClick={() => setActive('blocks')}>Xếp gạch</button>
            <button className={`tab-btn ${active === 'snake' ? 'active' : ''}`} onClick={() => setActive('snake')}>Rắn săn mồi</button>
            <button className={`tab-btn ${active === 'memory' ? 'active' : ''}`} onClick={() => setActive('memory')}>Lật thẻ</button>
          </div>
        )}
      </header>

      <main className="stage">
        {current === 'caro' && <CaroGame />}
        {current === 'xiangqi' && <XiangqiGame />}
        {current === '2048' && <Game2048 />}
        {current === 'blocks' && <BlocksGame />}
        {current === 'snake' && <SnakeGame />}
        {current === 'memory' && <MemoryGame />}
      </main>
    </div>
  );
}
