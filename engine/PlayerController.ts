
import * as THREE from 'three';
import { World } from './World';
import { BlockType } from '../types';
import { BLOCK_DURABILITY, CHUNK_HEIGHT, TOOL_SPEED_MULTIPLIER } from '../constants';

export class PlayerController {
  public camera: THREE.PerspectiveCamera;
  private world: World;
  public velocity = new THREE.Vector3(0, 0, 0);
  public position = new THREE.Vector3(8.5, 100, 8.5);
  private keys: Record<string, boolean> = {};
  private raycaster = new THREE.Raycaster();
  
  public isLocked = false;
  public selectedBlock: BlockType = BlockType.AIR;
  public equippedTool: BlockType = BlockType.AIR;
  public hasPlacedBlockThisFrame = false;
  public lastPlacedPos: THREE.Vector3 | null = null;
  
  private radius = 0.3; 
  private height = 1.8;
  private eyeHeight = 1.6; 
  private jumpImpulse = 8.5;
  private gravity = 22.0;
  private walkSpeed = 4.5;
  
  private breakingBlock: { x: number, y: number, z: number, progress: number, type: BlockType } | null = null;
  private selectionIndicator: THREE.LineSegments;
  private breakingIndicator: THREE.Mesh;
  public currentBreakPercentage = 0;

  public playerModel: THREE.Group;
  private viewArm: THREE.Group;
  public perspectiveMode: number = 0; 
  public onSlotChange?: (delta: number) => void;
  public onOpenCraftingTable?: () => void;

