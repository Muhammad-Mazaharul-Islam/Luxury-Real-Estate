import React, { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, Html } from '@react-three/drei'
import * as THREE from 'three'
import { Property } from '../../types/api'

interface PropertyModelProps {
  property: Property
  modelUrl?: string
  scale?: number
  position?: [number, number, number]
  rotation?: [number, number, number]
  autoRotate?: boolean
  onLoad?: () => void
  onError?: (error: Error) => void
}

const PropertyModel: React.FC<PropertyModelProps> = ({
  property,
  modelUrl = '/models/default-house.glb',
  scale = 1,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  autoRotate = true,
  onLoad,
  onError
}) => {
  const meshRef = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)
  const [clicked, setClicked] = useState(false)
  
  // Load the model
  const { scene } = useGLTF(modelUrl)
  
  // Auto-rotation (slower speed)
  useFrame((_, delta) => {
    if (meshRef.current && autoRotate) {
      meshRef.current.rotation.y += delta * 0.15
    }
  })

  React.useEffect(() => {
    console.log('✅ PropertyModel loaded:', modelUrl)
    if (onLoad) onLoad()
  }, [onLoad, modelUrl])

  return (
    <group
      ref={meshRef}
      scale={clicked ? scale * 1.1 : scale}
      position={position}
      rotation={rotation}
      onClick={() => setClicked(!clicked)}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <primitive object={scene} />
    </group>
  )
}

// Preload model function
export const preloadPropertyModel = (url: string) => {
  useGLTF.preload(url)
}

export default PropertyModel