
import React, { useState, useCallback } from 'react';
import Game from './components/Game';
import { GameState } from './types';
import { getGameFeedback, playFeedbackAudio } from './services/geminiService';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [feedback, setFeedback] = useState<string>('');
  const [loadingFeedback, setLoadingFeedback] = useState(false);

  const handleGameOver = useCallback(async (finalScore: number) => {
    setGameState(GameState.GAME_OVER);
    setScore(finalScore);
    if (finalScore > highScore) setHighScore(finalScore);

    setLoadingFeedback(true);
    const text = await getGameFeedback(finalScore);
    setFeedback(text);
    setLoadingFeedback(false);
    playFeedbackAudio(text);
  }, [highScore]);

  const handleScoreUpdate = useCallback((newScore: number) => {
    setScore(newScore);
  }, []);

  const startGame = () => {
    setFeedback('');
    setGameState(GameState.PLAYING);
  };

  return (
    <div className="min-h-screen bg-sky-950 flex flex-col items-center justify-center relative select-none font-fredoka">
      {/* Ocean Ambient Light */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-30">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-sky-400/20 to-transparent"></div>
        <div className="absolute -bottom-20 left-1/4 w-96 h-96 bg-blue-600 rounded-full blur-[150px]"></div>
      </div>

      {/* Game Area */}
      <div className="z-10 relative">
        <Game 
          gameState={gameState} 
          onGameOver={handleGameOver} 
          onScoreUpdate={handleScoreUpdate} 
        />

        {/* HUD */}
        <div className="absolute top-6 left-6 flex flex-col gap-0 text-white z-20 pointer-events-none drop-shadow-lg">
          <div className="text-xs uppercase tracking-widest opacity-80 font-bold">Derinlik (Skor)</div>
          <div className="text-5xl font-bold text-sky-200">{score}</div>
          <div className="mt-4 text-xs uppercase tracking-widest opacity-80 font-bold">Rekor</div>
          <div className="text-2xl text-yellow-400">{highScore}</div>
        </div>
      </div>

      {/* Start Overlay */}
      {gameState === GameState.START && (
        <div className="absolute inset-0 bg-sky-950/80 backdrop-blur-md flex flex-col items-center justify-center z-30 transition-all">
          <h1 className="text-7xl font-bold text-white mb-2 drop-shadow-[0_5px_15px_rgba(0,0,0,0.5)] text-center uppercase tracking-tighter">
            OCEAN <span className="text-sky-400">FLAP</span>
          </h1>
          <p className="text-sky-200 mb-10 text-xl font-medium">Sushi Olmadan Hayatta Kal! (ZOR MOD)</p>
          <button 
            onClick={startGame}
            className="px-14 py-5 bg-sky-500 hover:bg-sky-400 text-white font-black rounded-2xl transition-all transform hover:scale-110 active:scale-95 shadow-[0_10px_0_rgb(3,105,161)] text-2xl uppercase"
          >
            DALMAYA BAŞLA
          </button>
          <p className="text-sky-400/60 mt-12 font-medium">Yüzmek için Tıkla veya Boşluk</p>
        </div>
      )}

      {/* Game Over Overlay */}
      {gameState === GameState.GAME_OVER && (
        <div className="absolute inset-0 bg-sky-950/90 backdrop-blur-xl flex flex-col items-center justify-center z-30 p-6 animate-in fade-in zoom-in duration-300">
          <h2 className="text-6xl font-black text-white mb-2 drop-shadow-xl italic">OLTAYA GELDİN!</h2>
          <div className="text-3xl text-sky-300 mb-10 font-bold">Skorun: {score}</div>
          
          <div className="bg-sky-900/60 border-2 border-sky-700/50 p-10 rounded-3xl max-w-lg w-full mb-10 relative shadow-2xl">
            <div className="absolute -top-4 left-8 px-4 py-1 bg-sky-400 text-sky-950 text-sm font-black rounded-full shadow-lg">OKYANUSUN SESİ</div>
            {loadingFeedback ? (
              <div className="flex justify-center items-center py-4">
                <div className="flex gap-2">
                  <div className="w-3 h-3 bg-sky-400 rounded-full animate-bounce"></div>
                  <div className="w-3 h-3 bg-sky-400 rounded-full animate-bounce [animation-delay:-.15s]"></div>
                  <div className="w-3 h-3 bg-sky-400 rounded-full animate-bounce [animation-delay:-.3s]"></div>
                </div>
              </div>
            ) : (
              <p className="text-2xl text-white font-medium italic text-center leading-relaxed">"{feedback}"</p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-6">
            <button 
              onClick={startGame}
              className="px-12 py-4 bg-white text-sky-950 font-black rounded-2xl transition-all transform hover:scale-105 active:scale-95 text-xl shadow-[0_6px_0_rgb(200,200,200)]"
            >
              TEKRAR DENE
            </button>
            <button 
              onClick={() => setGameState(GameState.START)}
              className="px-12 py-4 bg-sky-800 text-white font-black rounded-2xl transition-all hover:bg-sky-700 text-xl"
            >
              ANA MENÜ
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
