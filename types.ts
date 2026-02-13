
import * as THREE from 'three';

export enum BlockType {
  AIR = 0,
  GRASS = 1,
  DIRT = 2,
  STONE = 3,
  SAND = 4,
  SNOW = 5,
  WOOD = 6,
  LEAVES = 7,
  WATER = 8,
  CLOUD = 9,
  TALL_GRASS = 10,
  PLANKS = 12,
  CRAFTING_TABLE = 13,
  STICK = 14,
  COAL = 15,
  IRON = 16,
  GOLD = 17,
  DIAMOND = 18,
  EMERALD = 19,
  COBBLESTONE = 20,
  ACACIA_WOOD = 21,
  ACACIA_LEAVES = 22,
  JUNGLE_WOOD = 23,
  JUNGLE_LEAVES = 24,
  PALM_WOOD = 25,
  PALM_LEAVES = 26,
  FURNACE = 30,
  RAW_MEAT = 31,
  
  // Ferramentas
  WOODEN_PICKAXE = 200,
  STONE_PICKAXE = 201,
  IRON_PICKAXE = 202,
  GOLD_PICKAXE = 203,
  DIAMOND_PICKAXE = 204
}

export enum GameMode {
  SURVIVAL = 'survival',
  CREATIVE = 'creative'
}

export interface InventoryItem {
  id: BlockType;
  count: number;
}

export interface DroppedItem {
  id: string;
  type: BlockType;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  mesh: THREE.Object3D;
  onGround: boolean;
}

export interface Biome {
  name: string;
  surfaceBlock: BlockType;
  subSurfaceBlock: BlockType;
  heightOffset: number;
  heightScale: number;
  treeFrequency: number;
  villageChance: number;
  color: string;
  grassColor: string;
  foliageColor: string;
}

export interface GameEntity {
  id: string;
  type: EntityType;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  mesh: THREE.Group;
  health: number;
  wanderTarget: THREE.Vector3 | null;
}

export enum EntityType {
  PIG = 'pig',
  COW = 'cow',
  SHEEP = 'sheep',
  CHICKEN = 'chicken',
  VILLAGER = 'villager',
  MONKEY = 'monkey',
  ELEPHANT = 'elephant',
  LION = 'lion'
}
