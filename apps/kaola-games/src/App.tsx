import React, { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import CaroGame from './games/CaroGame';
import Game2048 from './games/Game2048';
import BlocksGame from './games/BlocksGame';
import XiangqiGame from './games/XiangqiGame';
import SnakeGame from './games/SnakeGame';
import MemoryGame from './games/MemoryGame';

type GameId = 'caro' | 'xiangqi' | '2048' | 'blocks' | 'snake' | 'memory';

export default function App() {
  const [active, setActive] = useState<GameId>('caro');

  return (
    <div className="games-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-badge"><Gamepad2 size={18} /></div>
          <div>
            <div className="brand-title">Kaola Mini Games</div>
            <div className="brand-sub">Bộ 6 game trí tuệ thuần Việt · 100% Offline &amp; Miễn phí</div>
          </div>
        </div>

        <div className="tabs">
          <button className={`tab-btn ${active === 'caro' ? 'active' : ''}`} onClick={() => setActive('caro')}>Cờ Caro</button>
          <button className={`tab-btn ${active === 'xiangqi' ? 'active' : ''}`} onClick={() => setActive('xiangqi')}>Cờ Tướng</button>
          <button className={`tab-btn ${active === '2048' ? 'active' : ''}`} onClick={() => setActive('2048')}>2048</button>
          <button className={`tab-btn ${active === 'blocks' ? 'active' : ''}`} onClick={() => setActive('blocks')}>Xếp gạch</button>
          <button className={`tab-btn ${active === 'snake' ? 'active' : ''}`} onClick={() => setActive('snake')}>Rắn săn mồi</button>
          <button className={`tab-btn ${active === 'memory' ? 'active' : ''}`} onClick={() => setActive('memory')}>Lật thẻ</button>
        </div>
      </header>

      <main className="stage">
        {active === 'caro' && <CaroGame />}
        {active === 'xiangqi' && <XiangqiGame />}
        {active === '2048' && <Game2048 />}
        {active === 'blocks' && <BlocksGame />}
        {active === 'snake' && <SnakeGame />}
        {active === 'memory' && <MemoryGame />}
      </main>
    </div>
  );
}
