/**
 * TileManager - Manages map tile loading/unloading
 * Implements viewport-based tile streaming
 */
class TileManager {
  constructor(engine) {
    this.engine = engine;
    this.loadedTiles = new Set();
    this.tileSize = 10;
    this.bufferZone = 2; // Load tiles 2 units beyond viewport
  }

  /**
   * Update tiles based on camera position
   */
  updateTiles(cameraPosition) {
    const visibleTiles = this.calculateVisibleTiles(cameraPosition);
    
    // Load new tiles
    visibleTiles.forEach(tileKey => {
      if (!this.loadedTiles.has(tileKey)) {
        const [x, z] = tileKey.split(',').map(Number);
        this.loadTile(x, z);
      }
    });

    // Unload distant tiles
    this.loadedTiles.forEach(tileKey => {
      if (!visibleTiles.has(tileKey)) {
        const [x, z] = tileKey.split(',').map(Number);
        this.unloadTile(x, z);
      }
    });
  }

  /**
   * Calculate which tiles should be visible
   */
  calculateVisibleTiles(cameraPosition) {
    const visible = new Set();
    
    // Calculate tile range based on camera position and distance
    const range = Math.ceil(cameraPosition.y / this.tileSize) + this.bufferZone;
    const centerX = Math.floor(cameraPosition.x / this.tileSize);
    const centerZ = Math.floor(cameraPosition.z / this.tileSize);

    for (let x = centerX - range; x <= centerX + range; x++) {
      for (let z = centerZ - range; z <= centerZ + range; z++) {
        visible.add(`${x},${z}`);
      }
    }

    return visible;
  }

  /**
   * Load a tile
   */
  loadTile(x, z) {
    this.engine.loadTile(x, z);
    this.loadedTiles.add(`${x},${z}`);
  }

  /**
   * Unload a tile
   */
  unloadTile(x, z) {
    this.engine.unloadTile(x, z);
    this.loadedTiles.delete(`${x},${z}`);
  }

  /**
   * Clear all tiles
   */
  clear() {
    this.loadedTiles.forEach(tileKey => {
      const [x, z] = tileKey.split(',').map(Number);
      this.unloadTile(x, z);
    });
  }
}

export default TileManager;
