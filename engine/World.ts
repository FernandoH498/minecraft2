
import * as THREE from 'three';
import { Chunk } from './Chunk';
import { WorldGenerator } from './WorldGenerator';
import { EntityManager } from './Entity';
import { TextureManager } from './TextureManager';
import { BlockType, DroppedItem, EntityType } from '../types';
import { CHUNK_SIZE, CHUNK_HEIGHT, BLOCK_COLORS } from '../constants';

export class World {
  public chunks: Map<string, Chunk> = new Map();
  public generator = new WorldGenerator();
  public textureManager = new TextureManager();
  public scene: THREE.Scene;
  public droppedItems: DroppedItem[] = [];
  public entityManager: EntityManager;
  
  public chunkMaterial: THREE.MeshLambertMaterial;
  public waterMaterial: THREE.MeshLambertMaterial;

  public sun: THREE.DirectionalLight;
  public ambient: THREE.AmbientLight;
  public gameTime: number = 600; 

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.entityManager = new EntityManager(scene);
    
    this.chunkMaterial = new THREE.MeshLambertMaterial({
      map: this.textureManager.atlas,
      vertexColors: true,
      transparent: true,
      alphaTest: 0.1,
      side: THREE.FrontSide
    });

    this.waterMaterial = new THREE.MeshLambertMaterial({
        color: '#44aaff',
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        side: THREE.DoubleSide
    });

