import { FACE_FILTERS } from './FaceFilters'

export default function FilterSelector({ selectedFilter, onFilterChange, className = '' }) {
  return (
    <div className={`flex gap-2 overflow-x-auto scrollbar-hide ${className}`}>
      {FACE_FILTERS.map((filter) => (
        <button
          key={filter.id}
          onClick={() => onFilterChange(filter.id)}
          className={`flex-shrink-0 w-16 h-16 rounded-full flex flex-col items-center justify-center transition-all ${
            selectedFilter === filter.id
              ? 'bg-[#0d59f2] scale-110 shadow-lg'
              : 'bg-white/10 hover:bg-white/20'
          }`}
          title={filter.name}
        >
          <span className="text-2xl">{filter.icon}</span>
          <span className={`text-[10px] mt-1 ${
            selectedFilter === filter.id ? 'text-white font-semibold' : 'text-white/70'
          }`}>
            {filter.name}
          </span>
        </button>
      ))}
    </div>
  )
}
