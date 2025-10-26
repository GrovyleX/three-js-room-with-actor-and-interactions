// main.js

// --- Global Variables ---
let scene, camera, renderer, model, controls;
const MODEL_OBJ_FILE = 'model.obj';
const MODEL_MTL_FILE = 'model.mtl';
const MODEL_TEXTURE_PATH = './'; 

// NEW: Variables for dynamic actors
let cubeActor, humanActor;
let time = 0; // Global time counter for movement dynamics
const INTERACTION_DISTANCE = 5.0; // Increased threshold for clearer interaction

// --- Initialization Function ---
function init() {
    // 1. Scene Setup
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111111); 

    // 2. Camera Setup
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);

    // 3. Renderer Setup
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(0xFFFFFF, 0.7); 
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xFFFFFF, 0.7);
    directionalLight.position.set(2, 5, 5).normalize();
    scene.add(directionalLight);

    // 5. Load Model
    loadModel();
    
    // 6. Set up Orbit Controls 
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; 
    controls.dampingFactor = 0.05;
    controls.screenSpacePanning = false;
    controls.minDistance = 0.1; 
    controls.maxDistance = 500;
    
    // 7. Handle Window Resize
    window.addEventListener('resize', onWindowResize, false);

    // 8. Start the Animation Loop
    animate();
}

// --- Model Loading Function (No change here) ---
function loadModel() {
    const mtlLoader = new THREE.MTLLoader();
    mtlLoader.setPath(MODEL_TEXTURE_PATH); 
    
    mtlLoader.load(MODEL_MTL_FILE, (materials) => {
        materials.preload();
        
        const objLoader = new THREE.OBJLoader();
        objLoader.setMaterials(materials); 
        
        objLoader.load(MODEL_OBJ_FILE, (object) => {
            
            // --- Model Centering and Scaling Logic ---
            const box = new THREE.Box3().setFromObject(object);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            object.position.sub(center); 
            const maxDim = Math.max(size.x, size.y, size.z);
            const scaleFactor = 20 / maxDim; 
            object.scale.set(scaleFactor, scaleFactor, scaleFactor);
            
            // 3. Recalculate the scaled size
            const scaledBox = new THREE.Box3().setFromObject(object);
            const scaledSize = scaledBox.getSize(new THREE.Vector3());
            
            // 4. POSITION THE CAMERA INSIDE THE ROOM
            const interiorY = scaledSize.y * 0.1; 
            camera.position.set(0, interiorY, 0); 
            camera.lookAt(0, interiorY, -1); 
            
            // 5. Update OrbitControls target
            controls.target.set(0, interiorY, 0); 
            controls.update();

            // 6. Add the model to the scene
            model = object;
            scene.add(model);

            // 7. ADD VISUAL ACTORS (Human Characters)
            addActors(); 

        }, (xhr) => {
        }, (error) => {
            console.error('An error happened during OBJ loading:', error);
        });

    }, (error) => {
        console.error('An error happened during MTL loading:', error);
    });
}


// --- Function to Add Dynamic Actors ---
function addActors() {
    // 1. Determine the scaled floor level
    const scaledBox = new THREE.Box3().setFromObject(model);
    const floorY = scaledBox.min.y;

    // Load the human character texture
    const textureLoader = new THREE.TextureLoader();
    const humanTexture = textureLoader.load('human_sprite.png');
    humanTexture.needsUpdate = true;
    
    // --- ACTOR 1: Human Character (Observation Point) ---
    const actorHeight = 3.5; 
    const actorWidth = 1.5; 
    const humanGeometry = new THREE.PlaneGeometry(actorWidth, actorHeight);
    const humanMaterial = new THREE.MeshBasicMaterial({
        map: humanTexture,
        transparent: true,      
        side: THREE.DoubleSide, 
        alphaTest: 0.5         
    });
    
    humanActor = new THREE.Mesh(humanGeometry, humanMaterial);
    humanActor.position.set(2, floorY + actorHeight / 2, -2);
    humanActor.isBillboard = true; 
    scene.add(humanActor);


    // --- ACTOR 2: Red Cube (Dynamic Object) ---
    const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
    // Phong material is needed to use emissive property for glowing effect
    const cubeMaterial = new THREE.MeshPhongMaterial({ color: 0xff0000 }); 
    cubeActor = new THREE.Mesh(cubeGeometry, cubeMaterial);
    
    // Initial starting point for the patrol path.
    cubeActor.position.set(-8, floorY + 0.5, 8); 
    scene.add(cubeActor);

    document.getElementById('interaction-status').innerText = 'Simulation Ready. Watching for Dynamics...';
    console.log('Dynamic actors initialized for interaction analysis.');
}


