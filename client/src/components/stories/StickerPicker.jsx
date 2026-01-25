import { useState } from 'react'

const STICKER_CATEGORIES = {
  emojis: {
    name: 'Emojis',
    icon: '😊',
    stickers: ['😀', '😂', '🤣', '😊', '😍', '🥰', '😘', '😎', '🤩', '🥳', '😭', '😢', '😡', '🤬', '😱', '😨', '🤗', '🤔', '🤫', '🤭']
  },
  hearts: {
    name: 'Hearts',
    icon: '❤️',
    stickers: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '♥️']
  },
  animals: {
    name: 'Animals',
    icon: '🐶',
    stickers: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🦆']
  },
  food: {
    name: 'Food',
    icon: '🍕',
    stickers: ['🍕', '🍔', '🍟', '🌭', '🍿', '🧂', '🥓', '🥚', '🍳', '🧇', '🥞', '🧈', '🍞', '🥐', '🥨', '🥯', '🥖', '🧀', '🥗', '🍝']
  },
  activities: {
    name: 'Activities',
    icon: '⚽',
    stickers: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🪀', '🏓', '🏸', '🏒', '🏑', '🥍', '🏏', '🪃', '🥅', '⛳']
  },
  objects: {
    name: 'Objects',
    icon: '🎁',
    stickers: ['🎁', '🎈', '🎉', '🎊', '🎀', '🎂', '🍰', '🧁', '🍪', '🍩', '🍫', '🍬', '🍭', '🍮', '🍯', '🍼', '🥛', '☕', '🍵', '🧃']
  },
  symbols: {
    name: 'Symbols',
    icon: '⭐',
    stickers: ['⭐', '🌟', '✨', '💫', '🔥', '💥', '💢', '💦', '💨', '🌈', '☀️', '🌙', '⚡', '☁️', '🌤️', '⛅', '🌥️', '☔', '❄️', '⛄']
  },
  flags: {
    name: 'Flags',
    icon: '🏁',
    stickers: ['🏁', '🚩', '🎌', '🏴', '🏳️', '🏳️‍🌈', '🏳️‍⚧️', '🏴‍☠️', '🇺🇸', '🇬🇧', '🇨🇦', '🇦🇺', '🇫🇷', '🇩🇪', '🇮🇹', '🇪🇸', '🇯🇵', '🇰🇷', '🇨🇳', '🇮🇳']
  }
}

export default function StickerPicker({ onSelect, onClose }) {
  const [activeCategory, setActiveCategory] = useState('emojis')

  const handleStickerSelect = (sticker) => {
    onSelect(sticker)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/95 backdrop-blur-sm flex flex-col" style={{ zIndex: 10050 }}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <h2 className="text-white text-xl font-semibold">Add Sticker</h2>
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
        >
          <span className="material-symbols-outlined text-white">close</span>
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 p-4 overflow-x-auto border-b border-white/10">
        {Object.entries(STICKER_CATEGORIES).map(([key, category]) => (
          <button
            key={key}
            onClick={() => setActiveCategory(key)}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              activeCategory === key
                ? 'bg-[#0d59f2] text-white'
                : 'bg-white/10 text-white/70 hover:bg-white/20'
            }`}
          >
            <span className="mr-2">{category.icon}</span>
            {category.name}
          </button>
        ))}
      </div>

      {/* Sticker Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 gap-3">
          {STICKER_CATEGORIES[activeCategory].stickers.map((sticker, index) => (
            <button
              key={index}
              onClick={() => handleStickerSelect(sticker)}
              className="aspect-square flex items-center justify-center text-4xl sm:text-5xl hover:bg-white/10 rounded-lg transition-all hover:scale-110"
            >
              {sticker}
            </button>
          ))}
        </div>
      </div>

      {/* Footer Hint */}
      <div className="p-4 border-t border-white/10 text-center">
        <p className="text-white/60 text-sm">Tap any sticker to add it to your story</p>
      </div>
    </div>
  )
}
