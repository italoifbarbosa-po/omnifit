/**
 * omnifit-data.ts
 * Dataset Real: Coração de Maria, BA — 3 Layouts
 */

import { ProjectState, WallData, RoomData } from './omnifit-engines';
import * as THREE from 'three';

// ── ROOMS: dados reais dos cômodos ──────────────────────────
export const DEFAULT_ROOMS: RoomData[] = [
    { id: 'garage', label: 'Garagem (2 vagas)', floor: 'terreo', area: 42, width: 7, depth: 6, perimeter: 26, height: 3.0 },
    { id: 'living', label: 'Living & Jantar', floor: 'terreo', area: 65, width: 10, depth: 6.5, perimeter: 34, height: 5.5 },
    { id: 'kitchen', label: 'Cozinha Gourmet', floor: 'terreo', area: 25, width: 5, depth: 5, perimeter: 20, height: 3.2, isWetArea: true },
    { id: 'pantry', label: 'Dispensa', floor: 'terreo', area: 6, width: 3, depth: 2, perimeter: 10, height: 2.8 },
    { id: 'laundry', label: 'Área de Serviço', floor: 'terreo', area: 12, width: 4, depth: 3, perimeter: 14, height: 2.8, isWetArea: true },
    { id: 'lavabo', label: 'Lavabo', floor: 'terreo', area: 4, width: 2, depth: 2, perimeter: 8, height: 2.8, isWetArea: true },
    { id: 'storage', label: 'Depósito Externo', floor: 'terreo', area: 8, width: 4, depth: 2, perimeter: 12, height: 2.8 },
    { id: 'suite_master', label: 'Suíte Master (c/ Closet)', floor: 'superior', area: 35, width: 7, depth: 5, perimeter: 24, height: 3.2, isWetArea: true },
    { id: 'suite_02', label: 'Suíte Hóspedes', floor: 'superior', area: 22, width: 5.5, depth: 4, perimeter: 19, height: 2.8, isWetArea: true },
    { id: 'suite_03', label: 'Suíte 03', floor: 'superior', area: 22, width: 5.5, depth: 4, perimeter: 19, height: 2.8, isWetArea: true },
    { id: 'suite_04', label: 'Suíte 04', floor: 'superior', area: 22, width: 5.5, depth: 4, perimeter: 19, height: 2.8, isWetArea: true },
    { id: 'circulation_sup', label: 'Circulação & Home Office', floor: 'superior', area: 18, width: 6, depth: 3, perimeter: 18, height: 3.0 },
];

export const DEFAULT_WALLS: WallData[] = [
    { id: 'wall_garage', label: 'Garagem', length: 7, height: 3.0, thickness: 0.15, isStructural: false, x: -7, z: -5, color: '#c0d4e8' },
    { id: 'wall_living', label: 'Living & Jantar', length: 10, height: 5.5, thickness: 0.15, isStructural: true, x: 0, z: 0 },
    { id: 'wall_suite_master', label: 'Suíte Master', length: 7, height: 3.2, thickness: 0.15, isStructural: false, x: 4, z: -5 },
    { id: 'wall_suite_02', label: 'Suíte 02', length: 5.5, height: 2.8, thickness: 0.15, isStructural: false, x: -3, z: 4 },
    { id: 'wall_suite_03', label: 'Suíte 03', length: 5.5, height: 2.8, thickness: 0.15, isStructural: false, x: 3.5, z: 4 },
    { id: 'wall_kitchen', label: 'Cozinha Gourmet', length: 6, height: 3.2, thickness: 0.15, isStructural: false, x: 8, z: 0 },
    { id: 'wall_services', label: 'Serviços', length: 4, height: 2.8, thickness: 0.15, isStructural: false, x: -8, z: 2 },
];