// --- Animation Loop ---
function animate() {
    requestAnimationFrame(animate);

    if (controls) {
        controls.update(); 
    }
    
    // 1. Time Update
    time += 0.01; 
    const statusElement = document.getElementById('interaction-status');

    if (model && humanActor && cubeActor) {
        
        // --- DYNAMIC ACTOR MOVEMENT (Red Cube Dynamics) ---
        // Simulates a wide patrol path (Figure-eight/Lissajous)
        const movementSpeed = 0.05;
        const amplitude = 8; // Larger amplitude for obvious movement
        
        cubeActor.position.x = amplitude * Math.sin(time * movementSpeed);
        cubeActor.position.z = amplitude * Math.cos(time * movementSpeed * 0.5); 
        
        
        // --- INTERACTION ANALYSIS (Proximity/Collision) ---
        const distance = humanActor.position.distanceTo(cubeActor.position);
        
        // Check for interaction
        if (distance < INTERACTION_DISTANCE) {
            
            // **Interaction Pattern: Proximity detected (simulating collaboration/observation)**
            
            // Dynamics 1: Cube Pulsation (Visual organization & emphasis)
            const scaleFactor = 1.0 + 0.1 * Math.sin(time * 5); // Pulsate 10% larger
            cubeActor.scale.set(scaleFactor, scaleFactor, scaleFactor);
            
            // Dynamics 2: Cube Glow & Color Change
            cubeActor.material.emissive.setHex(0x00FF00); // Cube glows bright green
            
            // Dynamics 3: Human State Change (Visual representation of interaction)
            humanActor.material.color.setHex(0x00FF00); // Human flashes bright green
            
            // Dynamics 4: Real-time Analysis Text Update
            statusElement.innerText = `Interaction ACTIVE: Proximity < ${INTERACTION_DISTANCE.toFixed(1)}m. Distance: ${distance.toFixed(2)}m`;
            statusElement.style.backgroundColor = 'rgba(0, 150, 0, 0.8)';
            
        } else {
            // **No interaction**
            
            // Dynamics: Reset Cube and Human state
            cubeActor.scale.set(1, 1, 1); // Reset scale
            cubeActor.material.emissive.setHex(0x000000); // Turn off emissive light
            cubeActor.material.color.setHex(0xFF0000); // Reset base color to Red

            humanActor.material.color.setHex(0xFFFFFF); // Reset human to original color (white tint)
            
            // Dynamics: Real-time Analysis Text Update
            statusElement.innerText = `Patrolling: No Interaction. Distance: ${distance.toFixed(2)}m`;
            statusElement.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
        }

        // --- CORRECTED BILLBOARD ROTATION (Maintains Human Actor's upright orientation) ---
        const cameraQuaternion = new THREE.Quaternion();
        camera.getWorldQuaternion(cameraQuaternion);
        const rotationMatrix = new THREE.Matrix4().makeRotationFromQuaternion(cameraQuaternion);
        const rotation = new THREE.Euler(0, 0, 0, 'YXZ').setFromRotationMatrix(rotationMatrix);
        const flatRotationQuaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotation.y);

        humanActor.quaternion.copy(flatRotationQuaternion);
    }

    renderer.render(scene, camera);
}

// --- Window Resize Handler ---
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// Start the environment
init();