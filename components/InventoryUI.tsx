
import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { InventoryItem, BlockType, GameMode } from '../types';
import { BLOCK_COLORS, BLOCK_NAMES } from '../constants';
import { CraftingManager } from '../engine/CraftingManager';

interface InventoryUIProps {
  inventory: InventoryItem[];
  setInventory: React.Dispatch<React.SetStateAction<InventoryItem[]>>;
  isCraftingTable?: boolean;
  onClose: () => void;
}

const InventoryUI: React.FC<InventoryUIProps> = ({ inventory, setInventory, isCraftingTable = false, onClose }) => {
  const [heldItem, setHeldItem] = useState<InventoryItem | null>(null);
  const [craftingGrid, setCraftingGrid] = useState<(InventoryItem | null)[]>(
    Array(isCraftingTable ? 9 : 4).fill(null)
  );
  const [craftingResult, setCraftingResult] = useState<InventoryItem | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => setMousePos({ x: e.clientX, y: e.clientY });
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const gridIds = craftingGrid.map(i => i ? i.id : null);
    const result = CraftingManager.checkRecipe(gridIds, isCraftingTable ? 3 : 2);
    setCraftingResult(result);
  }, [craftingGrid, isCraftingTable]);

  // Preview 3D do Player
  useEffect(() => {
    if (!previewRef.current) return;
    const width = 120, height = 180;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 10);
    camera.position.set(0, 0.8, 3.5);
    camera.lookAt(0, 0.8, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    previewRef.current.appendChild(renderer.domElement);

    const group = new THREE.Group();
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xffdbac });
    const shirtMat = new THREE.MeshLambertMaterial({ color: 0x00a8a8 });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x3d4182 });
    
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.25), shirtMat); body.position.y = 0.75; group.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), skinMat); head.position.y = 1.3; group.add(head);
    const armGeo = new THREE.BoxGeometry(0.2, 0.7, 0.2);
    const leftArm = new THREE.Mesh(armGeo, shirtMat); leftArm.position.set(-0.35, 0.75, 0); group.add(leftArm);
    const rightArm = new THREE.Mesh(armGeo, shirtMat); rightArm.position.set(0.35, 0.75, 0); group.add(rightArm);
    const legGeo = new THREE.BoxGeometry(0.2, 0.7, 0.2);
    const leftLeg = new THREE.Mesh(legGeo, pantsMat); leftLeg.position.set(-0.15, 0.35, 0); group.add(leftLeg);
    const rightLeg = new THREE.Mesh(legGeo, pantsMat); rightLeg.position.set(0.15, 0.35, 0); group.add(rightLeg);
    
    scene.add(group);
    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const sun = new THREE.DirectionalLight(0xffffff, 0.5); sun.position.set(1, 2, 3); scene.add(sun);

    let frame: number;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      group.rotation.y += 0.01;
      const walk = Math.sin(performance.now() * 0.002) * 0.2;
      leftLeg.rotation.x = walk; rightLeg.rotation.x = -walk;
      leftArm.rotation.x = -walk; rightArm.rotation.x = walk;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame);
      renderer.dispose();
      previewRef.current?.removeChild(renderer.domElement);
    };
  }, []);

  const handleInventoryClick = (index: number, isRightClick: boolean) => {
    const newInv = [...inventory];
    const target = newInv[index];
    if (isRightClick && heldItem) {
        if (target.id === BlockType.AIR || (target.id === heldItem.id && target.count < 64)) {
            newInv[index] = { id: heldItem.id, count: (target.id === BlockType.AIR ? 0 : target.count) + 1 };
            if (heldItem.count > 1) setHeldItem({ ...heldItem, count: heldItem.count - 1 });
            else setHeldItem(null);
        }
    } else {
        if (!heldItem) {
            if (target.id !== BlockType.AIR) { setHeldItem(target); newInv[index] = { id: BlockType.AIR, count: 0 }; }
        } else {
            if (target.id === heldItem.id && target.count < 64) {
                const canAdd = 64 - target.count;
                const toAdd = Math.min(canAdd, heldItem.count);
                newInv[index].count += toAdd;
                if (heldItem.count > toAdd) setHeldItem({ ...heldItem, count: heldItem.count - toAdd });
                else setHeldItem(null);
            } else { newInv[index] = heldItem; setHeldItem(target.id === BlockType.AIR ? null : target); }
        }
    }
    setInventory(newInv);
  };

  const handleGridClick = (index: number, isRightClick: boolean) => {
    const newGrid = [...craftingGrid];
    const target = newGrid[index];
    if (isRightClick && heldItem) {
        if (!target || (target.id === heldItem.id && target.count < 64)) {
            newGrid[index] = { id: heldItem.id, count: (target ? target.count : 0) + 1 };
            if (heldItem.count > 1) setHeldItem({ ...heldItem, count: heldItem.count - 1 });
            else setHeldItem(null);
        }
    } else {
        if (!heldItem) { setHeldItem(target); newGrid[index] = null; }
        else { newGrid[index] = heldItem; setHeldItem(target); }
    }
    setCraftingGrid(newGrid);
  };

  const takeResult = () => {
    if (!craftingResult) return;
    if (!heldItem || (heldItem.id === craftingResult.id && heldItem.count + craftingResult.count <= 64)) {
        setHeldItem({ id: craftingResult.id, count: (heldItem?.count || 0) + craftingResult.count });
        setCraftingGrid(craftingGrid.map(item => item && item.count > 1 ? { ...item, count: item.count - 1 } : null));
    }
  };

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-[3000]" onContextMenu={e => e.preventDefault()}>
      {heldItem && (
        <div className="fixed pointer-events-none z-[4000] w-12 h-12 flex items-center justify-center border-2 border-white shadow-xl"
          style={{ left: mousePos.x, top: mousePos.y, backgroundColor: BLOCK_COLORS[heldItem.id], transform: 'translate(-50%, -50%)' }}>
          <span className="absolute bottom-1 right-1 text-xs text-white minecraft-font drop-shadow-md">{heldItem.count}</span>
        </div>
      )}

      <div className="bg-[#c6c6c6] border-[6px] border-[#ffffff66] p-6 flex flex-col gap-6 select-none shadow-[10px_10px_0px_#00000066]">
        <div className="flex gap-10">
          {!isCraftingTable && (
            <div className="flex gap-4 items-center">
              <div ref={previewRef} className="w-32 h-[180px] bg-[#8b8b8b] border-2 border-[#373737] flex items-center justify-center overflow-hidden">
                {/* Personagem 3D renderizado aqui */}
              </div>
            </div>
          )}

          <div className="flex flex-col items-center justify-center">
            <h3 className="minecraft-font text-[10px] mb-4 text-gray-700 uppercase">{isCraftingTable ? 'Trabalho' : 'Criação'}</h3>
            <div className="flex items-center gap-6">
              <div className={`grid ${isCraftingTable ? 'grid-cols-3' : 'grid-cols-2'} gap-1`}>
                {craftingGrid.map((item, i) => (
                  <div key={i} onMouseDown={(e) => handleGridClick(i, e.button === 2)}
                    className="w-14 h-14 bg-[#8b8b8b] border-2 border-[#373737] hover:border-white relative"
                    style={{backgroundColor: item ? BLOCK_COLORS[item.id] : undefined}}>
                    {item && <span className="absolute bottom-1 right-1 text-xs text-white minecraft-font">{item.count}</span>}
                  </div>
                ))}
              </div>
              <div className="text-3xl text-gray-600">➔</div>
              <div onMouseDown={takeResult} className="w-16 h-16 bg-[#8b8b8b] border-4 border-[#373737] flex items-center justify-center relative"
                style={{backgroundColor: craftingResult ? BLOCK_COLORS[craftingResult.id] : undefined}}>
                {craftingResult && <span className="absolute bottom-1 right-1 text-xs text-white minecraft-font">{craftingResult.count}</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-9 gap-1">
            {inventory.slice(9, 36).map((item, i) => (
              <div key={i} onMouseDown={(e) => handleInventoryClick(i + 9, e.button === 2)}
                className="w-12 h-12 bg-[#8b8b8b] border-2 border-[#373737] hover:border-white relative"
                style={{backgroundColor: item.id !== BlockType.AIR ? BLOCK_COLORS[item.id] : undefined}}>
                {item.count > 0 && <span className="absolute bottom-0.5 right-1 text-[8px] text-white minecraft-font">{item.count}</span>}
              </div>
            ))}
          </div>
          <div className="h-2"></div>
          <div className="grid grid-cols-9 gap-1">
            {inventory.slice(0, 9).map((item, i) => (
              <div key={i} onMouseDown={(e) => handleInventoryClick(i, e.button === 2)}
                className="w-12 h-12 bg-[#8b8b8b] border-2 border-[#373737] hover:border-white relative"
                style={{backgroundColor: item.id !== BlockType.AIR ? BLOCK_COLORS[item.id] : undefined}}>
                {item.count > 0 && <span className="absolute bottom-0.5 right-1 text-[8px] text-white minecraft-font">{item.count}</span>}
              </div>
            ))}
          </div>
        </div>
        <p className="text-center minecraft-font text-[8px] text-gray-500 uppercase">Pressione E para voltar</p>
      </div>
    </div>
  );
};

export default InventoryUI;
