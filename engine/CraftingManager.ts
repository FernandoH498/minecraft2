
import { BlockType, InventoryItem } from '../types';

export interface ShapedRecipe {
  pattern: (BlockType | null)[][];
  output: InventoryItem;
  size: number;
}

export class CraftingManager {
  private static recipes: ShapedRecipe[] = [
    { size: 1, pattern: [[BlockType.WOOD]], output: { id: BlockType.PLANKS, count: 4 } },
    { size: 1, pattern: [[BlockType.PLANKS], [BlockType.PLANKS]], output: { id: BlockType.STICK, count: 4 } },
    { size: 2, pattern: [[BlockType.PLANKS, BlockType.PLANKS], [BlockType.PLANKS, BlockType.PLANKS]], output: { id: BlockType.CRAFTING_TABLE, count: 1 } },
    
    // Picaretas
    { size: 3, pattern: [[BlockType.PLANKS, BlockType.PLANKS, BlockType.PLANKS], [null, BlockType.STICK, null], [null, BlockType.STICK, null]], output: { id: BlockType.WOODEN_PICKAXE, count: 1 } },
    { size: 3, pattern: [[BlockType.COBBLESTONE, BlockType.COBBLESTONE, BlockType.COBBLESTONE], [null, BlockType.STICK, null], [null, BlockType.STICK, null]], output: { id: BlockType.STONE_PICKAXE, count: 1 } },
    { size: 3, pattern: [[BlockType.IRON, BlockType.IRON, BlockType.IRON], [null, BlockType.STICK, null], [null, BlockType.STICK, null]], output: { id: BlockType.IRON_PICKAXE, count: 1 } },
    { size: 3, pattern: [[BlockType.GOLD, BlockType.GOLD, BlockType.GOLD], [null, BlockType.STICK, null], [null, BlockType.STICK, null]], output: { id: BlockType.GOLD_PICKAXE, count: 1 } },
    { size: 3, pattern: [[BlockType.DIAMOND, BlockType.DIAMOND, BlockType.DIAMOND], [null, BlockType.STICK, null], [null, BlockType.STICK, null]], output: { id: BlockType.DIAMOND_PICKAXE, count: 1 } },
  ];

  public static checkRecipe(grid: (BlockType | null)[], gridSize: number): InventoryItem | null {
    const grid2D: (BlockType | null)[][] = [];
    for (let i = 0; i < gridSize; i++) grid2D.push(grid.slice(i * gridSize, (i + 1) * gridSize));

    let minRow = gridSize, maxRow = -1, minCol = gridSize, maxCol = -1;
    let hasItems = false;
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (grid2D[r][c] !== null && grid2D[r][c] !== BlockType.AIR) {
          minRow = Math.min(minRow, r); maxRow = Math.max(maxRow, r);
          minCol = Math.min(minCol, c); maxCol = Math.max(maxCol, c);
          hasItems = true;
        }
      }
    }
    if (!hasItems) return null;
    const contentWidth = maxCol - minCol + 1;
    const contentHeight = maxRow - minRow + 1;

    for (const recipe of this.recipes) {
      const rHeight = recipe.pattern.length;
      const rWidth = recipe.pattern[0].length;
      if (rWidth === contentWidth && rHeight === contentHeight) {
        let match = true;
        for (let r = 0; r < rHeight; r++) {
          for (let c = 0; c < rWidth; c++) {
            if (grid2D[minRow + r][minCol + c] !== recipe.pattern[r][c]) { match = false; break; }
          }
          if (!match) break;
        }
        if (match) return { ...recipe.output };
      }
    }
    return null;
  }
}