export const BASELINE_STATE: ProjectState = {
    builtAreaM2: 326,
    poolAreaM2: 32,
    luxuryFactor: 1.2,
    floors: 2,
    walls: DEFAULT_WALLS,
    rooms: DEFAULT_ROOMS,
    wetAreas: ['Suíte Master', 'Suíte Hóspedes', 'Suíte 03', 'Suíte 04', 'Cozinha Gourmet', 'Área de Serviço', 'Lavabo'],
};

// Tubulações MEP pré-definidas para o viewport
export const MEP_PIPES: { points: THREE.Vector3[], type: 'water' | 'electric' }[] = [
    { type: 'water', points: [new THREE.Vector3(-6, 0.5, -3), new THREE.Vector3(0, 0.5, -3), new THREE.Vector3(4, 0.5, -5)] },
    { type: 'water', points: [new THREE.Vector3(4, 0.5, -5), new THREE.Vector3(-3, 0.5, 4), new THREE.Vector3(3.5, 0.5, 4)] },
    { type: 'electric', points: [new THREE.Vector3(-8, 2, -8), new THREE.Vector3(0, 2, 0), new THREE.Vector3(8, 2, 0)] },
    { type: 'electric', points: [new THREE.Vector3(0, 2, 0), new THREE.Vector3(4, 2, -5), new THREE.Vector3(-3, 2, 4)] },
];

// ═══════════════════════════════════════════════════════════════
// SISTEMA DE 3 LAYOUTS — Configurações de posicionamento dos cômodos
// Cada layout define posição (x, z) e dimensões (w, d, h) para cada cômodo
// ═══════════════════════════════════════════════════════════════

export interface LayoutRoomDef {
    label: string;
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    wallColor?: number;
    isWet?: boolean;
    floorType?: 'internal' | 'deck' | 'pool';
}

// ── LAYOUT 1: Original (Casa Aruanã — distribuição atual) ────
export const LAYOUT_1_ROOMS: LayoutRoomDef[] = [
    // Bloco Social (frente do lote)
    { label: 'Living & Jantar', x: 0, z: 6, w: 10, d: 7, h: 5.5, floorType: 'internal' },
    { label: 'Cozinha Gourmet', x: 6, z: 0, w: 5, d: 5, h: 3.2, isWet: true, floorType: 'internal' },
    { label: 'Lavabo', x: 5.5, z: 5, w: 2, d: 2, h: 2.8, isWet: true, wallColor: 0xd4d0cc },
    // Bloco Íntimo (fundo)
    { label: 'Suíte Master', x: -5, z: -5, w: 7, d: 6, h: 3.2, floorType: 'internal' },
    { label: 'Suíte 02', x: 2, z: -5, w: 5, d: 5, h: 2.8, floorType: 'internal' },
    { label: 'Suíte 03', x: -5, z: -12, w: 5, d: 5, h: 2.8, floorType: 'internal' },
    { label: 'Suíte 04', x: 2, z: -12, w: 5, d: 5, h: 2.8, floorType: 'internal' },
    // Serviço
    { label: 'Garagem', x: -6.5, z: 10, w: 7, d: 6, h: 3.0, floorType: 'internal', wallColor: 0xdcdcdc },
    { label: 'Área de Serviço', x: -6.5, z: 4, w: 4, d: 4, h: 2.8, isWet: true, wallColor: 0xe0ddd8 },
    // Áreas Externas
    { label: 'Varanda Gourmet', x: 0, z: 14, w: 10, d: 4, h: 3.0, floorType: 'deck' },
    { label: 'Piscina', x: -3, z: 16, w: 8, d: 4, h: 0.15, floorType: 'pool' },
];

