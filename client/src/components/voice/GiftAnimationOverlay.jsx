import React, { useEffect, useState } from 'react';
import { Gift, Sparkles, Heart, Crown, Gem } from 'lucide-react';

const GIFTS = [
  { id: 'rose', name: 'Rose', icon: '🌹', color: 'from-pink-500 to-rose-500' },
  { id: 'crown', name: 'Crown', icon: '👑', color: 'from-amber-400 to-yellow-500' },
  { id: 'diamond', name: 'Diamond', icon: '💎', color: 'from-cyan-400 to-blue-500' },
];

export default function GiftAnimationOverlay({ activeGift }) {
  if (!activeGift) return null;

  const giftObj = GIFTS.find(g => g.id === activeGift.giftId) || GIFTS[0];

  return (
    <div className="fixed inset-x-0 top-24 z-50 flex items-center justify-center pointer-events-none animate-in fade-in zoom-in duration-300">
      <div className={`flex items-center gap-4 px-6 py-3.5 rounded-2xl bg-gradient-to-r ${giftObj.color} shadow-2xl border border-white/20 text-white backdrop-blur-xl animate-bounce`}>
        <span className="text-4xl">{giftObj.icon}</span>
        <div>
          <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-white/90">
            <Sparkles className="w-3.5 h-3.5 text-yellow-200" />
            <span>Virtual Gift Received!</span>
          </div>
          <div className="text-sm font-bold mt-0.5">
            <span className="underline decoration-white/40">{activeGift.from || 'Someone'}</span> sent a {giftObj.name}!
          </div>
        </div>
      </div>
    </div>
  );
}
