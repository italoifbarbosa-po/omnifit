/**
 * omnifit-scene.ts
 * Motor 3D — Visualização Arquitetônica com Sistema de Layouts
 *
 * Features:
 * - RoomEnvironment (IBL — reflexos realistas sem HDRI externo)
 * - MeshPhysicalMaterial com PBR (vidro, madeira, concreto, metal)
 * - Modelo 3D da planta real (cômodos reais)
 * - OrbitControls profissional (rotação suave, zoom, pan)
 * - GLTFLoader para .glb/.gltf (com Draco)
 * - IFCLoader para .ifc (com web-ifc WASM)
 * - Sistema de 3 Layouts com animação de partículas (dissolve → rebuild)
 * - Layers: Model / Architectural / X-Ray / Heatmap / SitePrep / Drone
 */

import * as THREE from 'three';
import { WallData } from './omnifit-engines';
import { LayoutRoomDef, ALL_LAYOUTS } from './omnifit-data';

// ── Imports dinâmicos (SSR-safe) ────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _GLTFLoaderClass: any = null;
async function getGLTFLoader() {
    if (!_GLTFLoaderClass) {
        const mod = await import('three/examples/jsm/loaders/GLTFLoader.js');
        _GLTFLoaderClass = mod.GLTFLoader;
    }
    return _GLTFLoaderClass;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _DRACOLoaderClass: any = null;
async function getDRACOLoader() {
    if (!_DRACOLoaderClass) {
        const mod = await import('three/examples/jsm/loaders/DRACOLoader.js');
        _DRACOLoaderClass = mod.DRACOLoader;
    }
    return _DRACOLoaderClass;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _IFCLoaderClass: any = null;
async function getIFCLoader() {
    if (!_IFCLoaderClass) {
        const mod = await import('web-ifc-three/IFCLoader');
        _IFCLoaderClass = mod.IFCLoader;
    }
    return _IFCLoaderClass;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _OrbitControlsClass: any = null;
async function getOrbitControls() {
    if (!_OrbitControlsClass) {
        const mod = await import('three/examples/jsm/controls/OrbitControls.js');
        _OrbitControlsClass = mod.OrbitControls;
    }
    return _OrbitControlsClass;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _RoomEnvironmentClass: any = null;
async function getRoomEnvironment() {
    if (!_RoomEnvironmentClass) {
        const mod = await import('three/examples/jsm/environments/RoomEnvironment.js');
        _RoomEnvironmentClass = mod.RoomEnvironment;
    }
    return _RoomEnvironmentClass;
}

// ── TIPOS ──────────────────────────────────────────────────
export type ViewLayer = 'architectural' | 'xray' | 'heatmap' | 'siteprep' | 'model';

export type ModelStatus = 'idle' | 'loading' | 'loaded' | 'error';
export type ModelFormat = 'ifc' | 'glb' | 'gltf';

export interface ModelFeedback {
    status: ModelStatus;
    message?: string;
    progress?: number;
    detail?: string;
}

export type LayoutTransitionState = 'idle' | 'dissolving' | 'rebuilding';

interface ModelNormalizationInfo {
    widthM: number;
    heightM: number;
    depthM: number;
    scaleApplied: number;
    meshCount: number;
    materialCount: number;
}

// ── MATERIAIS PREMIUM REUTILIZÁVEIS ─────────────────────────
function createMaterials() {
    return {
        wall: new THREE.MeshPhysicalMaterial({
            color: 0xf5f0eb, roughness: 0.6, metalness: 0.0, clearcoat: 0.05, clearcoatRoughness: 0.3,
        }),
        wallInner: new THREE.MeshPhysicalMaterial({
            color: 0xe8e0d4, roughness: 0.7, metalness: 0.0,
        }),
        glass: new THREE.MeshPhysicalMaterial({
            color: 0xc8dce8, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.3,
            transmission: 0.92, ior: 1.52, thickness: 0.5, side: THREE.DoubleSide,
        }),
        floorInternal: new THREE.MeshPhysicalMaterial({
            color: 0xd4c5b2, roughness: 0.25, metalness: 0.05, clearcoat: 0.3, clearcoatRoughness: 0.15,
        }),
        deck: new THREE.MeshPhysicalMaterial({
            color: 0x8b6e4e, roughness: 0.75, metalness: 0.0,
        }),
        concrete: new THREE.MeshPhysicalMaterial({
            color: 0xb8b0a8, roughness: 0.85, metalness: 0.02,
        }),
        metal: new THREE.MeshPhysicalMaterial({
            color: 0x2d2d2d, roughness: 0.15, metalness: 0.95,
        }),
        pool: new THREE.MeshPhysicalMaterial({
            color: 0x0891b2, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.7,
            transmission: 0.6, ior: 1.33, thickness: 1,
        }),
        terrain: new THREE.MeshStandardMaterial({
            color: 0x4a7a4a, roughness: 0.95, metalness: 0,
        }),
        sidewalk: new THREE.MeshStandardMaterial({
            color: 0x94a3b8, roughness: 0.75, metalness: 0.02,
        }),
    };
}

// ── CLASSE PRINCIPAL ────────────────────────────────────────
export class OmniFitScene {
    private scene: THREE.Scene;
    private camera: THREE.PerspectiveCamera;
    private renderer!: THREE.WebGLRenderer;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private controls: any = null;
    private animFrameId: number = 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private pmremGenerator: any = null;

    // Layers
    private layerModel: THREE.Group = new THREE.Group();   // modelo importado (IFC/GLB)
    private layerArch: THREE.Group = new THREE.Group();     // modelo procedural (cômodos)
    private layerXRay: THREE.Group = new THREE.Group();
    private layerHeatmap: THREE.Group = new THREE.Group();
    private layerSitePrep: THREE.Group = new THREE.Group();
    private layerDrone: THREE.Group = new THREE.Group();

    private activeLayers: Set<ViewLayer | 'drone'> = new Set(['architectural', 'siteprep', 'model']);

    // Layout system
    private currentLayoutIndex: number = 0;
    private layoutTransitionState: LayoutTransitionState = 'idle';
    private particleSystem: THREE.Points | null = null;
    private transitionAnimId: number = 0;

    private mats = createMaterials();

    // lot dimensions (default Coração de Maria)
    private loteWidthM: number = 20;
    private loteDepthM: number = 40;

    constructor() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xd9e4ef);
        this.scene.fog = new THREE.Fog(0xd9e4ef, 60, 180);

        this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
        this.camera.position.set(25, 18, 35);
        this.camera.lookAt(0, 2, 0);

        this.setupLights();

        this.scene.add(this.layerModel);
        this.scene.add(this.layerSitePrep);
        this.scene.add(this.layerArch);
        this.scene.add(this.layerXRay);
        this.scene.add(this.layerHeatmap);
        this.scene.add(this.layerDrone);
    }

    private setupLights() {
        const hemi = new THREE.HemisphereLight(0x87ceeb, 0x8b6e4e, 0.8);
        this.scene.add(hemi);

        const sun = new THREE.DirectionalLight(0xfff5d6, 3.0);
        sun.position.set(20, 35, -15);
        sun.castShadow = true;
        sun.shadow.mapSize.width = 2048;
        sun.shadow.mapSize.height = 2048;
        sun.shadow.camera.near = 1;
        sun.shadow.camera.far = 100;
        sun.shadow.camera.left = -30;
        sun.shadow.camera.right = 30;
        sun.shadow.camera.top = 30;
        sun.shadow.camera.bottom = -30;
        sun.shadow.bias = -0.0002;
        this.scene.add(sun);

        const fill = new THREE.DirectionalLight(0x8ab4f8, 0.5);
        fill.position.set(-15, 10, 20);
        this.scene.add(fill);

        const accent = new THREE.PointLight(0xffd280, 0.8, 30, 2);
        accent.position.set(0, 4, 6);
        this.scene.add(accent);
    }

    // ── INIT ────────────────────────────────────────────────
    async init(canvas: HTMLCanvasElement) {
        this.renderer = new THREE.WebGLRenderer({
            canvas, antialias: true, alpha: false,
            preserveDrawingBuffer: true, // needed for screenshot
        });
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFShadowMap;
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.1;
        this.resize(canvas.clientWidth, canvas.clientHeight);

        const RoomEnv = await getRoomEnvironment();
        this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
        const envScene = new RoomEnv();
        const envMap = this.pmremGenerator.fromScene(envScene, 0.04).texture;
        this.scene.environment = envMap;
        envScene.dispose?.();

        const OC = await getOrbitControls();
        this.controls = new OC(this.camera, canvas);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.06;
        this.controls.minDistance = 3;
        this.controls.maxDistance = 80;
        this.controls.maxPolarAngle = Math.PI / 2.15;
        this.controls.target.set(0, 2, 2);
        this.controls.enablePan = true;
        this.controls.panSpeed = 0.8;
        this.controls.autoRotate = true;
        this.controls.autoRotateSpeed = 0.4;
        this.controls.update();
    }

    resize(w: number, h: number) {
        if (!this.renderer) return;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h, false);
    }

    // ══════════════════════════════════════════════════════════
    // SITE PREP (Terreno + Canteiro)
    // ══════════════════════════════════════════════════════════
    drawSitePrep(lotW?: number, lotD?: number) {
        const w = lotW ?? this.loteWidthM;
        const d = lotD ?? this.loteDepthM;
        this.layerSitePrep.clear();

        const groundGeo = new THREE.PlaneGeometry(200, 200);
        const groundMat = new THREE.MeshStandardMaterial({ color: 0x7ab55c, roughness: 0.95 });
        const ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.05;
        ground.receiveShadow = true;
        this.layerSitePrep.add(ground);

        const loteGeo = new THREE.PlaneGeometry(w, d);
        const lote = new THREE.Mesh(loteGeo, this.mats.terrain);
        lote.rotation.x = -Math.PI / 2;
        lote.position.y = 0.01;
        lote.receiveShadow = true;
        this.layerSitePrep.add(lote);

        const sidewalkGeo = new THREE.BoxGeometry(w + 4, 0.15, 3);
        const sidewalk = new THREE.Mesh(sidewalkGeo, this.mats.sidewalk);
        sidewalk.position.set(0, 0.075, d / 2 + 1.5);
        sidewalk.receiveShadow = true;
        this.layerSitePrep.add(sidewalk);

        const streetGeo = new THREE.PlaneGeometry(w + 20, 8);
        const streetMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.85 });
        const street = new THREE.Mesh(streetGeo, streetMat);
        street.rotation.x = -Math.PI / 2;
        street.position.set(0, 0.02, d / 2 + 7);
        street.receiveShadow = true;
        this.layerSitePrep.add(street);

        const wallMat = new THREE.MeshStandardMaterial({ color: 0xb8a696, roughness: 0.8 });
        [-w / 2, w / 2].forEach(x => {
            const wallGeo = new THREE.BoxGeometry(0.2, 2.5, d);
            const wall = new THREE.Mesh(wallGeo, wallMat);
            wall.position.set(x, 1.25, 0);
            wall.castShadow = true;
            wall.receiveShadow = true;
            this.layerSitePrep.add(wall);
        });

        const backWallGeo = new THREE.BoxGeometry(w, 2.5, 0.2);
        const backWall = new THREE.Mesh(backWallGeo, wallMat);
        backWall.position.set(0, 1.25, -d / 2);
        backWall.castShadow = true;
        this.layerSitePrep.add(backWall);
    }

    // ══════════════════════════════════════════════════════════
    // MODELO ARQUITETÔNICO (desenha cômodos de um Layout)
    // ══════════════════════════════════════════════════════════
    drawBuilding(layoutIndex?: number) {
        this.layerArch.clear();
        const rooms = ALL_LAYOUTS[layoutIndex ?? this.currentLayoutIndex];
        if (!rooms) return;
        this._buildRooms(rooms, this.layerArch);
    }

    private _buildRooms(rooms: LayoutRoomDef[], targetGroup: THREE.Group) {
        rooms.forEach(room => {
            // PISO
            const floorGeo = new THREE.BoxGeometry(room.w, 0.12, room.d);
            let floorMat = this.mats.floorInternal;
            if (room.floorType === 'deck') floorMat = this.mats.deck;
            if (room.floorType === 'pool') floorMat = this.mats.pool;

            const floor = new THREE.Mesh(floorGeo, floorMat);
            floor.position.set(room.x, 0.06, room.z);
            floor.receiveShadow = true;
            targetGroup.add(floor);

            if (room.floorType === 'pool') return;

            // PAREDES
            const wallMat = room.wallColor
                ? new THREE.MeshPhysicalMaterial({ color: room.wallColor, roughness: 0.6, metalness: 0 })
                : this.mats.wall;

            const wallThickness = 0.15;
            const sides = [
                { pos: [room.x, room.h / 2, room.z + room.d / 2], size: [room.w, room.h, wallThickness], hasWindow: true },
                { pos: [room.x, room.h / 2, room.z - room.d / 2], size: [room.w, room.h, wallThickness], hasWindow: false },
                { pos: [room.x - room.w / 2, room.h / 2, room.z], size: [wallThickness, room.h, room.d], hasWindow: false },
                { pos: [room.x + room.w / 2, room.h / 2, room.z], size: [wallThickness, room.h, room.d], hasWindow: true },
            ];

            sides.forEach(({ pos, size, hasWindow }) => {
                if (hasWindow && room.h > 2.5) {
                    const lowerH = 1.0;
                    const windowH = Math.min(room.h - 1.5, 2.2);
                    const upperH = room.h - lowerH - windowH;

                    const lGeo = new THREE.BoxGeometry(size[0], lowerH, size[2]);
                    const lMesh = new THREE.Mesh(lGeo, wallMat);
                    lMesh.position.set(pos[0], lowerH / 2, pos[2]);
                    lMesh.castShadow = true;
                    lMesh.receiveShadow = true;
                    targetGroup.add(lMesh);

                    const gGeo = new THREE.BoxGeometry(size[0], windowH, 0.02);
                    const gMesh = new THREE.Mesh(gGeo, this.mats.glass);
                    gMesh.position.set(pos[0], lowerH + windowH / 2, pos[2]);
                    targetGroup.add(gMesh);

                    const frameGeo = new THREE.BoxGeometry(size[0], 0.04, 0.06);
                    const frameMat = this.mats.metal;
                    [lowerH, lowerH + windowH].forEach(y => {
                        const frame = new THREE.Mesh(frameGeo, frameMat);
                        frame.position.set(pos[0], y, pos[2]);
                        targetGroup.add(frame);
                    });

                    if (upperH > 0.1) {
                        const uGeo = new THREE.BoxGeometry(size[0], upperH, size[2]);
                        const uMesh = new THREE.Mesh(uGeo, wallMat);
                        uMesh.position.set(pos[0], room.h - upperH / 2, pos[2]);
                        uMesh.castShadow = true;
                        targetGroup.add(uMesh);
                    }
                } else {
                    const wGeo = new THREE.BoxGeometry(size[0], size[1], size[2]);
                    const wMesh = new THREE.Mesh(wGeo, wallMat);
                    wMesh.position.set(pos[0], pos[1], pos[2]);
                    wMesh.castShadow = true;
                    wMesh.receiveShadow = true;
                    targetGroup.add(wMesh);
                }
            });

            // LAJE/TETO
            const roofGeo = new THREE.BoxGeometry(room.w + 0.3, 0.2, room.d + 0.3);
            const roof = new THREE.Mesh(roofGeo, this.mats.concrete);
            roof.position.set(room.x, room.h, room.z);
            roof.castShadow = true;
            roof.receiveShadow = true;
            targetGroup.add(roof);
        });
    }

    // ══════════════════════════════════════════════════════════
    // SISTEMA DE TRANSIÇÃO DE LAYOUTS (Dissolve → Rebuild)
    // ══════════════════════════════════════════════════════════
    getLayoutTransitionState(): LayoutTransitionState {
        return this.layoutTransitionState;
    }

    getCurrentLayoutIndex(): number {
        return this.currentLayoutIndex;
    }

    /**
     * Transição animada entre layouts.
     * 1. Coleta posições dos vértices do layout atual
     * 2. Dissolve em partículas que flutuam aleatoriamente
     * 3. Reconstrói partículas convergindo para posições do novo layout
     * 4. Finaliza mostrando o novo layout sólido
     */
    async transitionToLayout(
        targetIndex: number,
        onProgress?: (state: LayoutTransitionState, progress: number) => void,
    ): Promise<void> {
        if (targetIndex === this.currentLayoutIndex) return;
        if (this.layoutTransitionState !== 'idle') return;
        if (targetIndex < 0 || targetIndex >= ALL_LAYOUTS.length) return;

        // ── DISSOLVE A PARTIR DA GEOMETRIA REAL ──
        // Para ficar impressionante, vamos extrair os vértices reais do modelo importado ou dos cômodos
        const getVoxelPositions = (layoutIdx: number): Float32Array => {
            if (layoutIdx === 0 && this.layerModel.children.length > 0) {
                // Se for o layout Original (0) e tiver modelo importado, extrai pontos dele!
                const points: number[] = [];
                this.layerModel.traverse((child) => {
                    if (child instanceof THREE.Mesh && child.geometry) {
                        const pos = child.geometry.attributes.position;
                        if (!pos) return;
                        const wMat = child.matrixWorld;
                        const v = new THREE.Vector3();
                        // Pega uma amostra de vértices (para não explodir a memória)
                        const step = Math.max(1, Math.floor(pos.count / 2000));
                        for (let i = 0; i < pos.count; i += step) {
                            v.fromBufferAttribute(pos, i).applyMatrix4(wMat);
                            points.push(v.x, v.y, v.z);
                        }
                    }
                });
                if (points.length > 0) return new Float32Array(points);
            }

            // Fallback: modelo procedural
            const rooms = ALL_LAYOUTS[layoutIdx] || ALL_LAYOUTS[0];
            const points: number[] = [];
            rooms.forEach(room => {
                const count = 1000; // pontos por comodo
                for (let i = 0; i < count; i++) {
                    points.push(
                        room.x + (Math.random() - 0.5) * (room.w || 5),
                        (Math.random()) * (room.h || 3),
                        room.z + (Math.random() - 0.5) * (room.d || 5)
                    );
                }
            });
            return new Float32Array(points);
        };

        const fromPositions = getVoxelPositions(this.currentLayoutIndex);
        const toPositions = getVoxelPositions(targetIndex);

        const totalParticles = Math.max(fromPositions.length / 3, toPositions.length / 3);
        const MAX_PARTICLES = 60000; // Limite seguro para performance
        const pCount = Math.min(totalParticles, MAX_PARTICLES);

        const startArr = new Float32Array(pCount * 3);
        const targetArr = new Float32Array(pCount * 3);
        const colorArr = new Float32Array(pCount * 3);
        const velArr = new Float32Array(pCount * 3);

        for (let i = 0; i < pCount; i++) {
            const idx = i * 3;
            // Proporcional sampling para "from"
            const fromTotal = fromPositions.length / 3;
            const fromObjIdx = Math.floor((i / pCount) * fromTotal);
            const fSrc = fromObjIdx * 3;
            
            startArr[idx] = fromPositions[fSrc];
            startArr[idx + 1] = fromPositions[fSrc + 1];
            startArr[idx + 2] = fromPositions[fSrc + 2];

            // Proporcional sampling para "to"
            const toTotal = toPositions.length / 3;
            const toObjIdx = Math.floor((i / pCount) * toTotal);
            const tSrc = toObjIdx * 3;
            
            targetArr[idx] = toPositions[tSrc];
            targetArr[idx + 1] = toPositions[tSrc + 1];
            targetArr[idx + 2] = toPositions[tSrc + 2];

            // Velocity (dissolve direction)
            velArr[idx] = (Math.random() - 0.5) * 0.2;
            velArr[idx + 1] = Math.random() * 0.1 + 0.05;
            velArr[idx + 2] = (Math.random() - 0.5) * 0.2;

            // Color (cyberpunk/hologram style depending on layout)
            colorArr[idx] = targetIndex === 1 ? 0.3 : 0.8;       // R
            colorArr[idx + 1] = targetIndex === 2 ? 0.8 : 0.3;   // G
            colorArr[idx + 2] = targetIndex === 0 ? 0.3 : 0.9;   // B
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(startArr, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colorArr, 3));

        const material = new THREE.PointsMaterial({
            size: 0.15,
            vertexColors: true,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });

        this.particleSystem = new THREE.Points(geometry, material);
        this.scene.add(this.particleSystem);

        // Hide real models
        this.layerArch.visible = false;
        this.layerModel.visible = false;
        this.layoutTransitionState = 'dissolving';

        await this._animatePhase(
            startArr, velArr, pCount,
            1200, 'dissolve', material,
            (progress) => onProgress?.('dissolving', progress)
        );

        this.layoutTransitionState = 'rebuilding';

        // Prepara scatter array para rebuild (usando a posicao atual do dissolve)
        const scatteredArr = new Float32Array(startArr.length);
        const currentPos = geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < currentPos.array.length; i++) {
            scatteredArr[i] = currentPos.array[i];
        }

        await this._animatePhase(
            scatteredArr, targetArr, pCount,
            1500, 'rebuild', material,
            (progress) => onProgress?.('rebuilding', progress)
        );

        // CLEANUP
        this.scene.remove(this.particleSystem);
        geometry.dispose();
        material.dispose();
        this.particleSystem = null;

        // Mostrar layout novo
        this.currentLayoutIndex = targetIndex;
        if (targetIndex === 0 && this.layerModel.children.length > 0) {
            this.layerModel.visible = true; // Volta o arquivo carregado
        } else {
            this.drawBuilding(targetIndex); 
            this.layerArch.visible = true; // Mostra procedural
        }

        this.layoutTransitionState = 'idle';
        onProgress?.('idle', 100);
    }

    private _collectRoomCenters(rooms: LayoutRoomDef[]): THREE.Vector3[] {
        return rooms.map(r => new THREE.Vector3(r.x, (r.h || 3) / 2, r.z));
    }

    private _animatePhase(
        startPositions: Float32Array,
        targetOrVelocities: Float32Array,
        totalParticles: number,
        durationMs: number,
        mode: 'dissolve' | 'rebuild',
        material: THREE.PointsMaterial,
        onProgress?: (progress: number) => void,
    ): Promise<void> {
        return new Promise((resolve) => {
            if (!this.particleSystem) { resolve(); return; }

            const posAttr = this.particleSystem.geometry.getAttribute('position') as THREE.BufferAttribute;
            const startTime = performance.now();

            const animate = () => {
                const elapsed = performance.now() - startTime;
                const t = Math.min(elapsed / durationMs, 1);
                const eased = mode === 'dissolve'
                    ? this._easeOutCubic(t)
                    : this._easeInOutQuart(t);

                for (let i = 0; i < totalParticles * 3; i += 3) {
                    if (mode === 'dissolve') {
                        // Float away with velocity
                        posAttr.array[i] = startPositions[i] + targetOrVelocities[i] * elapsed * 0.01;
                        posAttr.array[i + 1] = startPositions[i + 1] + targetOrVelocities[i + 1] * elapsed * 0.01;
                        posAttr.array[i + 2] = startPositions[i + 2] + targetOrVelocities[i + 2] * elapsed * 0.01;
                    } else {
                        // Converge to target positions
                        posAttr.array[i] = THREE.MathUtils.lerp(startPositions[i], targetOrVelocities[i], eased);
                        posAttr.array[i + 1] = THREE.MathUtils.lerp(startPositions[i + 1], targetOrVelocities[i + 1], eased);
                        posAttr.array[i + 2] = THREE.MathUtils.lerp(startPositions[i + 2], targetOrVelocities[i + 2], eased);
                    }
                }
                posAttr.needsUpdate = true;

                // Opacity animation
                if (mode === 'dissolve') {
                    material.opacity = Math.max(0.1, 0.9 - eased * 0.6);
                } else {
                    material.opacity = 0.3 + eased * 0.6;
                }

                onProgress?.(Math.round(t * 100));

                if (t < 1) {
                    this.transitionAnimId = requestAnimationFrame(animate);
                } else {
                    resolve();
                }
            };

            this.transitionAnimId = requestAnimationFrame(animate);
        });
    }

    private _easeOutCubic(t: number): number {
        return 1 - Math.pow(1 - t, 3);
    }

    private _easeInOutQuart(t: number): number {
        return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
    }

    // ══════════════════════════════════════════════════════════
    // VOLUMETRIA CONCEITUAL PARAMÉTRICA (Fallback sem arquivo)
    // ══════════════════════════════════════════════════════════
    drawProceduralBlocks(builtArea: number) {
        this.layerModel.clear();

        const glassMat = new THREE.MeshPhysicalMaterial({
            color: 0x818cf8, transparent: true, opacity: 0.6, roughness: 0.1, metalness: 0.1,
            transmission: 0.8, thickness: 0.5, clearcoat: 1.0, clearcoatRoughness: 0.1,
        });

        const edgeMat = new THREE.LineBasicMaterial({
            color: 0xaef2ff, transparent: true, opacity: 0.8, linewidth: 2,
        });

        const rooms = ALL_LAYOUTS[this.currentLayoutIndex];
        rooms.forEach((room, idx) => {
            const h = room.h || 3;
            const ratio = Math.sqrt(Math.max(builtArea, 100) / 326);
            const w = room.w * ratio;
            const d = room.d * ratio;

            const geo = new THREE.BoxGeometry(w, h, d);
            const mesh = new THREE.Mesh(geo, glassMat);

            const edgesGeo = new THREE.EdgesGeometry(geo);
            const edges = new THREE.LineSegments(edgesGeo, edgeMat);
            mesh.add(edges);

            mesh.position.set(room.x * ratio, h / 2, room.z * ratio);
            mesh.userData = { baseY: mesh.position.y, delay: idx * 0.2 };

            this.layerModel.add(mesh);
        });

        const ratio = Math.sqrt(Math.max(builtArea, 100) / 326);
        const emitterGeo = new THREE.PlaneGeometry(30 * ratio, 40 * ratio);
        const emitterMat = new THREE.MeshBasicMaterial({
            color: 0x3b82f6, transparent: true, opacity: 0.1, side: THREE.DoubleSide,
        });
        const emitter = new THREE.Mesh(emitterGeo, emitterMat);
        emitter.rotation.x = Math.PI / 2;
        emitter.position.y = 0.02;

        const gridHelper = new THREE.GridHelper(40, 40, 0x3b82f6, 0x1e3a8a);
        gridHelper.position.y = 0.03;
        gridHelper.material.opacity = 0.2;
        gridHelper.material.transparent = true;

        this.layerModel.add(emitter);
        this.layerModel.add(gridHelper);
    }

    // ══════════════════════════════════════════════════════════
    // MEP X-RAY
    // ══════════════════════════════════════════════════════════
    drawMEP(pipes: { points: THREE.Vector3[], type: 'water' | 'electric' }[]) {
        this.layerXRay.clear();
        pipes.forEach(p => {
            const curve = new THREE.CatmullRomCurve3(p.points);
            const geo = new THREE.TubeGeometry(curve, 20, 0.06, 8, false);
            const mat = new THREE.MeshBasicMaterial({
                color: p.type === 'water' ? 0x38bdf8 : 0xfbbf24,
                transparent: true, opacity: 0.85,
            });
            this.layerXRay.add(new THREE.Mesh(geo, mat));
        });
    }

    // ══════════════════════════════════════════════════════════
    // FINANCIAL HEATMAP
    // ══════════════════════════════════════════════════════════
    drawHeatmap(walls: WallData[], costPerM2: number) {
        this.layerHeatmap.clear();
        const maxCost = 8000;
        const rooms = ALL_LAYOUTS[this.currentLayoutIndex];
        rooms.forEach(room => {
            const t = Math.min(costPerM2 / maxCost, 1);
            const color = new THREE.Color().setHSL((1 - t) * 0.33, 0.9, 0.5);
            const geo = new THREE.BoxGeometry(room.w + 0.1, room.h + 0.1, room.d + 0.1);
            const mat = new THREE.MeshBasicMaterial({
                color, transparent: true, opacity: 0.22, side: THREE.DoubleSide,
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(room.x, room.h / 2, room.z);
            this.layerHeatmap.add(mesh);
        });
    }

    // ══════════════════════════════════════════════════════════
    // CAMPO GRANDE: DRONE (Imagem + Vídeo)
    // ══════════════════════════════════════════════════════════
    drawCampoGrandeDrone() {
        this.clearAll();
        this.layerDrone.clear();

        const geo = new THREE.PlaneGeometry(150, 150);
        const loader = new THREE.TextureLoader();

        const texture = loader.load('/Projects/Campo%20Grande/campo%20grande%20de%20cima.jpeg', (tex) => {
            tex.anisotropy = 16;
            tex.colorSpace = THREE.SRGBColorSpace;
        });

        const mat = new THREE.MeshStandardMaterial({
            map: texture, roughness: 0.8, metalness: 0.1,
        });

        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.y = 0.05;
        mesh.receiveShadow = true;

        this.layerDrone.add(mesh);
        this.activeLayers.add('drone');
        this.layerDrone.visible = true;

        this.camera.position.set(40, 60, 40);
        if (this.controls) {
            this.controls.target.set(0, 0, 0);
            this.controls.update();
        }
    }

    clearAll() {
        this.layerArch.clear();
        this.layerModel.clear();
        this.layerXRay.clear();
        this.layerHeatmap.clear();
        this.layerSitePrep.clear();
        this.layerDrone.clear();
        this.activeLayers.clear();
    }

    // ══════════════════════════════════════════════════════════
    // INTERATIVIDADE PARAMÉTRICA
    // ══════════════════════════════════════════════════════════
    updateScale(builtArea: number) {
        const scale = Math.sqrt(Math.max(builtArea, 100) / 326);
        this.layerArch.scale.set(scale, 1, scale);
        this.layerXRay.scale.set(scale, 1, scale);
        this.layerHeatmap.scale.set(scale, 1, scale);
    }

    // ══════════════════════════════════════════════════════════
    // TOGGLE DE LAYERS
    // ══════════════════════════════════════════════════════════
    setLayerVisible(layer: ViewLayer, visible: boolean) {
        if (visible) this.activeLayers.add(layer);
        else this.activeLayers.delete(layer);
        this.layerModel.visible = this.activeLayers.has('model');
        this.layerArch.visible = this.activeLayers.has('architectural');
        this.layerXRay.visible = this.activeLayers.has('xray');
        this.layerHeatmap.visible = this.activeLayers.has('heatmap');
        this.layerSitePrep.visible = this.activeLayers.has('siteprep');
    }

    isLayerActive(layer: ViewLayer) {
        return this.activeLayers.has(layer);
    }

    // ══════════════════════════════════════════════════════════
    // IMPORTAÇÃO DE MODELOS: IFC + GLB/GLTF
    // ══════════════════════════════════════════════════════════
    private detectFormat(name: string): ModelFormat | null {
        const lower = name.toLowerCase();
        if (lower.endsWith('.ifc')) return 'ifc';
        if (lower.endsWith('.glb')) return 'glb';
        if (lower.endsWith('.gltf')) return 'gltf';
        return null;
    }

    private fitAndCenterModel(model: THREE.Object3D, format: ModelFormat): ModelNormalizationInfo {
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const width = Math.max(size.x, 0.001);
        const height = Math.max(size.y, 0.001);
        const depth = Math.max(size.z, 0.001);
        const footprint = Math.max(width, depth, 0.001);
        const lotSpan = Math.max(Math.min(this.loteWidthM, this.loteDepthM), 1);

        const fitScale = (lotSpan * 0.86) / footprint;
        const nativeScale = 1;
        const glbNeedsRescale = footprint > lotSpan * 3 || footprint < lotSpan * 0.1;
        const formatScaleHint = format === 'ifc'
            ? fitScale
            : (glbNeedsRescale ? fitScale : nativeScale);
        const scale = THREE.MathUtils.clamp(formatScaleHint, 0.0001, 1200);

        model.position.sub(center);
        model.scale.setScalar(scale);
        model.updateMatrixWorld(true);

        const alignedBox = new THREE.Box3().setFromObject(model);
        const minY = alignedBox.min.y;
        model.position.y += -minY + 0.02;
        model.updateMatrixWorld(true);

        let meshCount = 0;
        const materialSet = new Set<string>();
        model.traverse((child: THREE.Object3D) => {
            if (!(child instanceof THREE.Mesh)) return;
            meshCount += 1;
            const childMaterials = Array.isArray(child.material) ? child.material : [child.material];
            childMaterials.forEach((mat, idx) => {
                if (!mat) return;
                materialSet.add(`${mat.type}-${mat.name || 'unnamed'}-${idx}`);
            });
        });

        return {
            widthM: Number((width * scale).toFixed(2)),
            heightM: Number((height * scale).toFixed(2)),
            depthM: Number((depth * scale).toFixed(2)),
            scaleApplied: Number(scale.toFixed(4)),
            meshCount,
            materialCount: materialSet.size,
        };
    }

    private prepareModel(model: THREE.Object3D, format: ModelFormat): ModelNormalizationInfo {
        const info = this.fitAndCenterModel(model, format);

        model.traverse((child: THREE.Object3D) => {
            if (child instanceof THREE.Mesh) {
                child.castShadow = true;
                child.receiveShadow = true;

                const materials = Array.isArray(child.material) ? child.material : [child.material];
                materials.forEach(mat => {
                    if (!mat) return;
                    if (format === 'ifc' && 'side' in mat) mat.side = THREE.DoubleSide;
                    if ('envMapIntensity' in mat) {
                        (mat as THREE.MeshStandardMaterial).envMapIntensity = 1.0;
                    }
                    if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
                        mat.roughness = Math.max(mat.roughness, 0.1);
                        mat.metalness = Math.min(mat.metalness, 0.9);
                    }
                    if (mat.transparent && mat.opacity < 1.0) {
                        mat.depthWrite = false;
                        mat.alphaTest = 0.05;
                    }
                    if ('color' in mat && (mat as THREE.MeshStandardMaterial).map) {
                        (mat as THREE.MeshStandardMaterial).color.setHex(0xffffff);
                    }
                });
            }
        });

        return info;
    }

    private mountImportedModel(model: THREE.Object3D, format: ModelFormat): ModelNormalizationInfo {
        this.layerArch.clear();
        this.layerModel.clear();
        const info = this.prepareModel(model, format);
        this.layerModel.add(model);
        this.activeLayers.add('model');
        this.layerModel.visible = true;
        if (this.controls) this.controls.autoRotate = false;
        return info;
    }

    async loadReferenceModel(
        file: File,
        onStatus?: (feedback: ModelFeedback) => void,
    ): Promise<void> {
        const format = this.detectFormat(file.name);
        if (!format) {
            onStatus?.({
                status: 'error', progress: 0,
                message: '❌ Formato inválido. Use .ifc, .glb ou .gltf.',
                detail: 'Formatos aceitos: IFC (Revit), GLB e GLTF.'
            });
            return;
        }

        onStatus?.({
            status: 'loading', progress: 3,
            message: `Preparando importador ${format.toUpperCase()}...`,
            detail: `Arquivo: ${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB`
        });
        this.layerArch.clear();

        try {
            const objectURL = URL.createObjectURL(file);

            if (format === 'ifc') {
                const IFCLoaderClass = await getIFCLoader();
                const loader = new IFCLoaderClass();

                if (loader.ifcManager) {
                    const absoluteWasmPath = `${window.location.origin}/wasm/`;
                    await loader.ifcManager.setWasmPath(absoluteWasmPath);

                    if ((loader.ifcManager as any).ifcAPI) {
                        (loader.ifcManager as any).ifcAPI.setWasmPath(absoluteWasmPath);
                    }
                    if (typeof (loader.ifcManager as any).useWebWorkers === 'function') {
                        (loader.ifcManager as any).useWebWorkers(false);
                    }

                    try {
                        const wasmRes = await fetch(`${absoluteWasmPath}web-ifc.wasm`);
                        if (!wasmRes.ok) throw new Error(`WASM status: ${wasmRes.status}`);
                    } catch (e) {
                        console.warn('[OmniFitScene] WASM pre-load failed, continuing...', e);
                    }
                }

                return await new Promise((resolve, reject) => {
                    loader.load(
                        objectURL,
                        (ifcModel: THREE.Object3D) => {
                            try {
                                onStatus?.({
                                    status: 'loading', progress: 85,
                                    message: 'Normalizando IFC...',
                                    detail: 'Alinhamento, escala e materiais.'
                                });
                                const info = this.mountImportedModel(ifcModel, format);
                                URL.revokeObjectURL(objectURL);
                                onStatus?.({
                                    status: 'loaded', progress: 100,
                                    message: `✅ IFC importado com sucesso`,
                                    detail: `${info.widthM}×${info.depthM}×${info.heightM}m · ${info.meshCount} malhas`
                                });
                                resolve();
                            } catch (err) {
                                reject(err);
                            }
                        },
                        (progress: ProgressEvent) => {
                            const rawPct = progress.total > 0 ? Math.round((progress.loaded / progress.total) * 100) : 50;
                            onStatus?.({
                                status: 'loading', progress: Math.round(10 + (rawPct * 0.72)),
                                message: `Carregando IFC... ${rawPct}%`,
                                detail: 'Parsing geometria BIM.'
                            });
                        },
                        (error: unknown) => {
                            URL.revokeObjectURL(objectURL);
                            const msg = error instanceof Error ? error.message : String(error ?? '');
                            onStatus?.({
                                status: 'error', progress: 0,
                                message: msg.includes('wasm') ? '❌ Erro WASM do motor IFC.' : '❌ Falha ao carregar .ifc.',
                                detail: msg.substring(0, 100)
                            });
                            reject(error);
                        }
                    );
                });
            }

            // GLB/GLTF
            const [GLTFLoaderClass, DRACOLoaderClass] = await Promise.all([
                getGLTFLoader(), getDRACOLoader()
            ]);

            const loader = new GLTFLoaderClass();
            const dracoLoader = new DRACOLoaderClass();
            const dracoPath = typeof window !== 'undefined' ? `${window.location.origin}/draco/` : '/draco/';
            dracoLoader.setDecoderPath(dracoPath);
            loader.setDRACOLoader(dracoLoader);

            return await new Promise((resolve, reject) => {
                loader.load(
                    objectURL,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (gltf: any) => {
                        onStatus?.({
                            status: 'loading', progress: 85,
                            message: `Normalizando ${format.toUpperCase()}...`,
                            detail: 'Alinhamento, escala e materiais.'
                        });
                        const info = this.mountImportedModel(gltf.scene, format);
                        URL.revokeObjectURL(objectURL);
                        onStatus?.({
                            status: 'loaded', progress: 100,
                            message: `✅ ${format.toUpperCase()} importado com sucesso`,
                            detail: `${info.widthM}×${info.depthM}×${info.heightM}m · ${info.meshCount} malhas`
                        });
                        dracoLoader.dispose();
                        resolve();
                    },
                    (progress: ProgressEvent) => {
                        const rawPct = progress.total > 0 ? Math.round((progress.loaded / progress.total) * 100) : 50;
                        onStatus?.({
                            status: 'loading', progress: Math.round(10 + (rawPct * 0.72)),
                            message: `Carregando ${format.toUpperCase()}... ${rawPct}%`,
                            detail: 'Decodificando geometria e materiais PBR.'
                        });
                    },
                    (error: unknown) => {
                        URL.revokeObjectURL(objectURL);
                        onStatus?.({
                            status: 'error', progress: 0,
                            message: `❌ Falha ao carregar .${format}.`,
                            detail: 'Verifique se o arquivo é válido.'
                        });
                        dracoLoader.dispose();
                        reject(error);
                    }
                );
            });
        } catch (err) {
            onStatus?.({
                status: 'error', progress: 0,
                message: '❌ Loader indisponível.',
                detail: 'Reinicie e valide dependências.'
            });
            throw err;
        }
    }

    clearModel() {
        this.layerModel.clear();
        this.activeLayers.delete('model');
        if (this.controls) this.controls.autoRotate = true;
    }

    // ══════════════════════════════════════════════════════════
    // SCREENSHOT
    // ══════════════════════════════════════════════════════════
    captureScreenshot(filename = 'omnifit-screenshot.png') {
        if (!this.renderer) return;
        this.renderer.render(this.scene, this.camera);
        const dataURL = this.renderer.domElement.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = dataURL;
        a.download = filename;
        a.click();
    }

    // ══════════════════════════════════════════════════════════
    // RENDER LOOP
    // ══════════════════════════════════════════════════════════
    startLoop(onFrame?: () => void) {
        const loop = () => {
            this.animFrameId = requestAnimationFrame(loop);
            this.controls?.update();
            onFrame?.();
            if (this.renderer) this.renderer.render(this.scene, this.camera);
        };
        loop();
    }

    stopLoop() { cancelAnimationFrame(this.animFrameId); }

    dispose() {
        this.stopLoop();
        cancelAnimationFrame(this.transitionAnimId);
        this.controls?.dispose();
        this.renderer?.dispose();
        this.pmremGenerator?.dispose();
    }
}
