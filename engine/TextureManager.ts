
import * as THREE from 'three';
import { BlockType } from '../types';
import { BLOCK_COLORS } from '../constants';

export class TextureManager {
  public atlas: THREE.CanvasTexture;
  private size = 512;
  private tileSize = 32;

  constructor() {
    const canvas = document.createElement('canvas');
    canvas.width = this.size;
    canvas.height = this.size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#222';
    ctx.fillRect(0, 0, this.size, this.size);

    Object.keys(BLOCK_COLORS).forEach(id => {
        const type = parseInt(id);
        if (type < 200) {
            this.drawBlockTile(ctx, type, BLOCK_COLORS[type]);
        } else {
            this.drawToolTile(ctx, type, BLOCK_COLORS[type]);
        }
    });

    this.drawBlockTile(ctx, BlockType.STICK, BLOCK_COLORS[BlockType.STICK] || '#8b6b4d');
    this.drawBlockTile(ctx, BlockType.RAW_MEAT, '#ff6347'); 
    this.drawBlockTile(ctx, BlockType.TALL_GRASS, '#ffffff', true); 

    this.atlas = new THREE.CanvasTexture(canvas);
    this.atlas.magFilter = THREE.NearestFilter;
    this.atlas.minFilter = THREE.NearestFilter;
  }

  private drawBlockTile(ctx: CanvasRenderingContext2D, type: number, color: string, isGrass = false) {
    const x = (type % 16) * this.tileSize;
    const y = Math.floor(type / 16) * this.tileSize;

    ctx.fillStyle = color;
    ctx.fillRect(x, y, this.tileSize, this.tileSize);

    for (let px = 0; px < this.tileSize; px += 4) {
      for (let py = 0; py < this.tileSize; py += 4) {
        const rand = Math.random();
        if (rand > 0.85) {
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.fillRect(x + px, y + py, 4, 4);
        } else if (rand < 0.1) {
          ctx.fillStyle = 'rgba(255,255,255,0.1)';
          ctx.fillRect(x + px, y + py, 4, 4);
        }
      }
    }

    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1, y + 1, this.tileSize - 2, this.tileSize - 2);
  }

  private drawToolTile(ctx: CanvasRenderingContext2D, type: number, headColor: string) {
    const x = (type % 16) * this.tileSize;
    const y = Math.floor(type / 16) * this.tileSize;
    const s = this.tileSize;

    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.2, y + s * 0.8);
    ctx.lineTo(x + s * 0.8, y + s * 0.2);
    ctx.stroke();

    ctx.fillStyle = headColor;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.1, y + s * 0.1);
    ctx.lineTo(x + s * 0.9, y + s * 0.1);
    ctx.lineTo(x + s * 0.5, y + s * 0.4);
    ctx.fill();
    
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  public getUVs(type: BlockType): number[] {
    const u = (type % 16) / 16;
    const v = 1 - (Math.floor(type / 16) + 1) / 16;
    const s = 1/16;
    const p = 0.0005;
    return [u + p, v + s - p, u + s - p, v + s - p, u + p, v + p, u + s - p, v + p];
  }
}
