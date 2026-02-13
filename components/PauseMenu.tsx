
import React from 'react';

interface PauseMenuProps {
  onResume: () => void;
  onQuit: () => void;
  onOptions: () => void;
}

const PauseMenu: React.FC<PauseMenuProps> = ({ onResume, onQuit, onOptions }) => {
  return (
    <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="flex flex-col items-center w-full max-w-md">
        <h2 className="minecraft-font text-white text-xl mb-12 drop-shadow-lg uppercase tracking-widest">Menu do Jogo</h2>
        
        <div className="flex flex-col gap-3 w-full px-8">
            <button onClick={onResume} className="w-full py-4 mc-btn text-white minecraft-font text-sm uppercase">Voltar ao Jogo</button>
            
            <div className="flex gap-2 w-full">
              <button className="flex-1 py-4 mc-btn text-white/50 minecraft-font text-[10px] uppercase cursor-not-allowed">Conquistas</button>
              <button className="flex-1 py-4 mc-btn text-white/50 minecraft-font text-[10px] uppercase cursor-not-allowed">Estatísticas</button>
            </div>

            <button onClick={onOptions} className="w-full py-4 mc-btn text-white minecraft-font text-sm uppercase">Opções...</button>
            
            <button onClick={onQuit} className="w-full py-4 mc-btn text-white minecraft-font text-sm uppercase mt-4 bg-[#a03030] hover:bg-[#c04040]">Sair do Mundo</button>
        </div>
      </div>
    </div>
  );
};

export default PauseMenu;
