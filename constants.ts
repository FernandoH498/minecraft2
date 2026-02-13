
import { BlockType, Biome } from './types';

export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 128;
export const VIEW_DISTANCE = 4;

export const BLOCK_DURABILITY: Record<number, number> = {
  [BlockType.GRASS]: 0.3,
  [BlockType.DIRT]: 0.3,
  [BlockType.SAND]: 0.2,
  [BlockType.WOOD]: 1.2,
  [BlockType.STONE]: 2.0,
  [BlockType.PLANKS]: 0.8,
  [BlockType.COBBLESTONE]: 1.5,
  [BlockType.WATER]: 999,
  [BlockType.CLOUD]: 0.1,
  [BlockType.ACACIA_WOOD]: 1.2,
  [BlockType.JUNGLE_WOOD]: 1.3,
  [BlockType.PALM_WOOD]: 1.1,
  [BlockType.LEAVES]: 0.1,
  [BlockType.ACACIA_LEAVES]: 0.1,
  [BlockType.JUNGLE_LEAVES]: 0.1,
  [BlockType.PALM_LEAVES]: 0.1
};

export const TOOL_SPEED_MULTIPLIER: Record<number, number> = {
  [BlockType.AIR]: 1.0,
  [BlockType.WOODEN_PICKAXE]: 2.0,
  [BlockType.STONE_PICKAXE]: 4.5,
  [BlockType.IRON_PICKAXE]: 7.0,
  [BlockType.GOLD_PICKAXE]: 14.0,
  [BlockType.DIAMOND_PICKAXE]: 11.0
};

export const BLOCK_NAMES: Record<number, string> = {
  [BlockType.AIR]: 'Ar',
  [BlockType.GRASS]: 'Bloco de Grama',
  [BlockType.DIRT]: 'Terra',
  [BlockType.STONE]: 'Pedra',
  [BlockType.SAND]: 'Areia',
  [BlockType.WOOD]: 'Madeira de Carvalho',
  [BlockType.ACACIA_WOOD]: 'Madeira de Acácia',
  [BlockType.JUNGLE_WOOD]: 'Madeira da Selva',
  [BlockType.PALM_WOOD]: 'Madeira de Palmeira',
  [BlockType.LEAVES]: 'Folhas de Carvalho',
  [BlockType.ACACIA_LEAVES]: 'Folhas de Acácia',
  [BlockType.JUNGLE_LEAVES]: 'Folhas da Selva',
  [BlockType.PALM_LEAVES]: 'Folhas de Palmeira',
  [BlockType.PLANKS]: 'Tábuas de Carvalho',
  [BlockType.STICK]: 'Graveto',
  [BlockType.CRAFTING_TABLE]: 'Bancada',
  [BlockType.COBBLESTONE]: 'Pedregulho',
  [BlockType.IRON]: 'Minério de Ferro',
  [BlockType.GOLD]: 'Minério de Ouro',
  [BlockType.DIAMOND]: 'Minério de Diamante',
  [BlockType.WOODEN_PICKAXE]: 'Picareta de Madeira',
  [BlockType.STONE_PICKAXE]: 'Picareta de Pedra',
  [BlockType.IRON_PICKAXE]: 'Picareta de Ferro',
  [BlockType.GOLD_PICKAXE]: 'Picareta de Ouro',
  [BlockType.DIAMOND_PICKAXE]: 'Picareta de Diamante',
  [BlockType.RAW_MEAT]: 'Carne Crua',
  [BlockType.CLOUD]: 'Nuvem'
};

export const BLOCK_COLORS: Record<number, string> = {
  [BlockType.AIR]: 'rgba(0,0,0,0)',
  [BlockType.GRASS]: '#79c05a', 
  [BlockType.DIRT]: '#866043',
  [BlockType.STONE]: '#7a7a7a',
  [BlockType.SAND]: '#dbd3a2',
  [BlockType.WOOD]: '#675231',
  [BlockType.ACACIA_WOOD]: '#b35c33',
  [BlockType.JUNGLE_WOOD]: '#564321',
  [BlockType.PALM_WOOD]: '#967344',
  [BlockType.LEAVES]: '#4a8528', 
  [BlockType.ACACIA_LEAVES]: '#5a822d',
  [BlockType.JUNGLE_LEAVES]: '#2d6a1b',
  [BlockType.PALM_LEAVES]: '#6b8e23',
  [BlockType.WATER]: '#4470ff',
  [BlockType.PLANKS]: '#b8945f',
  [BlockType.STICK]: '#8b6b4d',
  [BlockType.CRAFTING_TABLE]: '#ab7d5a',
  [BlockType.COBBLESTONE]: '#696969',
  [BlockType.IRON]: '#d4af37',
  [BlockType.GOLD]: '#ffd700',
  [BlockType.DIAMOND]: '#00ffff',
  [BlockType.WOODEN_PICKAXE]: '#b8945f',
  [BlockType.STONE_PICKAXE]: '#7a7a7a',
  [BlockType.IRON_PICKAXE]: '#d1d1d1',
  [BlockType.GOLD_PICKAXE]: '#ffd700',
  [BlockType.DIAMOND_PICKAXE]: '#00ffff',
  [BlockType.CLOUD]: '#ffffff'
};

export const BIOMES: Record<string, Biome & { grassColor: string; foliageColor: string }> = {
  OCEAN: { name: 'Ocean', surfaceBlock: BlockType.SAND, subSurfaceBlock: BlockType.DIRT, heightOffset: 24, heightScale: 2, treeFrequency: 0.005, villageChance: 0, color: '#1e90ff', grassColor: '#8eb971', foliageColor: '#71a74d' },
  PLAINS: { name: 'Plains', surfaceBlock: BlockType.GRASS, subSurfaceBlock: BlockType.DIRT, heightOffset: 34, heightScale: 6, treeFrequency: 0.012, villageChance: 0.05, color: '#4e9431', grassColor: '#91bd59', foliageColor: '#77ab2f' },
  SAVANNA: { name: 'Savanna', surfaceBlock: BlockType.GRASS, subSurfaceBlock: BlockType.DIRT, heightOffset: 36, heightScale: 4, treeFrequency: 0.025, villageChance: 0.03, color: '#c5b358', grassColor: '#bfb755', foliageColor: '#ae9d43' },
  JUNGLE: { name: 'Jungle', surfaceBlock: BlockType.GRASS, subSurfaceBlock: BlockType.DIRT, heightOffset: 38, heightScale: 12, treeFrequency: 0.08, villageChance: 0, color: '#1a4d1a', grassColor: '#29db24', foliageColor: '#30bb0b' },
  DESERT: { name: 'Desert', surfaceBlock: BlockType.SAND, subSurfaceBlock: BlockType.SAND, heightOffset: 32, heightScale: 3, treeFrequency: 0.004, villageChance: 0.02, color: '#e3d081', grassColor: '#ced470', foliageColor: '#ae9d43' }
};
