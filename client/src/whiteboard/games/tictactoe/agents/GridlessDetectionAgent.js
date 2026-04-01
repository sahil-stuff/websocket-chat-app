/**
 * GridlessDetectionAgent - Detects Winning Patterns Without Grid
 * Analyzes symbol positions to find 3-in-a-row patterns
 */

class GridlessDetectionAgent {
  constructor() {
    this.minSymbolDistance = 20; // Minimum distance between symbols (reduced from 30)
    this.maxSymbolDistance = 400; // Maximum distance for symbols to be considered "in a row" (increased from 200)
    this.alignmentTolerance = 50; // Pixels of tolerance for alignment (increased from 30)
    
    console.log('[GridlessDetection] Initialized with parameters:', {
      minSymbolDistance: this.minSymbolDistance,
      maxSymbolDistance: this.maxSymbolDistance,
      alignmentTolerance: this.alignmentTolerance
    });
  }

  /**
   * Detect winning patterns from symbol positions
   * @param {Array} symbols - Array of { type: 'X'|'O', center: {x, y}, bounds: {...} }
   * @returns {Object|null} { winner: 'X'|'O', line: Array, type: String }
   */
  detectWinningPattern(symbols) {
    console.log('[GridlessDetection] detectWinningPattern called with', symbols.length, 'symbols');
    
    if (symbols.length < 3) {
      console.log('[GridlessDetection] Not enough symbols (need at least 3)');
      return null;
    }

    // Group symbols by type
    const xSymbols = symbols.filter(s => s.type === 'X');
    const oSymbols = symbols.filter(s => s.type === 'O');

    console.log('[GridlessDetection] Symbol counts:', {
      X: xSymbols.length,
      O: oSymbols.length,
      total: symbols.length
    });

    // Check X symbols for winning pattern
    if (xSymbols.length >= 3) {
      console.log('[GridlessDetection] Checking X symbols for winning pattern...');
      const xWin = this.findThreeInARow(xSymbols);
      if (xWin) {
        console.log('[GridlessDetection] ✅ X WINS!', xWin);
        return {
          winner: 'X',
          line: xWin.line,
          type: xWin.type,
          symbols: xWin.symbols
        };
      }
    }

    // Check O symbols for winning pattern
    if (oSymbols.length >= 3) {
      console.log('[GridlessDetection] Checking O symbols for winning pattern...');
      const oWin = this.findThreeInARow(oSymbols);
      if (oWin) {
        console.log('[GridlessDetection] ✅ O WINS!', oWin);
        return {
          winner: 'O',
          line: oWin.line,
          type: oWin.type,
          symbols: oWin.symbols
        };
      }
    }

    console.log('[GridlessDetection] No winning pattern found');
    return null;
  }

  /**
   * Find three symbols in a row (horizontal, vertical, or diagonal)
   * @param {Array} symbols - Array of symbols of same type
   * @returns {Object|null} { line: Array, type: String, symbols: Array }
   */
  findThreeInARow(symbols) {
    console.log(`[GridlessDetection] findThreeInARow: Checking ${symbols.length} symbols`);
    
    let combinationCount = 0;
    
    // Try all combinations of 3 symbols
    for (let i = 0; i < symbols.length - 2; i++) {
      for (let j = i + 1; j < symbols.length - 1; j++) {
        for (let k = j + 1; k < symbols.length; k++) {
          combinationCount++;
          const s1 = symbols[i];
          const s2 = symbols[j];
          const s3 = symbols[k];

          console.log(`[GridlessDetection] Combination ${combinationCount}: Testing symbols at indices [${i}, ${j}, ${k}]`);

          // Check if these 3 symbols form a line
          const lineCheck = this.checkThreeInLine(s1, s2, s3);
          if (lineCheck) {
            console.log('[GridlessDetection] ✅ Found winning line!');
            return {
              line: [s1.center, s2.center, s3.center],
              type: lineCheck.type,
              symbols: [s1, s2, s3]
            };
          }
        }
      }
    }

    console.log(`[GridlessDetection] Checked ${combinationCount} combinations, no winning line found`);
    return null;
  }

  /**
   * Check if three symbols are in a line
   * @returns {Object|null} { type: 'horizontal'|'vertical'|'diagonal' }
   */
  checkThreeInLine(s1, s2, s3) {
    const p1 = s1.center;
    const p2 = s2.center;
    const p3 = s3.center;

    // Sort points by X coordinate
    const points = [p1, p2, p3].sort((a, b) => a.x - b.x);
    const [left, middle, right] = points;

    // Check distances - symbols should be reasonably spaced
    const dist12 = this.distance(left, middle);
    const dist23 = this.distance(middle, right);
    const dist13 = this.distance(left, right);

    console.log('[GridlessDetection] Checking three symbols:', {
      positions: [
        `(${Math.round(left.x)}, ${Math.round(left.y)})`,
        `(${Math.round(middle.x)}, ${Math.round(middle.y)})`,
        `(${Math.round(right.x)}, ${Math.round(right.y)})`
      ],
      distances: {
        dist12: Math.round(dist12),
        dist23: Math.round(dist23),
        dist13: Math.round(dist13)
      },
      minDistance: this.minSymbolDistance,
      maxDistance: this.maxSymbolDistance
    });

    // All distances should be within reasonable range
    if (dist12 < this.minSymbolDistance || dist23 < this.minSymbolDistance ||
        dist12 > this.maxSymbolDistance || dist23 > this.maxSymbolDistance) {
      console.log('[GridlessDetection] ❌ Rejected: Distance out of range');
      return null;
    }

    // Check if points are collinear (on same line)
    const collinear = this.areCollinear(left, middle, right);
    console.log('[GridlessDetection] Collinear check:', collinear);
    
    if (!collinear) {
      console.log('[GridlessDetection] ❌ Rejected: Not collinear');
      return null;
    }

    // Determine line type
    const type = this.getLineType(left, middle, right);
    console.log('[GridlessDetection] ✅ WINNER DETECTED! Type:', type);
    return { type };
  }

