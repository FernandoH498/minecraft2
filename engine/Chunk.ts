
import * as THREE from 'three';
import { BlockType } from '../types';
import { CHUNK_SIZE, CHUNK_HEIGHT, BLOCK_COLORS } from '../constants';

const FACE_CONFIG = [
  { dir: [1, 0, 0], corners: [[1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 0, 0]], normal: [1, 0, 0], shade: 0.8 },
  { dir: [-1, 0, 0], corners: [[0, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 1]], normal: [-1, 0, 0], shade: 0.8 },
  { dir: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]], normal: [0, 1, 0], shade: 1.0 },
  { dir: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]], normal: [0, -1, 0], shade: 0.5 },
  { dir: [0, 0, 1], corners: [[0, 1, 1], [0, 0, 1], [1, 1, 1], [1, 0, 1]], normal: [0, 0, 1], shade: 0.9 },
  { dir: [0, 0, -1], corners: [[1, 1, 0], [1, 0, 0], [0, 1, 0], [0, 0, 0]], normal: [0, 0, -1], shade: 0.9 },
];

export class Chunk {
  public mesh: THREE.Mesh;
  public blocks: Uint8Array;
  public position: THREE.Vector3;
  private needsUpdate = true;
  private waterMesh: THREE.Mesh;

  constructor(x: number, y: number, z: number, material: THREE.Material, waterMaterial: THREE.Material) {
    this.position = new THREE.Vector3(x, y, z);
    this.blocks = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
    
    const geometry = new THREE.BufferGeometry();
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.set(x * CHUNK_SIZE, 0, z * CHUNK_SIZE);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    
    this.waterMesh = new THREE.Mesh(new THREE.BufferGeometry(), waterMaterial);
    this.waterMesh.position.copy(this.mesh.position);
  }

  reset(x: number, z: number) {
    this.position.set(x, 0, z);
    this.mesh.position.set(x * CHUNK_SIZE, 0, z * CHUNK_SIZE);
    this.waterMesh.position.copy(this.mesh.position);
    this.blocks.fill(BlockType.AIR);
    this.needsUpdate = true;
  }

  dispose(scene: THREE.Scene) {
    if (this.waterMesh.parent) scene.remove(this.waterMesh);
    this.mesh.geometry.dispose();
    this.waterMesh.geometry.dispose();
  }

  getIndex(x: number, y: number, z: number): number {
    return x + y * CHUNK_SIZE + z * CHUNK_SIZE * CHUNK_HEIGHT;
  }

  setBlock(x: number, y: number, z: number, type: BlockType) {
    const idx = this.getIndex(x, y, z);
    if (this.blocks[idx] !== type) {
      this.blocks[idx] = type;
      this.needsUpdate = true;
    }
  }

  getBlock(x: number, y: number, z: number): BlockType {
    if (x < 0 || x >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT || z < 0 || z >= CHUNK_SIZE) return BlockType.AIR;
    return this.blocks[this.getIndex(x, y, z)];
  }

  private getDynamicBlockColor(type: BlockType, gx: number, gz: number, world: any): THREE.Color {
    const biome = world.generator.getBiome(gx, gz);
    if (type === BlockType.GRASS || type === BlockType.TALL_GRASS) return new THREE.Color(biome.grassColor);
    if (type === BlockType.LEAVES || type === BlockType.JUNGLE_LEAVES || type === BlockType.ACACIA_LEAVES || type === BlockType.PALM_LEAVES) {
        return new THREE.Color(biome.foliageColor);
    }
    return new THREE.Color(BLOCK_COLORS[type] || '#ffffff');
  }

