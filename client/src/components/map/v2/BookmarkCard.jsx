import { useState } from 'react';

export default function BookmarkCard({ bookmark, onDelete, onNavigate }) {
  const [showMenu, setShowMenu] = useState(false);

  const getCategoryIcon = (category) => {
    const icons = {
      home: 'home',
      work: 'work',
      favorite: 'favorite',
      restaurant: 'restaurant',
      shopping: 'shopping_bag',
      other: 'location_on'
    };
    return icons[category] || 'location_on';
  };

  const getCategoryColor = (category) => {
    const colors = {
      home: 'green',
      work: 'blue',
      favorite: 'red',
      restaurant: 'yellow',
      shopping: 'purple',
      other: 'pink'
    };
    return colors[category] || 'blue';
  };

  const color = getCategoryColor(bookmark.category);

  const handleDelete = () => {
    if (window.confirm(`Delete "${bookmark.name}"?`)) {
      onDelete(bookmark._id);
    }
  };

  return (
    <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 overflow-hidden hover:shadow-lg transition-all">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl bg-${color}-500/20 flex items-center justify-center`}>
              <span className={`material-symbols-outlined text-${color}-500 text-2xl`}>
                {getCategoryIcon(bookmark.category)}
              </span>
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">
                {bookmark.name}
              </h3>
              <span className={`text-xs px-2 py-1 bg-${color}-500/20 text-${color}-700 dark:text-${color}-400 rounded-full font-semibold capitalize`}>
                {bookmark.category}
              </span>
            </div>
          </div>

          {/* Menu */}
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
            >
              <span className="material-symbols-outlined">more_vert</span>
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 z-20">
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      // Edit functionality
                    }}
                    className="w-full px-4 py-3 text-left text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-lg">edit</span>
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      handleDelete();
                    }}
                    className="w-full px-4 py-3 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-lg">delete</span>
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Address */}
        {bookmark.address && (
          <div className="flex items-start gap-2 mb-4">
            <span className="material-symbols-outlined text-slate-400 text-lg">location_on</span>
            <p className="text-sm text-slate-700 dark:text-slate-300 flex-1">
              {bookmark.address}
            </p>
          </div>
        )}

        {/* Notes */}
        {bookmark.notes && (
          <div className="mb-4 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {bookmark.notes}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={() => onNavigate(bookmark)}
            className="flex-1 px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-lg">directions</span>
            Navigate
          </button>
          <button
            onClick={() => {
              // Share functionality
              if (navigator.share) {
                navigator.share({
                  title: bookmark.name,
                  text: bookmark.address,
                  url: `https://www.openstreetmap.org/?mlat=${bookmark.location.coordinates[1]}&mlon=${bookmark.location.coordinates[0]}#map=18/${bookmark.location.coordinates[1]}/${bookmark.location.coordinates[0]}`
                });
              } else {
                navigator.clipboard.writeText(bookmark.address);
                toast.success('Address copied!');
              }
            }}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <span className="material-symbols-outlined text-lg">share</span>
          </button>
        </div>

        {/* Metadata */}
        {bookmark.createdAt && (
          <div className="mt-4 pt-4 border-t border-slate-200/50 dark:border-white/10">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Saved {new Date(bookmark.createdAt).toLocaleDateString()}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
