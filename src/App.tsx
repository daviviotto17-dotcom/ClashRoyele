import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from './game/engine';
import { GameRenderer } from './game/renderer';
import { GAME_WIDTH, GAME_HEIGHT, CARDS, MAX_ELIXIR } from './game/constants';
import { GameState, CardDef } from './game/types';
import { Card } from './components/Card';
import { Droplets } from 'lucide-react';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const rendererRef = useRef<GameRenderer | null>(null);

  const [gameState, setGameState] = useState<GameState | null>(null);
  const [selectedCard, setSelectedCard] = useState<CardDef | null>(null);
  const [hand, setHand] = useState<CardDef[]>([]);
  const [drawPile, setDrawPile] = useState<CardDef[]>([]);

  // Initialize game
  useEffect(() => {
    if (!canvasRef.current) return;

    let lastUiUpdate = 0;
    const engine = new GameEngine((state) => {
      const now = performance.now();
      if (now - lastUiUpdate > 100) { // Update UI 10 times a second
        setGameState(state);
        lastUiUpdate = now;
      }
      if (rendererRef.current) {
        rendererRef.current.render(state);
      }
    });

    const renderer = new GameRenderer(canvasRef.current);

    engineRef.current = engine;
    rendererRef.current = renderer;

    engine.start();

    // Initial hand
    const shuffled = [...CARDS].sort(() => Math.random() - 0.5);
    setHand(shuffled.slice(0, 4));
    setDrawPile(shuffled.slice(4, 8));

    return () => {
      engine.stop();
    };
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!engineRef.current || !selectedCard || !gameState) return;
    if (gameState.status !== 'playing') return;

    const rect = canvasRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const success = engineRef.current.playCard(selectedCard, x, y);
    if (success) {
      const playedCard = selectedCard;
      setSelectedCard(null);
      // Draw new card from pile
      setHand(prev => {
        const newHand = [...prev];
        const index = newHand.findIndex(c => c.id === playedCard.id);
        if (index !== -1) {
          newHand[index] = drawPile[0];
        }
        return newHand;
      });
      setDrawPile(prev => [...prev.slice(1), playedCard]);
    }
  };

  const handleRestart = () => {
    if (engineRef.current) {
      engineRef.current.reset();
      const shuffled = [...CARDS].sort(() => Math.random() - 0.5);
      setHand(shuffled.slice(0, 4));
      setDrawPile(shuffled.slice(4, 8));
      setSelectedCard(null);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-zinc-900 font-sans p-4">
      <div className="relative bg-zinc-800 p-4 rounded-xl shadow-2xl flex flex-col items-center gap-4">
        
        {/* Game Canvas */}
        <div className="relative border-4 border-zinc-700 rounded-lg overflow-hidden shadow-inner cursor-crosshair">
          <canvas
            ref={canvasRef}
            width={GAME_WIDTH}
            height={GAME_HEIGHT}
            onClick={handleCanvasClick}
            className="block bg-lime-400"
          />
          
          {/* Placement overlay hint */}
          {selectedCard && gameState?.status === 'playing' && (
            <div className="absolute inset-0 pointer-events-none">
              {selectedCard.type === 'unit' ? (
                <div className="absolute bottom-0 left-0 right-0 h-[300px] bg-blue-500/20 border-t-2 border-blue-500 border-dashed" />
              ) : (
                <div className="absolute inset-0 bg-red-500/10" />
              )}
            </div>
          )}
        </div>

        {/* UI Panel */}
        <div className="w-full flex flex-col gap-3">
          
          {/* Elixir Bar */}
          <div className="flex items-center gap-2 w-full bg-zinc-900 p-2 rounded-lg border border-zinc-700">
            <Droplets className="text-fuchsia-500 w-6 h-6 shrink-0" />
            <div className="relative flex-1 h-6 bg-zinc-800 rounded-full overflow-hidden border border-zinc-700">
              <div 
                className="absolute top-0 left-0 h-full bg-gradient-to-r from-fuchsia-600 to-fuchsia-400 transition-all duration-100 ease-linear"
                style={{ width: `${((gameState?.playerElixir || 0) / MAX_ELIXIR) * 100}%` }}
              />
              <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow-md">
                {Math.floor(gameState?.playerElixir || 0)} / {MAX_ELIXIR}
              </div>
            </div>
          </div>

          {/* Cards Hand */}
          <div className="flex gap-2 w-full h-32 px-2 bg-zinc-900 rounded-lg border border-zinc-700 items-center">
            {/* Next Card Indicator */}
            <div className="flex flex-col items-center justify-center w-16 h-full border-r border-zinc-700 pr-2 mr-2 opacity-70">
              <span className="text-[10px] text-zinc-400 font-bold mb-1 uppercase tracking-wider">Next</span>
              {drawPile.length > 0 && (
                <div 
                  className="w-12 h-16 rounded border border-zinc-500 flex items-center justify-center shadow-sm"
                  style={{ backgroundColor: drawPile[0].color }}
                >
                  <span className="text-[10px] font-bold text-white text-shadow-sm text-center leading-tight px-1">{drawPile[0].name}</span>
                </div>
              )}
            </div>

            {/* Current Hand */}
            <div className="flex justify-between flex-1">
              {hand.map((card, i) => (
                <Card
                  key={`${card.id}-${i}`}
                  card={card}
                  canAfford={(gameState?.playerElixir || 0) >= card.cost}
                  isSelected={selectedCard?.id === card.id}
                  onClick={() => setSelectedCard(selectedCard?.id === card.id ? null : card)}
                />
              ))}
            </div>
          </div>

        </div>

        {/* Game Over Overlay */}
        {gameState && gameState.status !== 'playing' && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center rounded-xl z-50">
            <h2 className={`text-6xl font-black mb-8 tracking-wider ${
              gameState.status === 'win' ? 'text-green-400' : 
              gameState.status === 'loss' ? 'text-red-500' : 'text-yellow-400'
            }`}>
              {gameState.status === 'win' ? 'VICTORY' : 
               gameState.status === 'loss' ? 'DEFEAT' : 'DRAW'}
            </h2>
            <button 
              onClick={handleRestart}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xl transition-colors shadow-lg hover:shadow-blue-500/50"
            >
              Play Again
            </button>
          </div>
        )}

      </div>
      
      <div className="mt-8 text-zinc-500 text-sm max-w-md text-center">
        <p>Select a card and click on the arena to deploy.</p>
        <p>Units can only be deployed on your side (bottom half).</p>
        <p>Spells can be cast anywhere.</p>
      </div>
    </div>
  );
}
