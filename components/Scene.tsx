
import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import { Tree } from './Tree';
import { Lights } from './Lights';
import { OrnamentData } from '../types';

interface SceneProps {
  onOrnamentSelect: (ornament: OrnamentData) => void;
  isExploded: boolean;
  userImages: string[];
}

export const Scene: React.FC<SceneProps> = ({ onOrnamentSelect, isExploded, userImages }) => {
  return (
    <Canvas
      shadows
      camera={{ position: [0, 2, 14], fov: 45 }}
      dpr={[1, 2]} // Handle high DPI screens
      gl={{ 
        antialias: false, 
        toneMappingExposure: 2.8, // Significantly brighter overall exposure
        stencil: false,
        depth: true
      }} 
    >
      <color attach="background" args={['#000502']} />
      
      {/* Fog for depth - lighter fog to allow brightness to punch through */}
      <fog attach="fog" args={['#000502', 10, 45]} />

      <Suspense fallback={null}>
        <group position={[0, -1, 0]}>
          <Tree onOrnamentSelect={onOrnamentSelect} isExploded={isExploded} userImages={userImages} />
        </group>
        
        <ContactShadows 
          opacity={0.6} 
          scale={30} 
          blur={3} 
          far={4} 
          resolution={512} 
          color="#000000" 
        />
        
        {/* High intensity environment for glossy gold reflections */}
        <Environment preset="city" environmentIntensity={1.8} />
      </Suspense>

      <Lights />

      <OrbitControls 
        minPolarAngle={Math.PI / 4} 
        maxPolarAngle={Math.PI / 2}
        enableZoom={true}
        minDistance={5}
        maxDistance={25}
        enablePan={false}
        autoRotate={false} 
        dampingFactor={0.05}
      />

      {/* Post Processing for the "Arix Signature" Look */}
      <EffectComposer disableNormalPass>
        <Bloom 
          luminanceThreshold={0.55} // Lower threshold makes more things glow
          mipmapBlur 
          intensity={2.2} // High intensity for "dreamy" look
          radius={0.6} // Wider spread
        />
        <Vignette eskil={false} offset={0.2} darkness={0.45} />
        <Noise opacity={0.02} /> 
      </EffectComposer>
    </Canvas>
  );
};
