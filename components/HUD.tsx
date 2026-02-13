
import React from 'react';
import { InventoryItem, BlockType } from '../types';
import { BLOCK_COLORS, BLOCK_NAMES } from '../constants';

interface HUDProps {
  inventory: InventoryItem[];
  activeSlot: number;
  health: number;
  hunger: number;
  breakProgress: number;
  position?: { x: number, y: number, z: number };
  creative?: boolean;
}

const HUD: React.FC<HUDProps> = ({ inventory, activeSlot, health, hunger, breakProgress, position, creative }) => {
  const activeItem = inventory[activeSlot];
  const activeName = activeItem && activeItem.count > 0 ? BLOCK_NAMES[activeItem.id] : '';

  return (
    <div className="absolute inset-0 pointer-events-none select-none">
      {position && (
        <div className="absolute top-4 left-4 bg-black/40 p-2 text-[8px] minecraft-font text-white/70 border border-white/10">
          XYZ: {position.x.toFixed(0)} / {position.y.toFixed(0)} / {position.z.toFixed(0)}
        </div>
      )}

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4">
        <div className="absolute top-1/2 left-0 w-full h-[2px] bg-white/80"></div>
        <div className="absolute left-1/2 top-0 h-full w-[2px] bg-white/80"></div>
      </div>

      {breakProgress > 0 && (
        <div className="absolute top-[55%] left-1/2 -translate-x-1/2 w-12 h-1.5 bg-black/50 border border-white/20">
            <div className="h-full bg-white/90" style={{ width: `${breakProgress}%` }}></div>
        </div>
      )}

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        {activeName && (
            <div className="mb-4 px-3 py-1 bg-black/60 text-white minecraft-font text-[10px] uppercase">
                {activeName}
            </div>
        )}

        {/* Barras Ocultas se Criativo */}
        {!creative && (
            <div className="w-[364px] flex justify-between mb-2">
              <div className="flex gap-0.5">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className={`text-[#ff0000] text-sm drop-shadow-md ${health <= i * 10 ? 'opacity-20' : ''}`}>
                    <i className="fa-solid fa-heart"></i>
                  </div>
                ))}
              </div>
              <div className="flex gap-0.5">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className={`text-[#964b00] text-sm drop-shadow-md ${hunger <= i * 10 ? 'opacity-20' : ''}`}>
                    <i className="fa-solid fa-drumstick-bite"></i>
                  </div>
                ))}
              </div>
            </div>
        )}

        <div className="flex gap-1 p-1 bg-[#c6c6c6] border-4 border-[#373737] shadow-xl">
          {inventory.map((item, i) => (
            <div
              key={i}
              className={`w-12 h-12 flex items-center justify-center relative border-2 ${
                activeSlot === i ? 'border-white scale-110 z-10 bg-white/20' : 'border-[#373737] bg-black/20'
              }`}
              style={{ backgroundColor: item.id !== BlockType.AIR && item.id < 200 ? BLOCK_COLORS[item.id] : undefined }}
            >
              {item.id >= 200 && (
                <div className="w-8 h-8 flex items-center justify-center text-xs" style={{ color: BLOCK_COLORS[item.id] }}>
                    <i className="fa-solid fa-pickaxe"></i>
                </div>
              )}
              {item.count > 0 && (
                <span className="absolute bottom-0.5 right-1 text-[8px] text-white minecraft-font drop-shadow-[1px_1px_0px_rgba(0,0,0,1)]">
                  {creative ? '∞' : item.count}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HUD;
