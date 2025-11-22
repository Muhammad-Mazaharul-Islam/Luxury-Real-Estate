import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import type { Group } from 'three'

const PropertyModel = () => {
  const groupRef = useRef<Group>(null)
  const buildingRef = useRef<Group>(null)

  // Animate the entire building group smoothly with safety checks
  useFrame((_: any, delta: number) => {
    try {
      if (groupRef.current && typeof delta === 'number' && !isNaN(delta)) {
        groupRef.current.rotation.y += delta * 0.3
      }
      if (buildingRef.current) {
        // Subtle floating animation with time safety
        const time = Date.now() * 0.001
        if (!isNaN(time)) {
          buildingRef.current.position.y = Math.sin(time) * 0.1
        }
      }
    } catch (error) {
      console.warn('PropertyModel animation error:', error)
    }
  })

  return (
    <group ref={groupRef} position={[0, -1, 0]}>
      {/* Main building structure - single cohesive mesh */}
      <group ref={buildingRef}>
        {/* Building base */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[3, 4, 2]} />
          <meshStandardMaterial 
            color="#2A2A2A" 
            metalness={0.3}
            roughness={0.4}
          />
        </mesh>
        
        {/* Building top/roof */}
        <mesh position={[0, 2.5, 0]}>
          <boxGeometry args={[3.2, 0.5, 2.2]} />
          <meshStandardMaterial 
            color="#D4AF37" 
            metalness={0.8}
            roughness={0.2}
            emissive="#D4AF37"
            emissiveIntensity={0.1}
          />
        </mesh>

        {/* Windows - integrated into the building */}
        {[
          [-0.7, 0.8, 1.01], [0.7, 0.8, 1.01],
          [-0.7, -0.2, 1.01], [0.7, -0.2, 1.01],
          [-0.7, -1.2, 1.01], [0.7, -1.2, 1.01]
        ].map((position, index) => (
          <mesh key={`window-${index}`} position={position as [number, number, number]}>
            <boxGeometry args={[0.4, 0.6, 0.02]} />
            <meshStandardMaterial 
              color="#87CEEB" 
              transparent 
              opacity={0.7}
              emissive="#87CEEB"
              emissiveIntensity={0.2}
            />
          </mesh>
        ))}

        {/* Entrance door */}
        <mesh position={[0, -1.4, 1.01]}>
          <boxGeometry args={[0.6, 1.2, 0.02]} />
          <meshStandardMaterial 
            color="#8B4513"
            metalness={0.1}
            roughness={0.8}
          />
        </mesh>

        {/* Side building elements for depth */}
        <mesh position={[2, -0.5, 0]}>
          <boxGeometry args={[1, 3, 1.5]} />
          <meshStandardMaterial 
            color="#1A1A1A" 
            metalness={0.2}
            roughness={0.6}
          />
        </mesh>

        <mesh position={[-2, -0.5, 0]}>
          <boxGeometry args={[1, 3, 1.5]} />
          <meshStandardMaterial 
            color="#1A1A1A" 
            metalness={0.2}
            roughness={0.6}
          />
        </mesh>
      </group>

      {/* Floating luxury text */}
      <Text
        position={[0, 4, 0]}
        fontSize={0.6}
        color="#D4AF37"
        anchorX="center"
        anchorY="middle"
        material-toneMapped={false}
      >
        LUXURY
      </Text>

      <Text
        position={[0, 3.3, 0]}
        fontSize={0.4}
        color="#FFFFFF"
        anchorX="center"
        anchorY="middle"
        material-toneMapped={false}
      >
        REAL ESTATE
      </Text>

      {/* Ambient lighting particles */}
      {Array.from({ length: 8 }, (_, i) => {
        const time = Date.now() * 0.001
        const angle = (i / 8) * Math.PI * 2 + time * 0.2
        const radius = 4 + Math.sin(time + i) * 0.5
        return (
          <mesh 
            key={`particle-${i}`} 
            position={[
              Math.cos(angle) * radius,
              Math.sin(time * 0.5 + i) * 1.5 + 2,
              Math.sin(angle) * radius
            ]}
          >
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshStandardMaterial 
              color="#D4AF37" 
              emissive="#D4AF37" 
              emissiveIntensity={1.2}
              transparent
              opacity={0.8}
            />
          </mesh>
        )
      })}
    </group>
  )
}

export default PropertyModel