  updateMesh(world: any) {
    if (!this.needsUpdate) return;

    const data = { pos: [] as number[], norm: [] as number[], col: [] as number[], uv: [] as number[], idx: [] as number[], count: 0 };
    const wData = { pos: [] as number[], norm: [] as number[], col: [] as number[], uv: [] as number[], idx: [] as number[], count: 0 };

    for (let y = 0; y < CHUNK_HEIGHT; y++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        for (let x = 0; x < CHUNK_SIZE; x++) {
          const type = this.getBlock(x, y, z);
          if (type === BlockType.AIR) continue;

          const gx = this.position.x * CHUNK_SIZE + x;
          const gz = this.position.z * CHUNK_SIZE + z;
          const baseColor = this.getDynamicBlockColor(type, gx, gz, world);
          const target = type === BlockType.WATER ? wData : data;

          if (type === BlockType.TALL_GRASS) {
              this.addCrossMesh(x, y, z, baseColor, target, world.textureManager.getUVs(BlockType.TALL_GRASS));
              continue;
          }

          for (const face of FACE_CONFIG) {
            const nx = gx + face.dir[0], ny = y + face.dir[1], nz = gz + face.dir[2];
            const nType = world.getBlock(nx, ny, nz);

            const isNTransparent = nType === BlockType.AIR || nType === BlockType.WATER || 
                                   nType === BlockType.LEAVES || nType === BlockType.TALL_GRASS || 
                                   nType === BlockType.CLOUD || nType === BlockType.JUNGLE_LEAVES || 
                                   nType === BlockType.ACACIA_LEAVES || nType === BlockType.PALM_LEAVES;
            
            const isSelfTransparent = type === BlockType.WATER || type === BlockType.LEAVES || 
                                      type === BlockType.CLOUD || type === BlockType.JUNGLE_LEAVES || 
                                      type === BlockType.ACACIA_LEAVES || type === BlockType.PALM_LEAVES;

            if (isNTransparent || (isSelfTransparent && nType !== type)) {
              if (type === BlockType.WATER && nType === BlockType.WATER) continue; 
              
              let actualFaceColor = baseColor.clone();
              let textureType = type;

              if (type === BlockType.GRASS) {
                  if (face.dir[1] === 1) textureType = BlockType.GRASS;
                  else if (face.dir[1] === -1) { textureType = BlockType.DIRT; actualFaceColor = new THREE.Color(BLOCK_COLORS[BlockType.DIRT]); }
                  else { textureType = BlockType.GRASS; actualFaceColor = new THREE.Color(BLOCK_COLORS[BlockType.DIRT]).lerp(baseColor, 0.25); }
              }

              const uvs = world.textureManager.getUVs(textureType);
              actualFaceColor.multiplyScalar(face.shade);

              for (let i = 0; i < 4; i++) {
                target.pos.push(x + face.corners[i][0], y + face.corners[i][1], z + face.corners[i][2]);
                target.norm.push(...face.normal);
                target.col.push(actualFaceColor.r, actualFaceColor.g, actualFaceColor.b);
                target.uv.push(uvs[i * 2], uvs[i * 2 + 1]);
              }

              const offset = target.count;
              target.idx.push(offset, offset + 1, offset + 2, offset + 2, offset + 1, offset + 3);
              target.count += 4;
            }
          }
        }
      }
    }

    this.applyToMesh(this.mesh, data);
    this.applyToMesh(this.waterMesh, wData);
    
    if (wData.pos.length > 0) {
        if (!this.waterMesh.parent) world.scene.add(this.waterMesh);
    } else {
        if (this.waterMesh.parent) world.scene.remove(this.waterMesh);
    }
    
    this.needsUpdate = false;
  }

  private addCrossMesh(x: number, y: number, z: number, color: THREE.Color, target: any, uvs: number[]) {
    const planes = [ [[0,0,0],[1,0,1],[0,1,0],[1,1,1]], [[0,0,1],[1,0,0],[0,1,1],[1,1,0]] ];
    for (const plane of planes) {
        for (let i = 0; i < 4; i++) {
            target.pos.push(x + plane[i][0], y + plane[i][1], z + plane[i][2]);
            target.norm.push(0, 1, 0);
            target.col.push(color.r, color.g, color.b);
            target.uv.push(uvs[i * 2], uvs[i * 2 + 1]);
        }
        const offset = target.count;
        target.idx.push(offset, offset + 1, offset + 2, offset + 2, offset + 1, offset + 3);
        target.count += 4;
    }
  }

  private applyToMesh(mesh: THREE.Mesh, data: any) {
      mesh.geometry.dispose();
      mesh.geometry = new THREE.BufferGeometry();
      if (data.pos.length > 0) {
        mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3));
        mesh.geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.norm, 3));
        mesh.geometry.setAttribute('color', new THREE.Float32BufferAttribute(data.col, 3));
        mesh.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
        mesh.geometry.setIndex(data.idx);
      }
  }
}
