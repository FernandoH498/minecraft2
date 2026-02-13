
import * as THREE from 'three';
import { EntityType, GameEntity, BlockType } from '../types';

export class EntityManager {
  public entities: GameEntity[] = [];
  public remotePlayers: Map<string, THREE.Group> = new Map();
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public updateRemotePlayer(id: string, position: THREE.Vector3, rotation: number) {
    let mesh = this.remotePlayers.get(id);
    if (!mesh) {
      mesh = new THREE.Group();
      this.buildRemotePlayer(mesh);
      this.scene.add(mesh);
      this.remotePlayers.set(id, mesh);
    }
    mesh.position.lerp(position, 0.4);
    mesh.rotation.y = rotation;
    
    const swing = Math.sin(Date.now() * 0.01) * 0.5;
    const kids = mesh.children;
    for (let i = kids.length - 4; i < kids.length; i++) {
        if (kids[i]) kids[i].rotation.x = (i % 2 === 0) ? swing : -swing;
    }
  }

  public removeRemotePlayer(id: string) {
    const mesh = this.remotePlayers.get(id);
    if (mesh) {
      this.scene.remove(mesh);
      this.remotePlayers.delete(id);
    }
  }

  private buildRemotePlayer(group: THREE.Group) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.25), new THREE.MeshLambertMaterial({ color: 0x00a8a8 }));
    body.position.y = 0.75; body.castShadow = true; group.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshLambertMaterial({ color: 0xffdbac }));
    head.position.y = 1.3; head.castShadow = true; group.add(head);
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.15, 0.42), new THREE.MeshLambertMaterial({ color: 0x3d2b1f }));
    hair.position.y = 1.45; group.add(hair);
    this.addLegs(group, 0x3d4182, 0.5, 0.2, 0.1, 0.05);
  }

  spawnEntity(type: EntityType, x: number, y: number, z: number) {
    const group = new THREE.Group();
    switch (type) {
        case EntityType.VILLAGER: this.buildVillager(group); break;
        case EntityType.PIG: this.buildPig(group); break;
        case EntityType.COW: this.buildCow(group); break;
        case EntityType.SHEEP: this.buildSheep(group); break;
        case EntityType.CHICKEN: this.buildChicken(group); break;
        case EntityType.ELEPHANT: this.buildElephant(group); break;
        case EntityType.LION: this.buildLion(group); break;
        case EntityType.MONKEY: this.buildMonkey(group); break;
    }

    group.position.set(x, y, z);
    this.scene.add(group);
    this.entities.push({
      id: Math.random().toString(36),
      type,
      position: new THREE.Vector3(x, y, z),
      velocity: new THREE.Vector3(0, 0, 0),
      mesh: group,
      health: type === EntityType.CHICKEN ? 4 : 10,
      wanderTarget: null
    });
  }

  private buildChicken(group: THREE.Group) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.4), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    body.position.y = 0.3; group.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 0.2), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    head.position.set(0, 0.5, 0.2); group.add(head);
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.1), new THREE.MeshLambertMaterial({ color: 0xffa500 }));
    beak.position.set(0, 0.5, 0.3); group.add(beak);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.1), new THREE.MeshLambertMaterial({ color: 0xff0000 }));
    crest.position.set(0, 0.65, 0.2); group.add(crest);
    this.addLegs(group, 0xffa500, 0.2, 0.05, 0.05, 0.05);
  }

  private buildVillager(group: THREE.Group) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.7, 0.4), new THREE.MeshLambertMaterial({ color: 0x8b4513 }));
    body.position.y = 0.6; group.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, 0.35), new THREE.MeshLambertMaterial({ color: 0xffdbac }));
    head.position.y = 1.15; group.add(head);
    const arms = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.25), new THREE.MeshLambertMaterial({ color: 0x5d4037 }));
    arms.position.set(0, 0.7, 0.15); group.add(arms);
    this.addLegs(group, 0x3d2b1f, 0.4, 0.18, 0.1, 0.1);
  }

  private addLegs(group: THREE.Group, color: number, height: number, width: number, sx: number, sz: number) {
    const geo = new THREE.BoxGeometry(width, height, width);
    const mat = new THREE.MeshLambertMaterial({ color });
    [[sx, height/2, sz], [-sx, height/2, sz], [sx, height/2, -sz], [-sx, height/2, -sz]].forEach(pos => {
        const leg = new THREE.Mesh(geo, mat); leg.position.set(pos[0], pos[1], pos[2]); group.add(leg);
    });
  }

  private buildPig(group: THREE.Group) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 1.0), new THREE.MeshLambertMaterial({ color: 0xffc0cb }));
    body.position.y = 0.65; group.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshLambertMaterial({ color: 0xffc0cb }));
    head.position.set(0, 0.85, 0.6); group.add(head);
    this.addLegs(group, 0xffc0cb, 0.4, 0.2, 0.15, 0.3);
  }

  private buildCow(group: THREE.Group) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 1.2), new THREE.MeshLambertMaterial({ color: 0x4b3621 }));
    body.position.y = 0.85; group.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.45), new THREE.MeshLambertMaterial({ color: 0x4b3621 }));
    head.position.set(0, 1.2, 0.75); group.add(head);
    this.addLegs(group, 0x4b3621, 0.5, 0.22, 0.25, 0.4);
  }

  private buildSheep(group: THREE.Group) {
    const wool = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 1.0), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    wool.position.y = 0.75; group.add(wool);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 0.35), new THREE.MeshLambertMaterial({ color: 0xffdbac }));
    head.position.set(0, 0.95, 0.6); group.add(head);
    this.addLegs(group, 0xffdbac, 0.45, 0.2, 0.2, 0.35);
  }

  private buildElephant(group: THREE.Group) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 2.2), new THREE.MeshLambertMaterial({ color: 0x808080 }));
    body.position.y = 1.1; group.add(body);
    this.addLegs(group, 0x696969, 0.8, 0.4, 0.4, 0.8);
  }

  private buildLion(group: THREE.Group) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 1.3), new THREE.MeshLambertMaterial({ color: 0xc5b358 }));
    body.position.y = 0.7; group.add(body);
    this.addLegs(group, 0xc5b358, 0.5, 0.2, 0.25, 0.5);
  }

  private buildMonkey(group: THREE.Group) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.7, 0.4), new THREE.MeshLambertMaterial({ color: 0x5d4037 }));
    body.position.y = 0.6; group.add(body);
    this.addLegs(group, 0x5d4037, 0.4, 0.15, 0.1, 0.1);
  }

  public hitEntity(entityId: string, damage: number, world: any) {
      const idx = this.entities.findIndex(e => e.id === entityId);
      if (idx === -1) return;
      const entity = this.entities[idx];
      entity.health -= damage;
      entity.velocity.y = 4; // Knockback visual
      
      if (entity.health <= 0) {
          world.dropItem(entity.position.x, entity.position.y + 0.5, entity.position.z, BlockType.RAW_MEAT);
          if (entity.type === EntityType.SHEEP) world.dropItem(entity.position.x, entity.position.y + 1, entity.position.z, BlockType.CLOUD);
          this.scene.remove(entity.mesh);
          this.entities.splice(idx, 1);
      }
  }

  update(delta: number, world: any) {
    const time = Date.now() * 0.008;
    this.entities.forEach(entity => {
      if (!entity.wanderTarget || entity.position.distanceTo(entity.wanderTarget) < 4.0) {
        entity.wanderTarget = new THREE.Vector3(entity.position.x + (Math.random()-0.5)*40, entity.position.y, entity.position.z + (Math.random()-0.5)*40);
      }
      const dir = entity.wanderTarget.clone().sub(entity.position).normalize();
      dir.y = 0;
      const speed = entity.type === EntityType.LION ? 3.8 : 1.8;
      entity.velocity.x = dir.x * speed;
      entity.velocity.z = dir.z * speed;
      entity.velocity.y -= 18 * delta;

      const nextPos = entity.position.clone().add(entity.velocity.clone().multiplyScalar(delta));
      const isBlocked = world.getBlock(nextPos.x, nextPos.y, nextPos.z) !== BlockType.AIR;
      if (!isBlocked) entity.position.copy(nextPos);
      else if (entity.velocity.length() > 0.1) entity.velocity.y = 7.2;

      entity.mesh.position.copy(entity.position);
      entity.mesh.rotation.y = THREE.MathUtils.lerp(entity.mesh.rotation.y, Math.atan2(dir.x, dir.z), delta * 4);
      const swing = Math.sin(time) * 0.5;
      entity.mesh.children.forEach((c, i) => { if(i >= entity.mesh.children.length - 4) c.rotation.x = (i % 2 === 0) ? swing : -swing; });
    });
  }
}
