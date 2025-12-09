
import React, { useMemo, useRef, useEffect, useLayoutEffect } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrnamentData } from '../types';
import { Ornaments } from './Ornaments';

interface TreeProps {
  onOrnamentSelect: (ornament: OrnamentData) => void;
  isExploded: boolean;
  userImages: string[];
}

// Updated Palette: Mix of Deep Emerald, Ice White, and Frosted Mint
const ICE_EMERALD_PALETTE = [
  '#ffffff', // Ice White
  '#e0f7fa', // Cyan Ice
  '#d1fae5', // Mint Ice
  '#34d399', // Emerald Light
  '#059669', // Emerald Medium
  '#064e3b', // Emerald Dark
  '#065f46', // Deep Teal
];

// --- Polaroid Component ---
interface PolaroidProps {
  url: string;
  index: number;
  total: number;
  isExploded: boolean;
}

const Polaroid: React.FC<PolaroidProps> = ({ url, index, total, isExploded }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const texture = useLoader(THREE.TextureLoader, url);
  const { gl } = useThree();

  useLayoutEffect(() => {
    if (texture) {
      // High Quality Texture Settings
      texture.anisotropy = gl.capabilities.getMaxAnisotropy();
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
    }
  }, [texture, gl]);

  // Position and Rotation Logic
  const { treePos, scatterPos, rotation } = useMemo(() => {
    // Spiral configuration
    // Start from bottom (-3.5) and spiral up to top (approx 8.0)
    const yStart = -3.5;
    const spiralHeight = 11.5;
    
    // Distribute images evenly along the height
    const t = index / Math.max(total, 1); 
    const y = yStart + t * spiralHeight;
    
    // Cone Radius Calculation: 
    // Base radius approx 7.5 at bottom, 0 at top (approx y=10)
    // We want photos floating slightly outside the foliage
    const apexY = 10.0;
    const baseY = -4.5;
    const currentH = apexY - y;
    const totalH = apexY - baseY;
    
    // Radius of spiral at this height (floating outside tree)
    const r = (currentH / totalH) * 8.5 + 1.2;

    // Angle: Golden angle or simple spiral spacing
    const angle = index * 2.0; 

    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    
    const treePos = new THREE.Vector3(x, y, z);
    
    // Orientation
    const dummy = new THREE.Object3D();
    dummy.position.set(x, y, z);
    dummy.lookAt(0, y, 0); // Initially faces IN towards axis
    
    // 1. Rotate Y 180 to face OUT
    dummy.rotateY(Math.PI);
    
    // 2. Tilt X to match cone slope naturally
    // Cone slope angle approx atan(8.5 / 14.5) ~ 30 deg
    // We rotate -X to tilt the top inwards (following the cone surface)
    const slopeAngle = 0.5; // radians
    dummy.rotateX(-slopeAngle);
    
    const treeRot = dummy.rotation.clone();

    // Scatter Position (Random space)
    const scatterPos = new THREE.Vector3(
      (Math.random() - 0.5) * 35,
      (Math.random() - 0.5) * 35,
      (Math.random() - 0.5) * 35
    );

    return { treePos, scatterPos, rotation: treeRot };
  }, [index, total]);

  useFrame((state, delta) => {
    if(!meshRef.current) return;
    
    // Position Lerp
    const targetPos = isExploded ? scatterPos : treePos;
    meshRef.current.position.lerp(targetPos, delta * 2.5);
    
    // Rotation Lerp
    if (!isExploded) {
       // Smoothly return to tree rotation
       meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, rotation.x, delta * 2.5);
       meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, rotation.y, delta * 2.5);
       meshRef.current.rotation.z = THREE.MathUtils.lerp(meshRef.current.rotation.z, rotation.z, delta * 2.5);
    } else {
       // Gently float rotate in chaos mode
       meshRef.current.rotation.x += delta * 0.1;
       meshRef.current.rotation.y += delta * 0.15;
    }
  });

  return (
    <mesh ref={meshRef} position={treePos} rotation={rotation}>
      {/* 500x600 px aspect ratio is 1:1.2. Width 1.5 -> Height 1.8 */}
      <planeGeometry args={[1.5, 1.8]} />
      <meshBasicMaterial map={texture} side={THREE.DoubleSide} transparent />
    </mesh>
  );
};


