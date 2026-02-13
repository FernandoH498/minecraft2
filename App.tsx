
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls';
import { World } from './engine/World';
import { PlayerController } from './engine/PlayerController';
import { NetworkManager } from './engine/NetworkManager';
import { BlockType, InventoryItem, GameMode } from './types';
import HUD from './components/HUD';
import InventoryUI from './components/InventoryUI';
import PauseMenu from './components/PauseMenu';
import Chat from './components/Chat';

type Screen = 'main' | 'singleplayer_select' | 'multiplayer_select' | 'join_room' | 'playing';

const App: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<World | null>(null);
  const playerRef = useRef<PlayerController | null>(null);
  const controlsRef = useRef<PointerLockControls | null>(null);
  const networkRef = useRef<NetworkManager>(new NetworkManager());
  
  const [screen, setScreen] = useState<Screen>('main');
  const [uiMode, setUiMode] = useState<'none' | 'inventory' | 'crafting_table' | 'pause'>('none');
  const [gameMode, setGameMode] = useState<GameMode>(GameMode.SURVIVAL);
  const [isWorldReady, setIsWorldReady] = useState(false);
  const [isGameLoading, setIsGameLoading] = useState(false);
  const [showStartOverlay, setShowStartOverlay] = useState(false);
  
  const [roomCode, setRoomCode] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [isMultiplayer, setIsMultiplayer] = useState(false);

  const [inventory, setInventory] = useState<InventoryItem[]>(Array(36).fill(null).map(() => ({ id: BlockType.AIR, count: 0 })));
  const [activeSlot, setActiveSlot] = useState(0);
  const [breakProgress, setBreakProgress] = useState(0);
  const [playerPosition, setPlayerPosition] = useState({ x: 8.5, y: 120, z: 8.5 });

  const activeSlotRef = useRef(activeSlot);
  const inventoryRef = useRef(inventory);
  const isPlayingRef = useRef(false);
  const uiModeRef = useRef(uiMode);

  useEffect(() => { activeSlotRef.current = activeSlot; }, [activeSlot]);
  useEffect(() => { inventoryRef.current = inventory; }, [inventory]);
  useEffect(() => { uiModeRef.current = uiMode; }, [uiMode]);

  const quitGame = () => {
    isPlayingRef.current = false;
    setIsWorldReady(false);
    setShowStartOverlay(false);
    setUiMode('none');
    setScreen('main');
    setIsMultiplayer(false);
    setRoomCode('');
    if (containerRef.current) containerRef.current.innerHTML = '';
    networkRef.current.disconnect();
  };

  const handleCreateRoom = async () => {
    setIsGameLoading(true);
    try {
      const code = await networkRef.current.createRoom();
      const seed = Math.random().toString(36).substring(7);
      networkRef.current.worldSeed = seed;
      setRoomCode(code);
      setIsMultiplayer(true);
      initializeGame(seed, GameMode.SURVIVAL);
    } catch (e) {
      alert("Erro ao criar sala.");
      setIsGameLoading(false);
    }
  };

  const handleJoinRoom = async (specificCode?: string) => {
    const codeToJoin = specificCode || inputCode;
    if (!codeToJoin) return;
    setIsGameLoading(true);
    try {
      networkRef.current.onInitReceived = (data) => {
        setRoomCode(codeToJoin.toUpperCase());
        setIsMultiplayer(true);
        initializeGame(data.seed, GameMode.SURVIVAL);
        setIsGameLoading(false);
      };
      await networkRef.current.joinRoom(codeToJoin);
    } catch (e) {
      if (!specificCode) alert("Sala não encontrada.");
      setIsGameLoading(false);
      throw e;
    }
  };

  const enterGlobalServer = async () => {
      const globalId = "GLOBAL-SERVER";
      setIsGameLoading(true);
      try {
          networkRef.current.worldSeed = "MC2-GLOBAL-SEED-V1";
          const code = await networkRef.current.createRoom(globalId);
          setRoomCode("GLOBAL");
          setIsMultiplayer(true);
          initializeGame(networkRef.current.worldSeed, GameMode.SURVIVAL);
      } catch (err: any) {
          if (err.message === "ALREADY_HOSTED") {
              try {
                  await handleJoinRoom(globalId);
              } catch (joinErr) {
                  alert("Servidor Global instável. Tente novamente.");
                  setIsGameLoading(false);
              }
          } else {
              alert("Erro de rede.");
              setIsGameLoading(false);
          }
      }
  };

  useEffect(() => {
    const net = networkRef.current;
    net.onBlockUpdate = (x, y, z, t) => worldRef.current?.setBlock(x, y, z, t);
    net.onPositionUpdate = (id, pos, rot) => worldRef.current?.entityManager.updateRemotePlayer(id, pos, rot);
    net.onPeerLeave = (id) => worldRef.current?.entityManager.removeRemotePlayer(id);
    return () => net.disconnect();
  }, []);

  const initializeGame = (seed: string, mode: GameMode = GameMode.SURVIVAL) => {
    if (!containerRef.current) return;
    setGameMode(mode);
    setScreen('playing');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(renderer.domElement);

    const world = new World(scene);
    world.setSeed(seed);
    world.forceGenerateSpawn(); 

    const player = new PlayerController(camera, world);
    const controls = new PointerLockControls(camera, renderer.domElement);
    
    player.findSafeSpawn();
    worldRef.current = world; 
    playerRef.current = player; 
    controlsRef.current = controls;

    if (mode === GameMode.CREATIVE) {
        setInventory(prev => {
            const n = [...prev];
            [BlockType.GRASS, BlockType.STONE, BlockType.WOOD, BlockType.PLANKS, 
             BlockType.CRAFTING_TABLE, BlockType.DIRT, BlockType.DIAMOND_PICKAXE, 
             BlockType.SAND, BlockType.IRON].forEach((type, i) => n[i] = { id: type, count: 64 });
            return n;
        });
    }

    player.onSlotChange = (delta) => setActiveSlot(p => { let n = p + delta; return n < 0 ? 8 : (n > 8 ? 0 : n); });
    player.onOpenCraftingTable = () => { if (gameMode !== GameMode.CREATIVE) { setUiMode('crafting_table'); controls.unlock(); } };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isPlayingRef.current) return;
      if (e.code === 'KeyE') {
        if (uiModeRef.current === 'none') { setUiMode('inventory'); controls.unlock(); }
        else { controls.lock(); setUiMode('none'); }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    controls.addEventListener('lock', () => { setUiMode('none'); if(playerRef.current) playerRef.current.isLocked = true; });
    controls.addEventListener('unlock', () => { if (uiModeRef.current === 'none') setUiMode('pause'); if(playerRef.current) playerRef.current.isLocked = false; });

    let lastTime = performance.now();
    let networkTick = 0;

    const animate = () => {
      if (!isPlayingRef.current) return;
      requestAnimationFrame(animate);
      const delta = Math.min((performance.now() - lastTime) / 1000, 0.1);
      lastTime = performance.now();

      if (world && player) {
        world.update(player.position, delta, 6);
        const currentItem = inventoryRef.current[activeSlotRef.current];
        player.equippedTool = currentItem?.count > 0 ? currentItem.id : BlockType.AIR;
        player.selectedBlock = player.equippedTool;

        player.update(delta, (type) => {
          if (mode === GameMode.CREATIVE) return;
          setInventory(prev => {
            const n = [...prev];
            const s = n.find(i => i.id === type && i.count < 64);
            if (s) { s.count++; return n; }
            const e = n.findIndex(i => i.id === BlockType.AIR);
            if (e !== -1) { n[e] = { id: type, count: 1 }; return n; }
            return prev;
          });
        });

        if (controls.isLocked) {
          if (player.hasPlacedBlockThisFrame && player.lastPlacedPos) {
            networkRef.current.broadcast({ type: 'block', data: { x: player.lastPlacedPos.x, y: player.lastPlacedPos.y, z: player.lastPlacedPos.z, t: player.selectedBlock } });
            if (mode !== GameMode.CREATIVE) setInventory(prev => { const n = [...prev]; if (n[activeSlotRef.current]?.count > 0) n[activeSlotRef.current].count--; if (n[activeSlotRef.current].count <= 0) n[activeSlotRef.current] = { id: BlockType.AIR, count: 0 }; return n; });
            player.hasPlacedBlockThisFrame = false;
          }

          networkTick += delta;
          if (networkTick > 0.05) {
            networkRef.current.broadcast({ type: 'pos', data: { p: [player.position.x, player.position.y, player.position.z], r: player.camera.rotation.y } });
            networkTick = 0;
          }
          setBreakProgress(player.currentBreakPercentage);
          setPlayerPosition({ x: player.position.x, y: player.position.y, z: player.position.z });
        }
      }
      renderer.render(scene, camera);
    };

    isPlayingRef.current = true;
    animate();
    setTimeout(() => { setIsGameLoading(false); setIsWorldReady(true); setShowStartOverlay(true); }, 500);
  };

  return (
    <div className="relative w-full h-full bg-[#1a1a1a] overflow-hidden" onContextMenu={e => e.preventDefault()}>
      <div ref={containerRef} id="canvas-container" className="absolute inset-0" />
      
      {screen === 'playing' && isWorldReady && (
        <>
          <HUD inventory={inventory.slice(0, 9)} activeSlot={activeSlot} health={100} hunger={100} breakProgress={breakProgress} position={playerPosition} creative={gameMode === GameMode.CREATIVE} />
          {isMultiplayer && <div className="absolute top-4 right-4 bg-black/60 border-2 border-white/20 p-2 minecraft-font text-[10px] text-yellow-400 z-50">SALA: {roomCode}</div>}
          {(uiMode === 'inventory' || uiMode === 'crafting_table') && <InventoryUI inventory={inventory} setInventory={setInventory} isCraftingTable={uiMode === 'crafting_table'} onClose={() => { setUiMode('none'); controlsRef.current?.lock(); }} />}
        </>
      )}

      {showStartOverlay && (
        <div className="absolute inset-0 z-[2000] flex items-center justify-center bg-black/40 backdrop-blur-sm">
           <button onClick={() => { setShowStartOverlay(false); controlsRef.current?.lock(); }} className="mc-btn px-12 py-6 text-white minecraft-font text-2xl animate-bounce uppercase">Entrar no Mundo</button>
        </div>
      )}

      {uiMode === 'pause' && <PauseMenu onResume={() => controlsRef.current?.lock()} onQuit={quitGame} onOptions={() => {}} />}

      {screen === 'main' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-[500] bg-minecraft-dirt">
           <div className="absolute inset-0 bg-black/50"></div>
           <h1 className="minecraft-logo z-10 mb-20">MINECRAFT 2</h1>
           <div className="flex flex-col gap-4 w-96 z-10">
               <button onClick={() => setScreen('singleplayer_select')} className="w-full py-5 mc-btn text-white minecraft-font text-lg uppercase">Um Jogador</button>
               <button onClick={() => setScreen('multiplayer_select')} className="w-full py-5 mc-btn text-white minecraft-font text-lg uppercase">Multijogador</button>
               <button onClick={() => initializeGame('creative-' + Math.random(), GameMode.CREATIVE)} className="w-full py-5 mc-btn text-yellow-400 minecraft-font text-lg uppercase">Mundo Criativo</button>
           </div>
        </div>
      )}

      {screen === 'multiplayer_select' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-[500] bg-minecraft-dirt">
           <div className="bg-[#c6c6c6] p-8 border-4 border-white shadow-2xl flex flex-col gap-4 w-[500px] z-10">
              <h2 className="minecraft-font text-gray-800 text-center text-xl uppercase mb-4">Multijogador</h2>
              <button onClick={enterGlobalServer} className="w-full py-4 mc-btn bg-[#d4af37] text-white minecraft-font text-sm uppercase flex items-center justify-center gap-2">
                 <i className="fa-solid fa-globe"></i> Servidor Global
              </button>
              <div className="h-0.5 bg-black/10 w-full my-2"></div>
              <button onClick={handleCreateRoom} className="w-full py-4 mc-btn text-white minecraft-font text-sm uppercase">Criar Sala Privada</button>
              <button onClick={() => setScreen('join_room')} className="w-full py-4 mc-btn text-white minecraft-font text-sm uppercase">Entrar com Código</button>
              <button onClick={() => setScreen('main')} className="w-full py-4 mc-btn bg-[#a1a1a1] text-white minecraft-font text-sm uppercase mt-4">Voltar</button>
           </div>
        </div>
      )}

      {screen === 'join_room' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-[500] bg-minecraft-dirt">
           <div className="bg-[#c6c6c6] p-8 border-4 border-white shadow-2xl flex flex-col gap-4 w-[500px] z-10">
              <h2 className="minecraft-font text-gray-800 text-center text-xl uppercase mb-4">Entrar na Sala</h2>
              <input type="text" maxLength={6} value={inputCode} onChange={e => setInputCode(e.target.value.toUpperCase())} placeholder="CÓDIGO" className="mc-input text-center" />
              <button onClick={() => handleJoinRoom()} className="w-full py-4 mc-btn text-white minecraft-font text-sm uppercase">Conectar</button>
              <button onClick={() => setScreen('multiplayer_select')} className="w-full py-4 mc-btn bg-[#a1a1a1] text-white minecraft-font text-sm uppercase mt-4">Voltar</button>
           </div>
        </div>
      )}

      {isGameLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-[1500] bg-black">
              <div className="w-80 h-4 bg-black/50 border-2 border-white/20 p-1 mb-6">
                  <div className="h-full bg-blue-500 animate-progress"></div>
              </div>
              <p className="minecraft-font text-white text-[10px] animate-pulse uppercase text-center">Iniciando Rede e Mundo...</p>
          </div>
      )}
    </div>
  );
};

export default App;
