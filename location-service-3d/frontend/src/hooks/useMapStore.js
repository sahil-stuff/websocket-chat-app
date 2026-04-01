import { create } from 'zustand';

export const useMapStore = create((set) => ({
  markers: [],
  selectedMarker: null,
  viewport: {
    center: [0, 0],
    zoom: 10
  },
  
  addMarker: (marker) => set((state) => ({
    markers: [...state.markers, marker]
  })),
  
  removeMarker: (id) => set((state) => ({
    markers: state.markers.filter(m => m.id !== id)
  })),
  
  setSelectedMarker: (marker) => set({ selectedMarker: marker }),
  
  updateViewport: (viewport) => set({ viewport }),
  
  clearMarkers: () => set({ markers: [] })
}));