// --- Fairy Lights Component (Breathing Micro-lights) ---
const FairyLights: React.FC<{ isExploded: boolean }> = ({ isExploded }) => {
  const count = 300; // Number of fairy lights
  const mesh = useRef<THREE.Points>(null);

  const { positions, randomPhases } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    
    // Cone distribution similar to tree
    for(let i=0; i<count; i++) {
      const progress = Math.random(); 
      const y = -4.5 + (progress * 13);
      const rMax = 6.6 * (1 - Math.pow(progress, 1.2));
      const r = rMax * (0.8 + Math.random() * 0.25); // Near surface
      const theta = Math.random() * Math.PI * 2;
      
      pos[i*3] = Math.cos(theta) * r;
      pos[i*3+1] = y;
      pos[i*3+2] = Math.sin(theta) * r;
      
      phases[i] = Math.random() * Math.PI * 2;
    }
    return { positions: pos, randomPhases: phases };
  }, []);

  useFrame(({ clock }) => {
    if(!mesh.current) return;
    const t = clock.getElapsedTime();
    const sizes = mesh.current.geometry.attributes.size.array as Float32Array;
    
    // Animate size/opacity for breathing effect
    for(let i=0; i<count; i++) {
      // Basic breathing sine wave
      const breathe = Math.sin(t * 2 + randomPhases[i]); 
      // Map -1..1 to 0..1 scale
      const scale = (breathe + 1) * 0.5; 
      
      // If exploded, lights scatter or fade out? Let's make them fade slightly
      sizes[i] = isExploded ? 0 : (scale * 0.15 + 0.05);
    }
    mesh.current.geometry.attributes.size.needsUpdate = true;
  });

  return (
    <points ref={mesh}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} itemSize={3} array={positions} />
        <bufferAttribute attach="attributes-size" count={count} itemSize={1} array={new Float32Array(count).fill(0.2)} />
      </bufferGeometry>
      <pointsMaterial 
        color="#fff5cc" 
        transparent 
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation={true}
      />
    </points>
  )
}

// Custom Snow Component
const Snow: React.FC = () => {
  const count = 500;
  const mesh = useRef<THREE.Points>(null);
  
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for(let i=0; i<count; i++) {
      pos[i*3] = (Math.random() - 0.5) * 30;
      pos[i*3+1] = (Math.random() - 0.5) * 30;
      pos[i*3+2] = (Math.random() - 0.5) * 30;
    }
    return pos;
  }, []);

  useFrame((state, delta) => {
    if (!mesh.current) return;
    const positions = mesh.current.geometry.attributes.position.array as Float32Array;
    for(let i=0; i<count; i++) {
      positions[i*3 + 1] -= delta * 0.8; 
      positions[i*3] += Math.sin(state.clock.elapsedTime * 0.5 + i) * 0.005;
      if(positions[i*3 + 1] < -12) {
        positions[i*3 + 1] = 15;
        positions[i*3] = (Math.random() - 0.5) * 25;
        positions[i*3+2] = (Math.random() - 0.5) * 25;
      }
    }
    mesh.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={mesh}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} itemSize={3} array={positions} />
      </bufferGeometry>
      <pointsMaterial size={0.12} color="#fff" transparent opacity={0.6} sizeAttenuation blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  );
};

const randomSpherePoint = (radius: number): [number, number, number] => {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const r = Math.cbrt(Math.random()) * radius;
  const sinPhi = Math.sin(phi);
  return [r * sinPhi * Math.cos(theta), r * sinPhi * Math.sin(theta), r * Math.cos(phi)];
};

interface FoliageParticle {
  treePos: THREE.Vector3;
  scatterPos: THREE.Vector3;
  rotation: THREE.Euler;
  scale: [number, number, number];
  color: THREE.Color;
  type: 0 | 1 | 2; // 0: Hexagon, 1: Diamond, 2: Triangle
}

