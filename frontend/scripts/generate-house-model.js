// Generate a simple house GLB model using Three.js
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import fs from 'fs';
import path from 'path';

function createHouseModel() {
  const scene = new THREE.Scene();
  
  // Create house base (cube)
  const houseGeometry = new THREE.BoxGeometry(4, 3, 4);
  const houseMaterial = new THREE.MeshStandardMaterial({ 
    color: 0xD2691E, // SaddleBrown
    roughness: 0.8,
    metalness: 0.1
  });
  const house = new THREE.Mesh(houseGeometry, houseMaterial);
  house.position.y = 1.5;
  scene.add(house);
  
  // Create roof (pyramid)
  const roofGeometry = new THREE.ConeGeometry(3, 2, 4);
  const roofMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x8B4513, // DarkRed
    roughness: 0.9,
    metalness: 0.0
  });
  const roof = new THREE.Mesh(roofGeometry, roofMaterial);
  roof.position.y = 4;
  roof.rotation.y = Math.PI / 4; // 45 degree rotation for diamond roof
  scene.add(roof);
  
  // Create door
  const doorGeometry = new THREE.BoxGeometry(0.8, 1.8, 0.1);
  const doorMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x8B4513 // SaddleBrown
  });
  const door = new THREE.Mesh(doorGeometry, doorMaterial);
  door.position.set(0, 0.9, 2.05);
  scene.add(door);
  
  // Create windows
  const windowGeometry = new THREE.BoxGeometry(0.8, 0.8, 0.05);
  const windowMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x87CEEB, // SkyBlue
    transparent: true,
    opacity: 0.7
  });
  
  // Left window
  const leftWindow = new THREE.Mesh(windowGeometry, windowMaterial);
  leftWindow.position.set(-1.2, 2, 2.05);
  scene.add(leftWindow);
  
  // Right window
  const rightWindow = new THREE.Mesh(windowGeometry, windowMaterial);
  rightWindow.position.set(1.2, 2, 2.05);
  scene.add(rightWindow);
  
  // Add some basic lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);
  
  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(5, 5, 5);
  scene.add(directionalLight);
  
  return scene;
}

// Export the model
function exportModel() {
  const scene = createHouseModel();
  const exporter = new GLTFExporter();
  
  const options = {
    binary: true, // Export as GLB
    includeCustomExtensions: false,
    animations: [],
    embedImages: true
  };
  
  exporter.parse(
    scene,
    (glb) => {
      const outputPath = path.join(process.cwd(), '..', 'django_backend', 'media', 'properties', '3d_models', 'sample_house.glb');
      
      // Ensure directory exists
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      // Write the GLB file
      fs.writeFileSync(outputPath, Buffer.from(glb));
      console.log('✅ Successfully generated sample_house.glb');
      console.log(`📁 File location: ${outputPath}`);
      console.log(`📏 File size: ${Buffer.from(glb).length} bytes`);
    },
    (error) => {
      console.error('❌ Error generating GLB:', error);
    },
    options
  );
}

exportModel();