  /**
   * Check if three points are collinear (on same line)
   * Uses cross product method
   */
  areCollinear(p1, p2, p3) {
    // Calculate cross product
    const crossProduct = Math.abs(
      (p2.y - p1.y) * (p3.x - p2.x) - 
      (p2.x - p1.x) * (p3.y - p2.y)
    );

    // Calculate distance between first and last point
    const dist = this.distance(p1, p3);

    // Normalize cross product by distance
    const normalizedCross = crossProduct / dist;

    // Points are collinear if normalized cross product is small
    return normalizedCross < this.alignmentTolerance;
  }

  /**
   * Determine if line is horizontal, vertical, or diagonal
   */
  getLineType(p1, p2, p3) {
    // Calculate angle of line
    const dx = p3.x - p1.x;
    const dy = p3.y - p1.y;
    const angle = Math.abs(Math.atan2(dy, dx) * (180 / Math.PI));

    // Horizontal: angle close to 0° or 180°
    if (angle < 15 || angle > 165) {
      return 'horizontal';
    }

    // Vertical: angle close to 90°
    if (angle > 75 && angle < 105) {
      return 'vertical';
    }

    // Diagonal
    return 'diagonal';
  }

  /**
   * Calculate Euclidean distance between two points
   */
  distance(p1, p2) {
    return Math.sqrt(
      Math.pow(p2.x - p1.x, 2) + 
      Math.pow(p2.y - p1.y, 2)
    );
  }

  /**
   * Extract symbol positions from canvas
   * @param {Array} allStrokes - All path objects on canvas
   * @param {Object} symbolDetector - SymbolDetectionAgent instance
   * @returns {Array} Array of detected symbols with positions
   */
  extractSymbolPositions(allStrokes, symbolDetector) {
    console.log('[GridlessDetection] extractSymbolPositions: Processing', allStrokes.length, 'strokes');
    
    const symbols = [];
    const processedGroups = new Set();

    // Group nearby strokes (they might form a single symbol)
    const groups = this.groupNearbyStrokes(allStrokes);
    console.log('[GridlessDetection] Grouped strokes into', groups.length, 'groups');

    groups.forEach((group, index) => {
      const groupKey = group.map(s => s.cacheKey || s).join(',');
      if (processedGroups.has(groupKey)) {
        return;
      }
      processedGroups.add(groupKey);

      // Detect symbol type
      const symbolType = symbolDetector.detectSymbol(group);
      
      console.log(`[GridlessDetection] Group ${index}:`, {
        strokeCount: group.length,
        detectedType: symbolType || 'none'
      });
      
      if (symbolType === 'X' || symbolType === 'O') {
        // Calculate center point of symbol
        const bounds = this.calculateGroupBounds(group);
        const center = {
          x: bounds.left + bounds.width / 2,
          y: bounds.top + bounds.height / 2
        };

        symbols.push({
          type: symbolType,
          center,
          bounds,
          strokes: group,
          id: `symbol-${index}`
        });

        console.log(`[GridlessDetection] ✅ Found ${symbolType} at (${Math.round(center.x)}, ${Math.round(center.y)})`);
      }
    });

    console.log('[GridlessDetection] Total symbols detected:', symbols.length);
    return symbols;
  }

  /**
   * Group nearby strokes that might form a single symbol
   */
  groupNearbyStrokes(strokes) {
    const groups = [];
    const used = new Set();

    strokes.forEach((stroke, i) => {
      if (used.has(i)) return;

      const group = [stroke];
      used.add(i);

      const strokeBounds = stroke.getBoundingRect();

      // Find nearby strokes
      strokes.forEach((other, j) => {
        if (i === j || used.has(j)) return;

        const otherBounds = other.getBoundingRect();

        // Check if strokes are close enough to be part of same symbol
        const distance = this.boundsDistance(strokeBounds, otherBounds);
        
        if (distance < 50) { // Within 50 pixels
          group.push(other);
          used.add(j);
        }
      });

      groups.push(group);
    });

    return groups;
  }

  /**
   * Calculate distance between two bounding boxes
   */
  boundsDistance(b1, b2) {
    const c1 = {
      x: b1.left + b1.width / 2,
      y: b1.top + b1.height / 2
    };
    const c2 = {
      x: b2.left + b2.width / 2,
      y: b2.top + b2.height / 2
    };

    return this.distance(c1, c2);
  }

  /**
   * Calculate combined bounds of a group of strokes
   */
  calculateGroupBounds(strokes) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    strokes.forEach(stroke => {
      const bounds = stroke.getBoundingRect();
      minX = Math.min(minX, bounds.left);
      minY = Math.min(minY, bounds.top);
      maxX = Math.max(maxX, bounds.left + bounds.width);
      maxY = Math.max(maxY, bounds.top + bounds.height);
    });

    return {
      left: minX,
      top: minY,
      width: maxX - minX,
      height: maxY - minY
    };
  }

  /**
   * Set detection parameters
   */
  setParameters({ minDistance, maxDistance, alignmentTolerance }) {
    if (minDistance !== undefined) this.minSymbolDistance = minDistance;
    if (maxDistance !== undefined) this.maxSymbolDistance = maxDistance;
    if (alignmentTolerance !== undefined) this.alignmentTolerance = alignmentTolerance;
  }
}

export default GridlessDetectionAgent;
