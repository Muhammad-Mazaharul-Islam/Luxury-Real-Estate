// Generate a detailed 3D house model in GLB format
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create a new scene
const scene = new THREE.Scene();

// Materials
const wallMaterial = new THREE.MeshStandardMaterial({ 
  color: 0xE8D5B7, // Beige/cream color
  roughness: 0.8,
  metalness: 0.2
});

const roofMaterial = new THREE.MeshStandardMaterial({ 
  color: 0x8B4513, // Saddle brown
  roughness: 0.9,
  metalness: 0.1
});

const doorMaterial = new THREE.MeshStandardMaterial({ 
  color: 0x654321, // Dark brown
  roughness: 0.7
});

const windowMaterial = new THREE.MeshStandardMaterial({ 
  color: 0x87CEEB, // Sky blue (glass)
  transparent: true,
  opacity: 0.6,
  metalness: 0.8,
  roughness: 0.2
});

// Create house base (walls)
const houseBase = new THREE.Mesh(
  new THREE.BoxGeometry(4, 3, 4),
  wallMaterial
);
houseBase.position.y = 1.5;
scene.add(houseBase);

// Create roof (pyramid)
const roofGeometry = new THREE.ConeGeometry(3, 2, 4);
const roof = new THREE.Mesh(roofGeometry, roofMaterial);
roof.position.y = 3.5;
roof.rotation.y = Math.PI / 4;
scene.add(roof);

// Create door
const door = new THREE.Mesh(
  new THREE.BoxGeometry(0.8, 1.6, 0.1),
  doorMaterial
);
door.position.set(0, 0.8, 2.05);
scene.add(door);

// Create windows
const createWindow = (x, z) => {
  const window = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.8, 0.1),
    windowMaterial
  );
  window.position.set(x, 1.8, z);
  return window;
};

// Front windows
scene.add(createWindow(-1, 2.05));
scene.add(createWindow(1, 2.05));

// Side windows
const sideWindow1 = createWindow(0, 0);
sideWindow1.rotation.y = Math.PI / 2;
sideWindow1.position.x = 2.05;
scene.add(sideWindow1);

const sideWindow2 = createWindow(0, 0);
sideWindow2.rotation.y = Math.PI / 2;
sideWindow2.position.x = -2.05;
scene.add(sideWindow2);

// Create chimney
const chimney = new THREE.Mesh(
  new THREE.BoxGeometry(0.4, 1.5, 0.4),
  new THREE.MeshStandardMaterial({ color: 0x8B4513 })
);
chimney.position.set(1.2, 4, 1.2);
scene.add(chimney);

// Add ground/foundation
const foundation = new THREE.Mesh(
  new THREE.BoxGeometry(4.5, 0.3, 4.5),
  new THREE.MeshStandardMaterial({ color: 0x808080 })
);
foundation.position.y = -0.15;
scene.add(foundation);

// Add some details - door handle
const doorHandle = new THREE.Mesh(
  new THREE.SphereGeometry(0.05, 8, 8),
  new THREE.MeshStandardMaterial({ color: 0xFFD700, metalness: 0.9 })
);
doorHandle.position.set(0.3, 0.8, 2.1);
scene.add(doorHandle);

// Export to GLB
const exporter = new GLTFExporter();

exporter.parse(
  scene,
  (gltf) => {
    const outputPath = path.join(__dirname, '../../django_backend/media/properties/3d_models/house_model.glb');
    
    // Ensure directory exists
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // Write the GLB file
    const buffer = Buffer.from(gltf);
    fs.writeFileSync(outputPath, buffer);
    
    console.log('✅ House model generated successfully!');
    console.log(`📁 Saved to: ${outputPath}`);
    console.log(`📊 File size: ${(buffer.length / 1024).toFixed(2)} KB`);
  },
  (error) => {
    console.error('❌ Error generating model:', error);
  },
  { binary: true }
);
