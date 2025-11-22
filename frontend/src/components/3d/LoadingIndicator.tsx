import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Mesh } from 'three'

interface LoadingIndicatorProps {
  position?: [number, number, number]
  size?: number
}

const LoadingIndicator = ({ 
  position = [0, 0, 0], 
  size = 1 
}: LoadingIndicatorProps) => {
  const meshRef = useRef<Mesh>(null!)
  const ringRef = useRef<Mesh>(null!)

  useFrame((_: any, delta: number) => {
    if (meshRef.current) {
      meshRef.current.rotation.x += delta * 2
      meshRef.current.rotation.y += delta * 0.5
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 3
    }
  })

  return (
    <group position={position}>
      {/* Outer ring */}
      <mesh ref={ringRef}>
        <torusGeometry args={[size * 1.5, size * 0.1, 8, 32]} />
        <meshStandardMaterial 
          color="#D4AF37" 
          emissive="#D4AF37" 
          emissiveIntensity={0.2}
          wireframe
        />
      </mesh>
      
      {/* Inner rotating cube */}
      <mesh ref={meshRef}>
        <boxGeometry args={[size, size, size]} />
        <meshStandardMaterial 
          color="#D4AF37" 
          emissive="#D4AF37" 
          emissiveIntensity={0.3}
          wireframe
        />
      </mesh>
      
      {/* Floating particles */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh 
          key={i} 
          position={[
            Math.cos(i * Math.PI / 3) * size * 2,
            Math.sin(i * Math.PI / 3) * size * 2,
            0
          ]}
        >
          <sphereGeometry args={[size * 0.1, 8, 8]} />
          <meshStandardMaterial 
            color="#D4AF37" 
            emissive="#D4AF37" 
            emissiveIntensity={0.5}
          />
        </mesh>
      ))}
    </group>
  )
}

export default LoadingIndicator