// ── LAYOUT 2: Compacto (planta quadrada, cômodos agrupados) ──
export const LAYOUT_2_ROOMS: LayoutRoomDef[] = [
    // Bloco Social centralizado
    { label: 'Living & Jantar', x: 0, z: 0, w: 9, d: 8, h: 4.5, floorType: 'internal' },
    { label: 'Cozinha Gourmet', x: 0, z: -5, w: 6, d: 4, h: 3.2, isWet: true, floorType: 'internal' },
    { label: 'Lavabo', x: 4, z: -5, w: 2, d: 2, h: 2.8, isWet: true, wallColor: 0xd4d0cc },
    // Bloco Íntimo (lateral)
    { label: 'Suíte Master', x: -7, z: -2, w: 6, d: 6, h: 3.2, floorType: 'internal' },
    { label: 'Suíte 02', x: 7, z: -2, w: 5, d: 5, h: 2.8, floorType: 'internal' },
    { label: 'Suíte 03', x: -7, z: -9, w: 5, d: 5, h: 2.8, floorType: 'internal' },
    { label: 'Suíte 04', x: 7, z: -9, w: 5, d: 5, h: 2.8, floorType: 'internal' },
    // Serviço (atrás)
    { label: 'Garagem', x: 0, z: -10, w: 8, d: 5, h: 3.0, floorType: 'internal', wallColor: 0xdcdcdc },
    { label: 'Área de Serviço', x: -7, z: -16, w: 4, d: 3, h: 2.8, isWet: true, wallColor: 0xe0ddd8 },
    // Externas (frente)
    { label: 'Varanda Gourmet', x: 0, z: 5, w: 12, d: 3, h: 3.0, floorType: 'deck' },
    { label: 'Piscina', x: 0, z: 8, w: 10, d: 3, h: 0.15, floorType: 'pool' },
];

// ── LAYOUT 3: Linear (planta alongada/corredor no eixo Z) ─────────────
export const LAYOUT_3_ROOMS: LayoutRoomDef[] = [
    // Sequência da frente (sul, perto da rua Z=20) para o fundo (norte Z=-20)
    { label: 'Garagem', x: 0, z: 15.5, w: 6, d: 5, h: 3.0, floorType: 'internal', wallColor: 0xdcdcdc },
    { label: 'Living & Jantar', x: 0, z: 9.5, w: 6, d: 6, h: 4.5, floorType: 'internal' },
    { label: 'Cozinha Gourmet', x: 0, z: 4.0, w: 5, d: 4, h: 3.2, isWet: true, floorType: 'internal' },
    { label: 'Lavabo', x: 2, z: 0.5, w: 1.5, d: 2, h: 2.8, isWet: true, wallColor: 0xd4d0cc },
    { label: 'Área de Serviço', x: -2, z: 0.5, w: 2.5, d: 2, h: 2.8, isWet: true, wallColor: 0xe0ddd8 },
    { label: 'Circulação', x: 0, z: -2.0, w: 3, d: 2, h: 2.8, floorType: 'internal' },
    // Suítes em linha indo para o fundo
    { label: 'Suíte 02', x: 0, z: -5.5, w: 5, d: 4, h: 2.8, floorType: 'internal' },
    { label: 'Suíte 03', x: 0, z: -9.5, w: 5, d: 4, h: 2.8, floorType: 'internal' },
    { label: 'Suíte 04', x: 0, z: -13.5, w: 5, d: 4, h: 2.8, floorType: 'internal' },
    { label: 'Suíte Master', x: 0, z: -17.5, w: 6, d: 4.5, h: 3.2, floorType: 'internal' },
    // Externas (lateral)
    { label: 'Varanda Gourmet', x: 4.5, z: 4.5, w: 3, d: 10, h: 3.0, floorType: 'deck' },
    { label: 'Piscina', x: 8, z: 1, w: 3, d: 12, h: 0.15, floorType: 'pool' },
];

// Array indexado para acesso fácil
export const ALL_LAYOUTS: LayoutRoomDef[][] = [
    LAYOUT_1_ROOMS,
    LAYOUT_2_ROOMS,
    LAYOUT_3_ROOMS,
];

export const LAYOUT_NAMES = ['Original', 'Compacto', 'Linear'] as const;
export const LAYOUT_DESCRIPTIONS = [
    'Distribuição clássica — blocos social e íntimo separados',
    'Planta quadrada — cômodos agrupados, circulação mínima',
    'Planta alongada — todos os cômodos em sequência linear',
] as const;