export const Tree: React.FC<TreeProps> = ({ onOrnamentSelect, isExploded, userImages }) => {
  const groupRef = useRef<THREE.Group>(null);
  
  // Refs for 3 different geometry types
  const meshHexRef = useRef<THREE.InstancedMesh>(null);
  const meshDiamondRef = useRef<THREE.InstancedMesh>(null);
  const meshTriRef = useRef<THREE.InstancedMesh>(null);

  const { foliage, ornaments } = useMemo(() => {
    const foliageData: FoliageParticle[] = [];
    const ornamentList: OrnamentData[] = [];
    
    // Increased density for "rich" look
    const layerCount = 16; 
    const particlesPerLayerBase = 450; 
    let idCounter = 0;
    
    for (let i = 0; i < layerCount; i++) {
      const progress = i / (layerCount - 1);
      const yStart = -4.5 + (i * 1.0); // Tighter vertical spacing
      const layerHeight = 1.5;
      
      // Slightly wider base
      const baseRadius = 7.0 * (1 - Math.pow(progress, 1.1)); 
      
      const particleCount = Math.floor(particlesPerLayerBase * (1 - progress * 0.4));

      for (let j = 0; j < particleCount; j++) {
        const h = Math.random() * layerHeight;
        const rAtH = baseRadius * ((layerHeight - h) / layerHeight);
        const rRandom = rAtH * (0.4 + Math.random() * 0.6); 
        const theta = Math.random() * Math.PI * 2;
        
        const x = Math.cos(theta) * rRandom;
        const z = Math.sin(theta) * rRandom;
        const y = yStart + h;

        const scatter = randomSpherePoint(25); 

        // Snowflake Scale: Flatter
        const sizeBase = 0.4 + Math.random() * 0.4;
        const scale: [number, number, number] = [sizeBase, sizeBase, 0.1 + Math.random() * 0.1]; // Flat Z

        const colorHex = ICE_EMERALD_PALETTE[Math.floor(Math.random() * ICE_EMERALD_PALETTE.length)];
        
        // Randomly assign type
        const typeRand = Math.random();
        let type: 0 | 1 | 2 = 0;
        if (typeRand > 0.33 && typeRand < 0.66) type = 1;
        if (typeRand >= 0.66) type = 2;

        foliageData.push({
          treePos: new THREE.Vector3(x, y, z),
          scatterPos: new THREE.Vector3(...scatter),
          rotation: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI),
          scale: scale,
          color: new THREE.Color(colorHex),
          type: type
        });
      }

      // --- Ornaments Generation ---
      const ornamentCount = Math.max(2, Math.floor(7 * (1 - progress)));
      for (let k = 0; k < ornamentCount; k++) {
        const angle = (k / ornamentCount) * Math.PI * 2 + (i * 1.2);
        const r = (baseRadius * 0.95); 
        const ox = Math.sin(angle) * r;
        const oz = Math.cos(angle) * r;
        const oy = yStart + 0.5 + Math.random() * 0.5;
        
        const scatter = randomSpherePoint(18);

        // Determine Material Type randomly
        const rand = Math.random();
        let matType: 'velvet' | 'gold' | 'glass';
        let color = '#ffffff';
        let typeShape: 'sphere' | 'diamond' = 'sphere';

        if (rand < 0.4) {
            matType = 'velvet';
            color = '#8a0303'; // Dark Red
            typeShape = 'sphere';
        } else if (rand < 0.7) {
            matType = 'gold';
            color = '#D4AF37';
            typeShape = Math.random() > 0.5 ? 'sphere' : 'diamond';
        } else {
            matType = 'glass';
            color = '#ffffff';
            typeShape = 'diamond';
        }

        ornamentList.push({
          id: idCounter++,
          position: [ox, oy, oz],
          scatterPosition: scatter,
          color: color, 
          type: typeShape,
          materialType: matType,
          scale: 0.25 + Math.random() * 0.2,
        });
      }
    }

    // Top Star
    const starScatter = randomSpherePoint(12);
    starScatter[1] += 8;
    ornamentList.push({
      id: 999,
      position: [0, (layerCount * 1.0 - 4.5) + 0.5, 0],
      scatterPosition: starScatter,
      color: '#FEDC56',
      type: 'diamond',
      materialType: 'gold',
      scale: 1.0,
    });

    return { foliage: foliageData, ornaments: ornamentList };
  }, []);

  const currentMorph = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Initialize Colors
  useEffect(() => {
    let idxHex = 0;
    let idxDia = 0;
    let idxTri = 0;

    foliage.forEach((particle) => {
      if (particle.type === 0 && meshHexRef.current) {
        meshHexRef.current.setColorAt(idxHex++, particle.color);
      } else if (particle.type === 1 && meshDiamondRef.current) {
        meshDiamondRef.current.setColorAt(idxDia++, particle.color);
      } else if (particle.type === 2 && meshTriRef.current) {
        meshTriRef.current.setColorAt(idxTri++, particle.color);
      }
    });

    if (meshHexRef.current) meshHexRef.current.instanceColor!.needsUpdate = true;
    if (meshDiamondRef.current) meshDiamondRef.current.instanceColor!.needsUpdate = true;
    if (meshTriRef.current) meshTriRef.current.instanceColor!.needsUpdate = true;
  }, [foliage]);

  useFrame((state, delta) => {
    if (groupRef.current) {
      const targetSpeed = isExploded ? 0.2 : 0.08; 
      groupRef.current.rotation.y += targetSpeed * delta;
    }

    const targetMorph = isExploded ? 1 : 0;
    currentMorph.current = THREE.MathUtils.lerp(currentMorph.current, targetMorph, delta * 1.2);

    // Update Matrices
    if (meshHexRef.current && meshDiamondRef.current && meshTriRef.current) {
      const t = state.clock.getElapsedTime();
      let idxHex = 0;
      let idxDia = 0;
      let idxTri = 0;

      foliage.forEach((particle, i) => {
        dummy.position.lerpVectors(particle.treePos, particle.scatterPos, currentMorph.current);
        
        const drift = isExploded ? 0.05 : 0.015;
        dummy.position.y += Math.sin(t + i * 0.1) * drift;
        
        dummy.rotation.copy(particle.rotation);
        dummy.rotation.x += delta * (isExploded ? 0.4 : 0.1); 
        dummy.rotation.z += delta * (isExploded ? 0.4 : 0.1);
        dummy.rotation.y += delta * 0.1;

        const pulse = 1 + Math.sin(t * 1.5 + i) * 0.05;
        
        // Snowflakes are flat, ensure Z scale is small
        dummy.scale.set(particle.scale[0] * pulse, particle.scale[1] * pulse, particle.scale[2]);
        dummy.updateMatrix();

        if (particle.type === 0) {
          meshHexRef.current!.setMatrixAt(idxHex++, dummy.matrix);
        } else if (particle.type === 1) {
          meshDiamondRef.current!.setMatrixAt(idxDia++, dummy.matrix);
        } else {
          meshTriRef.current!.setMatrixAt(idxTri++, dummy.matrix);
        }
      });

      meshHexRef.current.instanceMatrix.needsUpdate = true;
      meshDiamondRef.current.instanceMatrix.needsUpdate = true;
      meshTriRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  // Filter counts for args
  const countHex = foliage.filter(p => p.type === 0).length;
  const countDia = foliage.filter(p => p.type === 1).length;
  const countTri = foliage.filter(p => p.type === 2).length;

  const materialProps = {
    color: "#ffffff", // Use white as base so instance colors tint it
    roughness: 0.15,
    metalness: 0.8,
    transmission: 0.2, // Slight glass effect for ice
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    flatShading: true,
  };

  return (
    <group ref={groupRef}>
      {/* 1. Hexagon Plates */}
      <instancedMesh ref={meshHexRef} args={[undefined, undefined, countHex]} castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.5, 0.1, 6]} />
        <meshPhysicalMaterial {...materialProps} />
      </instancedMesh>

      {/* 2. Diamond Crystals (Octahedrons) */}
      <instancedMesh ref={meshDiamondRef} args={[undefined, undefined, countDia]} castShadow receiveShadow>
        <octahedronGeometry args={[0.5, 0]} />
        <meshPhysicalMaterial {...materialProps} />
      </instancedMesh>

      {/* 3. Triangle Shards (Cylinder 3 sides) */}
      <instancedMesh ref={meshTriRef} args={[undefined, undefined, countTri]} castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.5, 0.1, 3]} />
        <meshPhysicalMaterial {...materialProps} />
      </instancedMesh>
      
      <FairyLights isExploded={isExploded} />
      
      <Ornaments ornaments={ornaments} onSelect={onOrnamentSelect} isExploded={isExploded} />

      {/* Render User Uploaded Polaroids */}
      {userImages.map((img, idx) => (
        <Polaroid 
          key={idx} 
          url={img} 
          index={idx} 
          total={userImages.length} 
          isExploded={isExploded} 
        />
      ))}

      <Snow />
    </group>
  );
};
