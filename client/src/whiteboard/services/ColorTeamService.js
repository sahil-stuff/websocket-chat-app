/**
 * ColorTeamService
 * Manages user color assignments for collaborative whiteboard
 * Ensures each user has a unique color
 * Colors are optimized for visibility on dark background (#0f1623)
 */

const AVAILABLE_COLORS = [
  { name: 'Red', value: '#FF4444', emoji: '🔴' },        // Bright red
  { name: 'Cyan', value: '#00E5FF', emoji: '🔷' },      // Bright cyan
  { name: 'Lime', value: '#76FF03', emoji: '🟢' },      // Bright lime
  { name: 'Yellow', value: '#FFD600', emoji: '🟡' },    // Bright yellow
  { name: 'Magenta', value: '#FF00FF', emoji: '🟣' },   // Bright magenta
  { name: 'Orange', value: '#FF9100', emoji: '🟠' },    // Bright orange
  { name: 'Pink', value: '#FF4081', emoji: '🩷' },      // Bright pink
  { name: 'Green', value: '#00E676', emoji: '🟢' },     // Bright green
  { name: 'Blue', value: '#2979FF', emoji: '🔵' },      // Bright blue
  { name: 'Purple', value: '#D500F9', emoji: '🟣' },    // Bright purple
];

class ColorTeamService {
  constructor() {
    this.userColors = new Map(); // userId -> { color, colorName, emoji }
    this.takenColors = new Set(); // Set of taken color values
  }
  
  /**
   * Assign color to user
   */
  assignColor(userId, userName) {
    // If user already has a color, return it
    if (this.userColors.has(userId)) {
      return this.userColors.get(userId);
    }
    
    // Find first available color
    const availableColor = AVAILABLE_COLORS.find(
      color => !this.takenColors.has(color.value)
    );
    
    if (!availableColor) {
      // All colors taken, assign random color
      const randomColor = this.generateRandomColor();
      const colorData = {
        color: randomColor,
        colorName: 'Custom',
        emoji: '⚪',
        userName
      };
      this.userColors.set(userId, colorData);
      this.takenColors.add(randomColor);
      return colorData;
    }
    
    // Assign available color
    const colorData = {
      color: availableColor.value,
      colorName: availableColor.name,
      emoji: availableColor.emoji,
      userName
    };
    
    this.userColors.set(userId, colorData);
    this.takenColors.add(availableColor.value);
    
    console.log(`[ColorTeamService] Assigned ${colorData.colorName} to ${userName}`);
    
    return colorData;
  }
  
  /**
   * Change user color (if available)
   */
  changeColor(userId, newColor) {
    const currentColorData = this.userColors.get(userId);
    if (!currentColorData) return false;
    
    // Check if color is already taken by another user
    if (this.takenColors.has(newColor)) {
      // Check if it's taken by this user
      if (currentColorData.color === newColor) {
        return true; // Already has this color
      }
      return false; // Color taken by someone else
    }
    
    // Remove old color from taken set
    this.takenColors.delete(currentColorData.color);
    
    // Find color name and emoji
    const colorInfo = AVAILABLE_COLORS.find(c => c.value === newColor);
    
    // Update user color
    const newColorData = {
      ...currentColorData,
      color: newColor,
      colorName: colorInfo ? colorInfo.name : 'Custom',
      emoji: colorInfo ? colorInfo.emoji : '⚪'
    };
    
    this.userColors.set(userId, newColorData);
    this.takenColors.add(newColor);
    
    console.log(`[ColorTeamService] Changed ${currentColorData.userName} to ${newColorData.colorName}`);
    
    return true;
  }
  
  /**
   * Get user color
   */
  getUserColor(userId) {
    return this.userColors.get(userId);
  }
  
  /**
   * Get all user colors
   */
  getAllUserColors() {
    return Array.from(this.userColors.entries()).map(([userId, colorData]) => ({
      userId,
      ...colorData
    }));
  }
  
  /**
   * Remove user (free up their color)
   */
  removeUser(userId) {
    const colorData = this.userColors.get(userId);
    if (colorData) {
      this.takenColors.delete(colorData.color);
      this.userColors.delete(userId);
      console.log(`[ColorTeamService] Removed ${colorData.userName} (${colorData.colorName})`);
    }
  }
  
  /**
   * Get available colors
   */
  getAvailableColors() {
    return AVAILABLE_COLORS.filter(color => !this.takenColors.has(color.value));
  }
  
  /**
   * Check if color is available
   */
  isColorAvailable(color) {
    return !this.takenColors.has(color);
  }
  
  /**
   * Generate random color
   */
  generateRandomColor() {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }
  
  /**
   * Clear all colors (reset)
   */
  clear() {
    this.userColors.clear();
    this.takenColors.clear();
  }
  
  /**
   * Get color by name (for Tic-Tac-Toe)
   */
  getColorBySymbol(symbol, gridId) {
    // Find which user is using this symbol in this grid
    // For now, return first two users' colors
    const users = Array.from(this.userColors.values());
    if (symbol === 'X' && users[0]) {
      return users[0];
    }
    if (symbol === 'O' && users[1]) {
      return users[1];
    }
    return null;
  }
}

// Singleton instance
const colorTeamService = new ColorTeamService();

export default colorTeamService;
export { AVAILABLE_COLORS };
