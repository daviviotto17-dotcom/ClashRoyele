import React from 'react';
import { CardDef } from '../game/types';

interface CardProps {
  card: CardDef;
  canAfford: boolean;
  isSelected: boolean;
  onClick: () => void;
}

export const Card: React.FC<CardProps> = ({ card, canAfford, isSelected, onClick }) => {
  return (
    <div
      onClick={canAfford ? onClick : undefined}
      className={`relative w-20 h-28 rounded-lg border-2 shadow-md flex flex-col items-center justify-between p-1 cursor-pointer transition-transform duration-100 select-none
        ${isSelected ? 'border-blue-500 scale-110 z-10' : 'border-gray-300 hover:scale-105'}
        ${!canAfford ? 'opacity-50 grayscale cursor-not-allowed' : ''}
      `}
      style={{ backgroundColor: card.color }}
    >
      <div className="absolute top-1 left-1 bg-purple-600 text-white rounded-full w-6 h-6 flex items-center justify-center font-bold text-sm shadow">
        {card.cost}
      </div>
      
      <div className="mt-6 font-bold text-white text-shadow-sm text-center text-sm leading-tight">
        {card.name}
      </div>
      
      <div className="text-[10px] text-white/90 text-center px-1 pb-1">
        {card.description}
      </div>
    </div>
  );
};
