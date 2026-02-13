
import { createNoise2D, createNoise3D } from 'simplex-noise';
import { BlockType, Biome } from '../types';
import { CHUNK_SIZE, CHUNK_HEIGHT, BIOMES } from '../constants';
import * as THREE from 'three';

function mulberry32(a: number) {
    return function() {
      let t = a += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
}

export interface ColumnData {
  biome: Biome;
  height: number;
  riverFactor: number;
  waterLevel: number;
}

export class WorldGenerator {
  private baseNoise: any;
  private detailNoise: any;
  private roughnessNoise: any;
  private noise3D: any;
  private biomeNoise: any;
  private riverNoise: any;
  private caveNoise: any;
  public seed: string;

  constructor(seed: string = "voxel-default") {
    this.seed = seed;
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seed.length; i++) {
        h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
    }
    const prng = mulberry32(h >>> 0);
    
    this.baseNoise = createNoise2D(prng);
    this.detailNoise = createNoise2D(prng);
    this.roughnessNoise = createNoise2D(prng);
    this.noise3D = createNoise3D(prng);
    this.biomeNoise = createNoise2D(prng);
    this.riverNoise = createNoise2D(prng);
    this.caveNoise = createNoise3D(prng);
  }

  getColumnData(x: number, z: number): ColumnData {
    const biome = this.getBiome(x, z);
    const bNoise = this.baseNoise(x / 180, z / 180) * biome.heightScale;
    const dNoise = this.detailNoise(x / 40, z / 40) * (biome.heightScale * 0.4);
    const rNoise = this.roughnessNoise(x / 15, z / 15) * 2;
    
    const riverRaw = Math.abs(this.riverNoise(x / 500, z / 500));
    const riverFactor = Math.max(0, 1 - riverRaw * 20);
    
    let height = Math.floor(biome.heightOffset + bNoise + dNoise + rNoise);
    const waterLevel = 30;

    if (riverFactor > 0.1) {
        height = Math.floor(THREE.MathUtils.lerp(height, waterLevel - 4, riverFactor));
    }

    return { biome, height, riverFactor, waterLevel };
  }

  generateVoxel(x: number, y: number, z: number, col: ColumnData): BlockType {
    if (y > col.height) {
        if (y <= col.waterLevel) return BlockType.WATER;
        return BlockType.AIR;
    }

    // Sistema de Cavernas Aprimorado - Túneis conectores
    const caveVal = this.caveNoise(x / 25, y / 12, z / 25);
    // Maior probabilidade de cavernas em profundidade, mas permite entradas na superfície
    const caveThreshold = y > col.height - 10 ? 0.88 : 0.72;
    
    if (y < col.height - 1 && caveVal > caveThreshold && y > 1) {
        return BlockType.AIR;
    }

    if (y === col.height) {
        if (y <= col.waterLevel + 1) return BlockType.SAND;
        return col.biome.surfaceBlock;
    }
    
    if (y > col.height - 4) return col.biome.subSurfaceBlock;

    // Distribuição de Minérios - Frequência aumentada perto de paredes de cavernas
    if (y < 60) {
        const oreNoise = this.noise3D(x / 10, y / 10, z / 10);
        const isNearCaveWall = caveVal > 0.6 && caveVal < 0.75;
        const oreChance = isNearCaveWall ? 0.85 : 0.94;

        if (oreNoise > oreChance) {
            if (y < 14) return BlockType.DIAMOND;
            if (y < 28) return BlockType.GOLD;
            if (y < 45) return BlockType.IRON;
            return BlockType.COAL;
        }
    }

    return BlockType.STONE;
  }

  getBiome(x: number, z: number): Biome {
    const humid = (this.biomeNoise(x / 256, z / 256) + 1) / 2;
    const temp = (this.biomeNoise(z / 256, x / 256) + 1) / 2;
    if (humid < 0.25) return BIOMES.OCEAN;
    if (temp > 0.75 && humid < 0.35) return BIOMES.DESERT;
    if (temp > 0.6) return BIOMES.SAVANNA;
    if (humid > 0.7) return BIOMES.JUNGLE;
    return BIOMES.PLAINS;
  }

  shouldSpawnTree(x: number, z: number, biome: Biome): boolean {
    const tNoise = (this.baseNoise(x * 3.3, z * 3.3) + 1) / 2;
    return tNoise < biome.treeFrequency;
  }
}
