'use client';

/* [Propósito]: Loader de Ativos BIM (Aruana.glb) com Suporte a Draco 
   [Dados]: GLB com atributos de malha (Attributes/Custom Properties) 
   [Success_Metrics]: Renderização de baixa latência e acesso à árvore de objetos 
*/ 

import React, { Suspense } from 'react' 
import { Canvas } from '@react-three/fiber' 
import { useGLTF, OrbitControls, ContactShadows, Environment } from '@react-three/drei' 

function BIMModel({ url }: { url: string }) { 
  // Configuração do Loader com o caminho para o seu Decoder local 
  const { scene } = useGLTF(url, '/draco/') 

  // Auditoria de Objeto: Clique para ver as propriedades exportadas no console 
  const handlePointerDown = (e: any) => { 
    e.stopPropagation() 
    console.log("Elemento selecionado:", e.object.name) 
    console.log("Metadados (Attributes):", e.object.userData) 
  } 

  return <primitive object={scene} onPointerDown={handlePointerDown} /> 
} 

export default function BIMScene({ modelUrl = "/Aruana.glb" }: { modelUrl?: string }) { 
  return ( 
    <div style={{ width: '100%', height: '100%', background: '#0a0a1a' }}> 
      <Canvas shadows camera={{ position: [10, 10, 10], fov: 45 }}> 
        <ambientLight intensity={0.5} /> 
        <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} castShadow /> 
        <pointLight position={[-10, -10, -10]} intensity={0.5} /> 
        
        <Suspense fallback={null}> 
          <BIMModel url={modelUrl} /> 
          <Environment preset="city" /> 
          <ContactShadows position={[0, -0.01, 0]} opacity={0.4} scale={20} blur={2} far={1} /> 
        </Suspense> 

        <OrbitControls makeDefault minDistance={2} maxDistance={50} /> 
      </Canvas> 
    </div> 
  ) 
} 

// Pre-load estratégico para evitar 'Flicker' na montagem do componente 
// useGLTF.preload('/Aruana.glb', '/draco/')
