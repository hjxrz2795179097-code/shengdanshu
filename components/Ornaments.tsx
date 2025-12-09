
import React, { useRef, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { OrnamentData } from '../types';

interface OrnamentsProps {
  ornaments: OrnamentData[];
  onSelect: (ornament: OrnamentData) => void;
  isExploded: boolean;
}

const OrnamentMesh: React.FC<{ data: OrnamentData; onSelect: () => void; isExploded: boolean }> = ({ data, onSelect, isExploded }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  
  const treePos = useMemo(() => new THREE.Vector3(...data.position), [data.position]);
  const scatterPos = useMemo(() => new THREE.Vector3(...data.scatterPosition), [data.scatterPosition]);
  const currentPos = useRef(treePos.clone());

  useFrame(({ clock }, delta) => {
    if (meshRef.current) {
      const t = clock.getElapsedTime();
      const target = isExploded ? scatterPos : treePos;
      currentPos.current.lerp(target, delta * 2.5);
      
      const floatIntensity = isExploded ? 0.08 : 0.05;
      const floatSpeed = isExploded ? 1.5 : 2;
      
      meshRef.current.position.x = currentPos.current.x;
      meshRef.current.position.y = currentPos.current.y + Math.sin(t * floatSpeed + data.id) * floatIntensity;
      meshRef.current.position.z = currentPos.current.z;

      meshRef.current.rotation.y += isExploded ? 0.02 : 0.01;
      if (isExploded) {
        meshRef.current.rotation.x += 0.01;
        meshRef.current.rotation.z += 0.01;
      } else {
        meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, 0, delta);
        meshRef.current.rotation.z = THREE.MathUtils.lerp(meshRef.current.rotation.z, 0, delta);
      }
      
      const targetScale = hovered ? data.scale * 1.5 : data.scale;
      const currentScale = meshRef.current.scale.x;
      const newScale = THREE.MathUtils.lerp(currentScale, targetScale, delta * 10);
      meshRef.current.scale.setScalar(newScale);
    }
  });

  const geometry = useMemo(() => {
    if (data.type === 'diamond') return new THREE.OctahedronGeometry(1, 0);
    // Use slightly higher poly for velvet spheres to look smooth
    return new THREE.SphereGeometry(1, 48, 48); 
  }, [data.type]);

  // Material Logic
  const materialProps = useMemo(() => {
    if (data.materialType === 'velvet') {
      // Red Velvet: Dark Red base, Roughness for fabric feel, but Clearcoat for the "glassy/glazed" look mentioned
      return {
        color: "#6b0000", // Deep Red
        emissive: "#200000",
        emissiveIntensity: 0.2,
        roughness: 0.7, // Velvet isn't mirror-like
        metalness: 0.1,
        clearcoat: 1.0, // The "Clearcoat" request
        clearcoatRoughness: 0.1,
      };
    } else if (data.materialType === 'gold') {
      return {
        color: "#D4AF37",
        emissive: "#332200",
        emissiveIntensity: 0.4,
        roughness: 0.15,
        metalness: 1.0,
        clearcoat: 0.5,
        clearcoatRoughness: 0,
      };
    } else {
      // Glass/Diamond
      return {
        color: data.color,
        emissive: data.color,
        emissiveIntensity: 0.5,
        roughness: 0.1,
        metalness: 0.9,
        clearcoat: 1,
        clearcoatRoughness: 0,
        transmission: 0.2,
      };
    }
  }, [data.materialType, data.color]);

  return (
    <mesh
      ref={meshRef}
      position={treePos}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
        setHovered(true);
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        setHovered(false);
      }}
      geometry={geometry}
    >
      <meshPhysicalMaterial
        {...materialProps}
        emissive={hovered ? data.color : materialProps.emissive}
        emissiveIntensity={hovered ? 2 : materialProps.emissiveIntensity}
      />
      {hovered && (
        <pointLight distance={2} intensity={5} color={data.color} />
      )}
    </mesh>
  );
};

export const Ornaments: React.FC<OrnamentsProps> = ({ ornaments, onSelect, isExploded }) => {
  return (
    <group>
      {ornaments.map((ornament) => (
        <OrnamentMesh
          key={ornament.id}
          data={ornament}
          onSelect={() => onSelect(ornament)}
          isExploded={isExploded}
        />
      ))}
    </group>
  );
};