    this.sun = new THREE.DirectionalLight(0xffffff, 1.4);
    this.sun.position.set(50, 100, 50);
    this.ambient = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(this.sun, this.ambient);
  }

  public updateAtmosphere() {
    this.gameTime = (this.gameTime + 0.08) % 1200;
    const cycle = (this.gameTime / 1200); 
    const angle = cycle * Math.PI * 2;
    this.sun.position.set(Math.cos(angle) * 100, Math.sin(angle) * 100, 50);
    
    const elevation = Math.sin(angle);
    const dayIntensity = Math.max(0, elevation);
    
    this.sun.intensity = dayIntensity * 1.5;
    this.ambient.intensity = 0.3 + dayIntensity * 0.4;
    
    const skyColor = new THREE.Color();
    if (elevation > 0.1) {
        skyColor.setHSL(0.58, 0.85, 0.75);
    } else if (elevation > -0.1) {
        const t = (elevation + 0.1) / 0.2;
        const colorDay = new THREE.Color().setHSL(0.58, 0.85, 0.75);
        const colorSunset = new THREE.Color().setHSL(0.05, 0.9, 0.5);
        skyColor.lerpColors(colorSunset, colorDay, t);
    } else {
        skyColor.setHSL(0.65, 1.0, 0.02);
    }
    
    this.scene.background = skyColor;
    this.scene.fog = new THREE.Fog(skyColor, 5, 100);
    this.waterMaterial.opacity = 0.4 + Math.sin(Date.now() * 0.002) * 0.05;
  }

  public setSeed(seed: string) {
    this.generator = new WorldGenerator(seed);
    this.chunks.forEach(chunk => this.recycleChunk(chunk));
    this.chunks.clear();
  }

  public forceGenerateSpawn() {
    for (let x = -1; x <= 1; x++) {
      for (let z = -1; z <= 1; z++) {
        this.generateChunk(x, z);
      }
    }
    for(let i=0; i<15; i++) {
        const tx = (Math.random() - 0.5) * 48;
        const tz = (Math.random() - 0.5) * 48;
        const types = [EntityType.PIG, EntityType.COW, EntityType.SHEEP, EntityType.CHICKEN];
        this.entityManager.spawnEntity(types[Math.floor(Math.random()*types.length)], tx, 80, tz);
    }
  }

  private recycleChunk(chunk: Chunk) {
    this.scene.remove(chunk.mesh);
    chunk.dispose(this.scene);
  }

  getChunkKey(x: number, z: number): string { return `${x},${z}`; }

  getBlock(x: number, y: number, z: number): BlockType {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const chunk = this.chunks.get(this.getChunkKey(cx, cz));
    if (!chunk) return BlockType.AIR;
    const lx = ((Math.floor(x) % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((Math.floor(z) % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return chunk.getBlock(lx, Math.floor(y), lz);
  }

  setBlock(x: number, y: number, z: number, type: BlockType) {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const chunk = this.chunks.get(this.getChunkKey(cx, cz));
    if (chunk) {
      const lx = ((Math.floor(x) % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const lz = ((Math.floor(z) % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      chunk.setBlock(lx, Math.floor(y), lz, type);
      chunk.updateMesh(this);
    }
  }

  private isItemPlane(type: BlockType): boolean {
    return type === BlockType.STICK || type === BlockType.RAW_MEAT || type >= 200;
  }

  dropItem(x: number, y: number, z: number, type: BlockType) {
    if (type === BlockType.AIR || type === BlockType.WATER) return;
    
    let mesh: THREE.Mesh;
    const uvs = this.textureManager.getUVs(type);

    if (this.isItemPlane(type)) {
      const geometry = new THREE.PlaneGeometry(0.3, 0.3);
      const material = new THREE.MeshLambertMaterial({ 
          map: this.textureManager.atlas,
          transparent: true,
          side: THREE.DoubleSide,
          alphaTest: 0.1
      });
      mesh = new THREE.Mesh(geometry, material);
      mesh.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    } else {
      const geometry = new THREE.BoxGeometry(0.25, 0.25, 0.25);
      const material = new THREE.MeshLambertMaterial({ 
          map: this.textureManager.atlas,
          transparent: true
      });
      mesh = new THREE.Mesh(geometry, material);
      const uvAttr = new THREE.Float32BufferAttribute([
          uvs[0], uvs[1], uvs[2], uvs[3], uvs[4], uvs[5], uvs[6], uvs[7],
          uvs[0], uvs[1], uvs[2], uvs[3], uvs[4], uvs[5], uvs[6], uvs[7],
          uvs[0], uvs[1], uvs[2], uvs[3], uvs[4], uvs[5], uvs[6], uvs[7],
          uvs[0], uvs[1], uvs[2], uvs[3], uvs[4], uvs[5], uvs[6], uvs[7],
          uvs[0], uvs[1], uvs[2], uvs[3], uvs[4], uvs[5], uvs[6], uvs[7],
          uvs[0], uvs[1], uvs[2], uvs[3], uvs[4], uvs[5], uvs[6], uvs[7]
      ], 2);
      mesh.geometry.setAttribute('uv', uvAttr);
    }
    
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    
    const velocity = new THREE.Vector3((Math.random() - 0.5) * 2, 3.5, (Math.random() - 0.5) * 2);
    this.droppedItems.push({ id: Math.random().toString(), type, position: new THREE.Vector3(x, y, z), velocity, mesh, onGround: false });
  }

  update(playerPosition: THREE.Vector3, delta: number, viewDistance: number) {
    this.updateAtmosphere();
    const px = Math.floor(playerPosition.x / CHUNK_SIZE);
    const pz = Math.floor(playerPosition.z / CHUNK_SIZE);
    
    for (let x = px - viewDistance; x <= px + viewDistance; x++) {
      for (let z = pz - viewDistance; z <= pz + viewDistance; z++) {
        if (!this.chunks.has(this.getChunkKey(x, z))) this.generateChunk(x, z);
      }
    }

    this.entityManager.update(delta, this);

    this.droppedItems.forEach(item => {
        if (!item.onGround) {
            item.velocity.y -= 12 * delta; 
            const nextPos = item.position.clone().add(item.velocity.clone().multiplyScalar(delta));
            const blockAtPos = this.getBlock(nextPos.x, nextPos.y - 0.1, nextPos.z);
            if (blockAtPos !== BlockType.AIR && blockAtPos !== BlockType.WATER && blockAtPos !== BlockType.TALL_GRASS) {
                item.velocity.set(0, 0, 0);
                item.onGround = true;
                item.position.y = Math.floor(nextPos.y - 0.1) + 1.15;
            } else {
                item.position.copy(nextPos);
            }
        }
        item.mesh.position.copy(item.position);
        item.mesh.rotation.y += delta * 3;
        item.mesh.position.y += Math.sin(Date.now() * 0.005) * 0.03;
    });
  }

  private generateChunk(x: number, z: number) {
    const chunk = new Chunk(x, 0, z, this.chunkMaterial, this.waterMaterial);
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const gx = x * CHUNK_SIZE + lx;
        const gz = z * CHUNK_SIZE + lz;
        const col = this.generator.getColumnData(gx, gz);
        for (let y = 0; y < CHUNK_HEIGHT; y++) {
          chunk.setBlock(lx, y, lz, this.generator.generateVoxel(gx, y, gz, col));
        }
      }
    }

    for (let lx = 2; lx < CHUNK_SIZE - 2; lx++) {
      for (let lz = 2; lz < CHUNK_SIZE - 2; lz++) {
        const gx = x * CHUNK_SIZE + lx;
        const gz = z * CHUNK_SIZE + lz;
        const col = this.generator.getColumnData(gx, gz);
        const currentBlock = chunk.getBlock(lx, col.height, lz);
        if (col.height > 30 && (currentBlock === BlockType.GRASS || currentBlock === BlockType.SAND)) {
          if (this.generator.shouldSpawnTree(gx, gz, col.biome)) {
            this.generateTree(chunk, lx, col.height + 1, lz, col.biome.name);
          }
        }
      }
    }

    this.chunks.set(this.getChunkKey(x, z), chunk);
    chunk.updateMesh(this);
    this.scene.add(chunk.mesh);
  }

  private generateTree(chunk: Chunk, x: number, y: number, z: number, biomeName: string) {
    let treeH = 4 + Math.floor(Math.random() * 3);
    let woodType = BlockType.WOOD;
    let leafType = BlockType.LEAVES;

    if (biomeName === 'Desert') {
        woodType = BlockType.PALM_WOOD;
        leafType = BlockType.PALM_LEAVES;
        treeH = 6 + Math.floor(Math.random() * 2);
    } else if (biomeName === 'Jungle') {
        woodType = BlockType.JUNGLE_WOOD;
        leafType = BlockType.JUNGLE_LEAVES;
        treeH = 10 + Math.floor(Math.random() * 8);
    } else if (biomeName === 'Savanna') {
        woodType = BlockType.ACACIA_WOOD;
        leafType = BlockType.ACACIA_LEAVES;
        treeH = 5 + Math.floor(Math.random() * 2);
    }

    for (let i = 0; i < treeH; i++) {
        if (y + i < CHUNK_HEIGHT) chunk.setBlock(x, y + i, z, woodType);
    }

    const radius = biomeName === 'Jungle' ? 3 : 2;
    for (let ly = -2; ly <= 2; ly++) {
        const r = (ly === 2) ? radius - 2 : (ly === 1) ? radius - 1 : radius;
        if (r < 0) continue;
        for (let ox = -r; ox <= r; ox++) {
            for (let oz = -r; oz <= r; oz++) {
                if (Math.abs(ox) === r && Math.abs(oz) === r && Math.random() > 0.6) continue;
                const bx = x + ox, by = y + treeH + ly - 1, bz = z + oz;
                if (bx >= 0 && bx < CHUNK_SIZE && bz >= 0 && bz < CHUNK_SIZE && by < CHUNK_HEIGHT) {
                    if (chunk.getBlock(bx, by, bz) === BlockType.AIR) {
                        chunk.setBlock(bx, by, bz, leafType);
                    }
                }
            }
        }
    }
  }

  checkCollection(playerPos: THREE.Vector3, onCollect: (type: BlockType) => void) {
    for (let i = this.droppedItems.length - 1; i >= 0; i--) {
      if (playerPos.distanceTo(this.droppedItems[i].position) < 1.6) {
        onCollect(this.droppedItems[i].type);
        this.scene.remove(this.droppedItems[i].mesh);
        this.droppedItems.splice(i, 1);
      }
    }
  }
}
