
import { Peer, DataConnection } from 'peerjs';
import * as THREE from 'three';
import { BlockType } from '../types';

export interface NetworkPacket {
  type: 'pos' | 'block' | 'chat' | 'init';
  id?: string;
  data: any;
}

export class NetworkManager {
  private peer: Peer | null = null;
  private connections: Map<string, DataConnection> = new Map();
  public onPeerJoin?: (id: string) => void;
  public onPeerLeave?: (id: string) => void;
  public onPositionUpdate?: (id: string, pos: THREE.Vector3, rot: number) => void;
  public onBlockUpdate?: (x: number, y: number, z: number, type: BlockType) => void;
  public onInitReceived?: (data: { seed: string }) => void;
  
  public myId: string = '';
  public isHost: boolean = false;
  public worldSeed: string = '';
  public maxPlayers: number = 10;

  constructor() {}

  public createRoom(customId?: string): Promise<string> {
    const roomId = customId || Math.random().toString(36).substring(2, 8).toUpperCase();
    const peerId = `MC2-${roomId}`;
    
    return new Promise((resolve, reject) => {
      this.peer = new Peer(peerId);
      this.isHost = true;
      
      this.peer.on('open', (id) => {
        this.myId = id;
        resolve(id.replace('MC2-', ''));
      });

      this.peer.on('error', (err: any) => {
          if (err.type === 'id-taken' && customId) {
            reject(new Error("ALREADY_HOSTED"));
          } else {
            console.error("PeerJS Error:", err);
            reject(err);
          }
      });

      this.peer.on('connection', (conn) => {
        if (this.connections.size >= this.maxPlayers) {
            conn.on('open', () => {
                conn.send({ type: 'chat', data: { message: "Servidor Cheio" } });
                setTimeout(() => conn.close(), 500);
            });
            return;
        }
        this.setupConnection(conn);
        conn.on('open', () => {
          console.log("Peer conectado:", conn.peer);
          conn.send({
            type: 'init',
            data: { seed: this.worldSeed }
          });
          if (this.onPeerJoin) this.onPeerJoin(conn.peer);
        });
      });
    });
  }

  public joinRoom(roomId: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const targetId = `MC2-${roomId.toUpperCase()}`;
      this.peer = new Peer();
      this.isHost = false;
      
      this.peer.on('open', (id) => {
        this.myId = id;
        const conn = this.peer!.connect(targetId);
        this.setupConnection(conn);
        
        conn.on('open', () => resolve(id));
        conn.on('error', (err) => reject(err));
        
        setTimeout(() => {
            if (this.connections.size === 0) reject(new Error("TIMEOUT"));
        }, 8000);
      });
    });
  }

  private setupConnection(conn: DataConnection) {
    this.connections.set(conn.peer, conn);

    conn.on('data', (data: any) => {
      const packet = data as NetworkPacket;
      switch (packet.type) {
        case 'init':
          if (this.onInitReceived) this.onInitReceived(packet.data);
          break;
        case 'pos':
          if (this.onPositionUpdate) {
            this.onPositionUpdate(conn.peer, new THREE.Vector3(...packet.data.p), packet.data.r);
          }
          if (this.isHost) this.broadcast(packet, conn.peer);
          break;
        case 'block':
          if (this.onBlockUpdate) {
            this.onBlockUpdate(packet.data.x, packet.data.y, packet.data.z, packet.data.t);
          }
          if (this.isHost) this.broadcast(packet, conn.peer);
          break;
      }
    });

    conn.on('close', () => {
      this.connections.delete(conn.peer);
      if (this.onPeerLeave) this.onPeerLeave(conn.peer);
    });
  }

  public broadcast(packet: NetworkPacket, excludeId?: string) {
    this.connections.forEach((conn, id) => {
      if (id !== excludeId && conn.open) {
        conn.send(packet);
      }
    });
  }

  public disconnect() {
    this.connections.forEach(conn => conn.close());
    this.connections.clear();
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
  }
}