  constructor(camera: THREE.PerspectiveCamera, world: World) {
    this.camera = camera;
    this.world = world;
    this.setupEvents();

    const boxGeo = new THREE.BoxGeometry(1.01, 1.01, 1.01);
    const edges = new THREE.EdgesGeometry(boxGeo);
    this.selectionIndicator = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xffffff, linewidth: 2 }));
    this.world.scene.add(this.selectionIndicator);

    const breakGeo = new THREE.BoxGeometry(1.02, 1.02, 1.02);
    this.breakingIndicator = new THREE.Mesh(breakGeo, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, wireframe: true }));
    this.breakingIndicator.visible = false;
    this.world.scene.add(this.breakingIndicator);

    this.playerModel = new THREE.Group();
    this.buildPlayerModel(this.playerModel);
    this.world.scene.add(this.playerModel);

    this.viewArm = new THREE.Group();
    this.buildViewArm(this.viewArm);
    this.camera.add(this.viewArm);
  }

  private buildPlayerModel(group: THREE.Group) {
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xffdbac });
    const shirtMat = new THREE.MeshLambertMaterial({ color: 0x00a8a8 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.25), shirtMat);
    body.position.y = 0.75; group.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), skinMat);
    head.position.y = 1.3; group.add(head);
  }

  private buildViewArm(group: THREE.Group) {
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xffdbac });
    const shirtMat = new THREE.MeshLambertMaterial({ color: 0x00a8a8 });
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.5), shirtMat);
    sleeve.position.set(0, 0, -0.25); group.add(sleeve);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.4), skinMat);
    forearm.position.set(0, 0, -0.65); group.add(forearm);
    group.position.set(0.6, -0.45, -0.4); 
    group.rotation.x = -0.1;
  }

  private setupEvents() {
    window.addEventListener('keydown', (e) => { 
        this.keys[e.code] = true; 
        if (e.code === 'KeyP') this.perspectiveMode = (this.perspectiveMode + 1) % 3;
        if (e.code === 'Space' && this.onGround() && !this.isInWater()) this.velocity.y = this.jumpImpulse;
    });
    window.addEventListener('keyup', (e) => this.keys[e.code] = false);
    window.addEventListener('mousedown', (e) => { 
        if (!this.isLocked) return; 
        if(e.button === 0) {
            this.keys['Mouse0'] = true; 
            this.handleAttack();
        }
        if(e.button === 2) this.handleInteraction(true); 
    });
    window.addEventListener('mouseup', (e) => { if(e.button === 0) this.keys['Mouse0'] = false; });
    window.addEventListener('wheel', (e) => { if (this.isLocked && this.onSlotChange) this.onSlotChange(e.deltaY > 0 ? 1 : -1); });
  }

  private handleAttack() {
    const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    this.raycaster.set(this.position, direction);
    this.raycaster.far = 4.0;
    // Checar entidades primeiro
    const mobs = this.world.entityManager.entities.map(e => e.mesh);
    const entityIntersects = this.raycaster.intersectObjects(mobs, true);
    if (entityIntersects.length > 0) {
        const hitMesh = entityIntersects[0].object;
        let root = hitMesh;
        while(root.parent && !(root.parent instanceof THREE.Scene) && !root.userData.id) {
            root = root.parent;
        }
        const entity = this.world.entityManager.entities.find(e => e.mesh === root);
        if (entity) {
            this.world.entityManager.hitEntity(entity.id, 2, this.world);
        }
    }
  }

  public findSafeSpawn() {
    for (let y = CHUNK_HEIGHT - 1; y > 0; y--) {
        if (this.world.getBlock(8, y, 8) !== BlockType.AIR) {
            this.position.set(8.5, y + this.height + 1, 8.5);
            break;
        }
    }
    this.camera.position.copy(this.position);
  }

  private isInWater(): boolean {
    const headBlock = this.world.getBlock(this.position.x, this.position.y, this.position.z);
    const feetBlock = this.world.getBlock(this.position.x, this.position.y - this.eyeHeight + 0.2, this.position.z);
    return headBlock === BlockType.WATER || feetBlock === BlockType.WATER;
  }

  private handleInteraction(place: boolean) {
    const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    this.raycaster.set(this.position, direction);
    this.raycaster.far = 5.0;
    const intersects = this.raycaster.intersectObjects(Array.from(this.world.chunks.values()).map(c => c.mesh));
    if (intersects.length > 0) {
      const intersect = intersects[0];
      const pos = intersect.point.clone().sub(intersect.face!.normal.clone().multiplyScalar(0.1));
      const bx = Math.floor(pos.x), by = Math.floor(pos.y), bz = Math.floor(pos.z);

      if (place) {
          if (this.world.getBlock(bx, by, bz) === BlockType.CRAFTING_TABLE) { 
              this.onOpenCraftingTable?.(); 
              return; 
          }
          if (this.equippedTool !== BlockType.AIR && this.equippedTool < 100) { 
              const normal = intersect.face!.normal.clone();
              const placePos = intersect.point.clone().add(normal.multiplyScalar(0.5));
              const px = Math.floor(placePos.x), py = Math.floor(placePos.y), pz = Math.floor(placePos.z);
              
              const playerBox = {
                  minX: this.position.x - this.radius, maxX: this.position.x + this.radius,
                  minY: this.position.y - this.eyeHeight, maxY: this.position.y - this.eyeHeight + this.height,
                  minZ: this.position.z - this.radius, maxZ: this.position.z + this.radius
              };

              const isInsidePlayer = px >= Math.floor(playerBox.minX) && px <= Math.floor(playerBox.maxX) &&
                                     py >= Math.floor(playerBox.minY) && py <= Math.floor(playerBox.maxY) &&
                                     pz >= Math.floor(playerBox.minZ) && pz <= Math.floor(playerBox.maxZ);

              if (!isInsidePlayer) {
                  this.world.setBlock(px, py, pz, this.equippedTool);
                  this.lastPlacedPos = new THREE.Vector3(px, py, pz);
                  this.hasPlacedBlockThisFrame = true;
                  this.selectedBlock = this.equippedTool; 
              }
          }
      }
    }
  }

  private isColliding(pos: THREE.Vector3): boolean {
    const minX = Math.floor(pos.x - this.radius);
    const maxX = Math.floor(pos.x + this.radius);
    const minY = Math.floor(pos.y - this.eyeHeight);
    const maxY = Math.floor(pos.y - this.eyeHeight + this.height);
    const minZ = Math.floor(pos.z - this.radius);
    const maxZ = Math.floor(pos.z + this.radius);

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          const block = this.world.getBlock(x, y, z);
          if (block !== BlockType.AIR && block !== BlockType.WATER && block !== BlockType.TALL_GRASS) return true;
        }
      }
    }
    return false;
  }

  private onGround(): boolean {
    const feetY = this.position.y - this.eyeHeight - 0.05;
    const minX = Math.floor(this.position.x - this.radius);
    const maxX = Math.floor(this.position.x + this.radius);
    const minZ = Math.floor(this.position.z - this.radius);
    const maxZ = Math.floor(this.position.z + this.radius);
    const y = Math.floor(feetY);

    for (let x = minX; x <= maxX; x++) {
      for (let z = minZ; z <= maxZ; z++) {
        const block = this.world.getBlock(x, y, z);
        if (block !== BlockType.AIR && block !== BlockType.WATER && block !== BlockType.TALL_GRASS) return true;
      }
    }
    return false;
  }

  update(delta: number, onCollect: (type: BlockType) => void) {
    if (this.isLocked) {
      const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
      this.raycaster.set(this.position, direction);
      this.raycaster.far = 5.0;
      const chunkMeshes = Array.from(this.world.chunks.values()).map(c => c.mesh);
      const intersects = this.raycaster.intersectObjects(chunkMeshes);

      if (intersects.length > 0) {
        const intersect = intersects[0];
        const pos = intersect.point.clone().sub(intersect.face!.normal.clone().multiplyScalar(0.1));
        const bx = Math.floor(pos.x), by = Math.floor(pos.y), bz = Math.floor(pos.z);
        this.selectionIndicator.position.set(bx + 0.5, by + 0.5, bz + 0.5);
        this.selectionIndicator.visible = true;

        if (this.keys['Mouse0']) {
          const type = this.world.getBlock(bx, by, bz);
          if (type !== BlockType.AIR && type !== BlockType.WATER) {
              if (!this.breakingBlock || this.breakingBlock.x !== bx || this.breakingBlock.y !== by || this.breakingBlock.z !== bz) {
                  this.breakingBlock = { x: bx, y: by, z: bz, progress: 0, type };
                  this.breakingIndicator.position.set(bx + 0.5, by + 0.5, bz + 0.5);
              }
              const speedMult = TOOL_SPEED_MULTIPLIER[this.equippedTool] || 1.0;
              this.breakingBlock.progress += delta * speedMult;
              const dur = BLOCK_DURABILITY[type] || 1.0;
              this.currentBreakPercentage = (this.breakingBlock.progress / dur) * 100;
              this.breakingIndicator.visible = true;
              const scale = 1 + (this.currentBreakPercentage / 100) * 0.05;
              this.breakingIndicator.scale.set(scale, scale, scale);

              if (this.breakingBlock.progress >= dur) {
                  this.world.dropItem(bx + 0.5, by + 0.5, bz + 0.5, type);
                  this.world.setBlock(bx, by, bz, BlockType.AIR);
                  this.breakingBlock = null;
                  this.breakingIndicator.visible = false;
              }
          }
        } else { this.breakingBlock = null; this.currentBreakPercentage = 0; this.breakingIndicator.visible = false; }
      } else { this.selectionIndicator.visible = false; this.currentBreakPercentage = 0; this.breakingIndicator.visible = false; }

      const inWater = this.isInWater();
      const speed = (this.keys['ShiftLeft'] && !inWater ? this.walkSpeed * 1.65 : (inWater ? this.walkSpeed * 0.5 : this.walkSpeed));
      const moveDir = new THREE.Vector3((this.keys['KeyD']?1:0)-(this.keys['KeyA']?1:0), 0, (this.keys['KeyS']?1:0)-(this.keys['KeyW']?1:0)).applyQuaternion(this.camera.quaternion);
      moveDir.y = 0; if (moveDir.length() > 0) moveDir.normalize();
      this.velocity.x = moveDir.x * speed;
      this.velocity.z = moveDir.z * speed;
      const onGround = this.onGround();
      if (inWater) {
          this.velocity.y -= this.gravity * 0.15 * delta; 
          if (this.keys['Space']) this.velocity.y = 4.0;
          if (this.keys['ShiftLeft']) this.velocity.y = -4.0;
          this.velocity.y *= 0.95; this.velocity.x *= 0.8; this.velocity.z *= 0.8;
      } else {
          if (!onGround) this.velocity.y -= this.gravity * delta;
          else if (this.velocity.y < 0) this.velocity.y = 0;
      }
      const nextX = this.position.clone().add(new THREE.Vector3(this.velocity.x * delta, 0, 0));
      if (!this.isColliding(nextX)) this.position.x = nextX.x;
      const nextY = this.position.clone().add(new THREE.Vector3(0, this.velocity.y * delta, 0));
      if (!this.isColliding(nextY)) this.position.y = nextY.y; else this.velocity.y = 0;
      const nextZ = this.position.clone().add(new THREE.Vector3(0, 0, this.velocity.z * delta));
      if (!this.isColliding(nextZ)) this.position.z = nextZ.z;
      this.camera.position.copy(this.position);
    }
    this.playerModel.position.set(this.position.x, this.position.y - this.eyeHeight, this.position.z);
    this.playerModel.rotation.y = this.camera.rotation.y;
    this.playerModel.visible = this.perspectiveMode !== 0;
    this.viewArm.visible = this.perspectiveMode === 0;
    this.world.checkCollection(this.position, onCollect);
  }
}
