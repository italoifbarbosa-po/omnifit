'use client';

import dynamic from 'next/dynamic';
import { useState, useMemo, useCallback } from 'react';
import { runOmniFit, VERTICE_ODM_PARAMS } from '@/lib/omnifit-engines';
import { BASELINE_STATE, DEFAULT_ROOMS, LAYOUT_NAMES, LAYOUT_DESCRIPTIONS } from '@/lib/omnifit-data';

const OmniFitViewport = dynamic(() => import('@/components/OmniFitViewport'), { ssr: false });

const initialState = { ...BASELINE_STATE };

export default function OmniFitDashboard() {
    const [rooms, setRooms] = useState(DEFAULT_ROOMS);
    const [activeFloor, setActiveFloor] = useState<'terreo' | 'superior'>('terreo');
    const [poolArea, setPoolArea] = useState(32);
    const [activeProject, setActiveProject] = useState<'hub' | 'aruana' | 'campogrande'>('hub');
    const [showPdfReport, setShowPdfReport] = useState(false);
    const [showDroneVideo, setShowDroneVideo] = useState(false);
    const [activeLayout, setActiveLayout] = useState(0);
    const [isTransitioning, setIsTransitioning] = useState(false);

    // Layers 3D
    const [showXRay, setShowXRay] = useState(false);
    const [showHeatmap, setShowHeatmap] = useState(false);
    const [showSitePrep, setShowSitePrep] = useState(true);

    // Toggles de UI
    const [showOdmPanel, setShowOdmPanel] = useState(false);
    const [uiVisible, setUiVisible] = useState(true);

    const builtArea = useMemo(() => {
        const utilArea = rooms.reduce((acc, r) => acc + r.area, 0);
        return Math.round(utilArea * 1.15);
    }, [rooms]);

    const state = { ...initialState, builtAreaM2: builtArea, poolAreaM2: poolArea, rooms };
    const results = runOmniFit(state);
    const { monitor, structure, mep, earthworks, finishes } = results;

    const fmt = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
    const fmtM2 = (v: number) => `${fmt(v)} m²`;

    const handleLayoutChange = useCallback((idx: number) => {
        if (idx === activeLayout || isTransitioning) return;
        setIsTransitioning(true);
        setActiveLayout(idx);
    }, [activeLayout, isTransitioning]);

    const handleTransitionComplete = useCallback(() => {
        setIsTransitioning(false);
    }, []);

    return (
        <div className="relative w-screen h-screen overflow-hidden bg-[#0a0a1a] text-white font-sans selection:bg-violet-500/30">

            {/* ── PROJECT HUB (LOBBY) ─────────────────────────────────── */}
            {activeProject === 'hub' && (
                <div className="absolute inset-0 z-[100] flex items-center justify-center bg-[#05050a]/90 backdrop-blur-2xl pointer-events-auto transition-opacity duration-700">
                    <div className="w-full max-w-4xl p-8">
                        <h1 className="text-3xl font-black text-white text-center mb-2 tracking-tight">Selecione o Projeto</h1>
                        <p className="text-white/40 text-center mb-12 text-sm uppercase tracking-widest font-bold">Workspace · Vértice Inteligência</p>

                        <div className="grid grid-cols-2 gap-8">
                            {/* CARD A: CASA ARUANÃ */}
                            <button
                                onClick={() => setActiveProject('aruana')}
                                className="group relative h-80 rounded-3xl overflow-hidden border border-white/10 bg-white/5 hover:border-violet-500/50 transition-all duration-500 text-left"
                            >
                                <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d1a] via-[#0d0d1a]/50 to-transparent z-10" />
                                <div className="absolute inset-0 bg-gradient-to-br from-violet-900/30 to-indigo-900/20" />

                                <div className="absolute inset-0 z-20 p-8 flex flex-col justify-end">
                                    <div className="flex gap-2 mb-3">
                                        <span className="px-2 py-1 bg-violet-500/20 text-violet-300 border border-violet-500/30 rounded text-[9px] font-black uppercase tracking-wider">.IFC (Revit)</span>
                                        <span className="px-2 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded text-[9px] font-black uppercase tracking-wider">.GLB 3D</span>
                                    </div>
                                    <h2 className="text-2xl font-bold text-white mb-1 group-hover:text-violet-400 transition-colors">Casa Aruanã</h2>
                                    <p className="text-sm text-white/60">Modelo BIM com 3 layouts e animações de transição 3D.</p>
                                    <p className="text-[10px] text-violet-400/60 mt-2 font-bold uppercase tracking-wider">Opção ALPHA — IFC/GLB</p>
                                </div>
                            </button>

                            {/* CARD B: CAMPO GRANDE */}
                            <button
                                onClick={() => setActiveProject('campogrande')}
                                className="group relative h-80 rounded-3xl overflow-hidden border border-white/10 bg-white/5 hover:border-emerald-500/50 transition-all duration-500 text-left"
                            >
                                <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d1a] via-[#0d0d1a]/50 to-transparent z-10" />
                                <img src="/Projects/Campo Grande/campo grande de cima.jpeg" className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-60 transition-opacity duration-700 group-hover:scale-105 grayscale group-hover:grayscale-0" alt="Campo Grande" />

                                <div className="absolute inset-0 z-20 p-8 flex flex-col justify-end">
                                    <div className="flex gap-2 mb-3">
                                        <span className="px-2 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded text-[9px] font-black uppercase tracking-wider">🛰️ Drone Video</span>
                                        <span className="px-2 py-1 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded text-[9px] font-black uppercase tracking-wider">📄 PDF Report</span>
                                    </div>
                                    <h2 className="text-2xl font-bold text-white mb-1 group-hover:text-emerald-400 transition-colors">Campo Grande</h2>
                                    <p className="text-sm text-white/60">Vídeo drone, imagem aérea e relatório técnico PDF.</p>
                                    <p className="text-[10px] text-emerald-400/60 mt-2 font-bold uppercase tracking-wider">Opção BETA — Material Drone</p>
                                </div>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── VIEWPORT 3D (Z-0) ──────────────────────────────────── */}
            <div className="absolute inset-0 z-0">
                <OmniFitViewport
                    costPerM2={monitor.costPerM2}
                    showXRay={showXRay}
                    showHeatmap={showHeatmap}
                    showSitePrep={showSitePrep}
                    builtArea={builtArea}
                    activeProject={activeProject}
                    activeLayout={activeLayout}
                    onLayoutTransitionComplete={handleTransitionComplete}
                />
            </div>

            {/* ── HUD OVERLAY (Z-10) ─────────────────────────────────── */}
            <div className={`absolute inset-0 z-10 pointer-events-none transition-opacity duration-500 ${uiVisible ? 'opacity-100' : 'opacity-0'}`}>

                {/* ── TOP DOCK ────────────────────────────────────── */}
                <header className="omnifit-top-dock absolute top-4 sm:top-6 left-1/2 -translate-x-1/2 pointer-events-auto flex items-center gap-2 sm:gap-6 px-3 sm:px-6 py-2.5 sm:py-3 bg-[#0d0d1a]/60 backdrop-blur-xl border border-white/10 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.5)] w-[calc(100vw-1rem)] max-w-fit sm:w-auto">
                    <button
                        onClick={() => setActiveProject('hub')}
                        className="flex items-center gap-3 hover:opacity-80 transition-opacity"
                    >
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-sm font-black shadow-lg shadow-orange-500/30">
                            O
                        </div>
                        <div className="hidden sm:block">
                            <h1 className="text-sm font-bold tracking-wide leading-none text-left">OmniFit</h1>
                            <p className="text-[10px] text-white/50 mt-0.5">
                                {activeProject === 'aruana' ? `Casa Aruanã · ${LAYOUT_NAMES[activeLayout]}` : activeProject === 'campogrande' ? 'Campo Grande · Drone' : 'Hub de Projetos'}
                            </p>
                        </div>
                    </button>

                    <div className="w-px h-6 bg-white/20" />

                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setShowOdmPanel(v => !v)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black border border-black text-black bg-white hover:bg-black hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                            📊 Métricas ODM
                        </button>
                    </div>
                </header>

        {/* ── CAMPO GRANDE: CONTROLES ─────────────────────── */}
        {activeProject === 'campogrande' && (
            <>
                {/* Botões flutuantes (Atualizados conforme layout visual PDF) */}
                <div className="absolute top-28 right-8 pointer-events-auto flex flex-col gap-4 z-40 items-end">
                    <button
                        onClick={() => setShowPdfReport(true)}
                        className="flex items-center justify-center gap-3 px-6 py-2.5 bg-[#a5edce]/20 backdrop-blur-xl border-2 border-[#54d29a] rounded-full shadow-[0_8px_32px_rgba(84,210,154,0.3)] text-[#54d29a] font-black tracking-wide hover:bg-[#54d29a]/30 transition-all hover:scale-105"
                    >
                        <span className="text-lg opacity-80">📄</span> Ver Relatório PDF
                    </button>
                    <button
                        onClick={() => setShowDroneVideo(true)}
                        className="flex items-center justify-center gap-3 px-6 py-2.5 bg-[#a0cfff]/20 backdrop-blur-xl border-2 border-[#5b98f5] rounded-full shadow-[0_8px_32px_rgba(91,152,245,0.3)] text-[#5b98f5] font-black tracking-wide hover:bg-[#5b98f5]/30 transition-all hover:scale-105"
                    >
                        <span className="text-lg opacity-80">🎬</span> Vídeo do Drone
                    </button>
                </div>

                        {/* Modal PDF */}
                        {showPdfReport && (
                            <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-auto bg-[#05050a]/80 backdrop-blur-sm p-8">
                                <div className="w-full max-w-5xl h-full max-h-[85vh] flex flex-col bg-[#0d0d1a]/90 border border-white/10 rounded-3xl shadow-2xl overflow-hidden">
                                    <div className="flex justify-between items-center p-4 border-b border-white/10 bg-black/40">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xl">📄</span>
                                            <div>
                                                <h3 className="text-sm font-bold text-white">Relatório Técnico</h3>
                                                <p className="text-[10px] text-white/50">Campo Grande · Vértice</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setShowPdfReport(false)}
                                            className="w-8 h-8 flex items-center justify-center rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/40 transition-colors"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                    <div className="flex-1 w-full bg-white">
                                        <iframe
                                            src="/Projects/Campo Grande/CAMPO-GRANDE-report.pdf#toolbar=0"
                                            className="w-full h-full border-none"
                                            title="Relatório Campo Grande"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Modal Vídeo Drone */}
                        {showDroneVideo && (
                            <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-auto bg-[#05050a]/80 backdrop-blur-sm p-8">
                                <div className="w-full max-w-4xl flex flex-col bg-[#0d0d1a]/90 border border-white/10 rounded-3xl shadow-2xl overflow-hidden">
                                    <div className="flex justify-between items-center p-4 border-b border-white/10 bg-black/40">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xl">🎬</span>
                                            <div>
                                                <h3 className="text-sm font-bold text-white">Gravação Drone</h3>
                                                <p className="text-[10px] text-white/50">Vista aérea · Campo Grande</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setShowDroneVideo(false)}
                                            className="w-8 h-8 flex items-center justify-center rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/40 transition-colors"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                    <div className="w-full bg-black p-4">
                                        <video
                                            controls
                                            autoPlay
                                            className="w-full rounded-xl"
                                            style={{ maxHeight: '70vh' }}
                                        >
                                            <source src="/Projects/Campo Grande/gravação campo grande de cima.webm" type="video/webm" />
                                            Seu navegador não suporta vídeo WebM.
                                        </video>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* ── ALERTS CENTRAIS ─────────────────────────────── */}
                <div className="absolute top-24 left-1/2 -translate-x-1/2 w-full max-w-2xl flex flex-col gap-2 pointer-events-auto items-center">
                    {showOdmPanel && (
                        <div className="bg-[#0d0d1a]/80 backdrop-blur-md border border-violet-500/30 rounded-2xl p-4 shadow-2xl w-full">
                            <div className="text-[10px] text-violet-400 font-bold uppercase tracking-widest mb-3 text-center">📊 Métricas Fotogramétricas Vértice</div>
                            <div className="flex flex-wrap justify-center gap-6">
                                {[
                                    { label: 'GSD', val: `${VERTICE_ODM_PARAMS.gsdCmPerPixel} cm/px` },
                                    { label: 'RMS 3D', val: `${VERTICE_ODM_PARAMS.erro3dRmsMetros} m` },
                                    { label: 'Disparos', val: `${VERTICE_ODM_PARAMS.disparosReconstruidos}` },
                                    { label: 'Offset Z', val: `+${VERTICE_ODM_PARAMS.zAxisOffsetCalibracaoM}m` },
                                ].map(({ label, val }) => (
                                    <div key={label} className="text-center">
                                        <div className="text-[9px] text-white/40 uppercase tracking-wider">{label}</div>
                                        <div className="text-xs text-white font-bold">{val}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* ── PAINEL ESQUERDO: PARÂMETROS ─────────────────── */}
                <aside className="omnifit-left-pane absolute top-24 left-6 bottom-24 w-[340px] pointer-events-auto hidden xl:flex flex-col gap-4 overflow-hidden">
                    <div className="flex-1 bg-[#0d0d1a]/60 backdrop-blur-xl border border-white/10 rounded-3xl p-5 shadow-[0_8px_32px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden custom-scrollbar transition-all duration-300 hover:bg-[#0d0d1a]/80">

                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xs font-bold text-amber-400 uppercase tracking-widest">🏗️ Parâmetros</h2>
                            <div className="text-xs font-black text-amber-400 bg-amber-400/10 px-2 py-1 rounded-lg border border-amber-400/20 shadow-[0_0_10px_rgba(251,191,36,0.2)]">
                                {builtArea} m²
                            </div>
                        </div>

                        {/* Toggle Pavimentos */}
                        <div className="flex bg-black/40 rounded-xl p-1 mb-4 border border-white/5">
                            <button
                                onClick={() => setActiveFloor('terreo')}
                                className={`flex-1 py-1.5 text-[10px] font-bold tracking-widest uppercase rounded-lg transition-all ${activeFloor === 'terreo' ? 'bg-amber-400 text-[#0d0d1a] shadow-lg' : 'text-white/40 hover:text-white/80'}`}
                            >
                                Térreo
                            </button>
                            <button
                                onClick={() => setActiveFloor('superior')}
                                className={`flex-1 py-1.5 text-[10px] font-bold tracking-widest uppercase rounded-lg transition-all ${activeFloor === 'superior' ? 'bg-amber-400 text-[#0d0d1a] shadow-lg' : 'text-white/40 hover:text-white/80'}`}
                            >
                                Superior
                            </button>
                        </div>

                        {/* Lista de Cômodos */}
                        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
                            {rooms.map((room, idx) => {
                                if (room.floor !== activeFloor) return null;
                                return (
                                    <div key={room.id} className="bg-white/5 rounded-2xl p-3 border border-white/5 hover:border-amber-400/30 transition-all group">
                                        <div className="flex justify-between items-center text-xs mb-2">
                                            <span className="text-white/90 font-bold">{room.label}</span>
                                            <span className="text-amber-400 font-bold bg-amber-400/10 px-1.5 py-0.5 rounded-md">
                                                {room.area.toFixed(1)} m²
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-3 gap-2">
                                            {(['width', 'depth', 'height'] as const).map((dimKey) => {
                                                const labelMap = { width: 'L', depth: 'P', height: 'Z' };
                                                const maxMap = { width: 15, depth: 15, height: 6 };
                                                const minMap = { width: 1, depth: 1, height: 2.3 };
                                                const val = room[dimKey] ?? 1;

                                                return (
                                                    <div key={dimKey} className="flex flex-col items-center bg-black/40 rounded-xl py-1.5 px-1 border border-white/5 group-hover:bg-black/60 transition-colors">
                                                        <span className="text-[9px] text-white/40 font-bold mb-1">{labelMap[dimKey]}</span>
                                                        <div className="flex items-end gap-0.5">
                                                            <input
                                                                type="number"
                                                                step={0.1}
                                                                value={val.toFixed(1)}
                                                                onChange={e => {
                                                                    const num = e.target.value === '' ? 0 : parseFloat(e.target.value);
                                                                    const newVal = Math.max(minMap[dimKey], Math.min(num, maxMap[dimKey]));
                                                                    const newRooms = [...rooms];
                                                                    const r = { ...newRooms[idx], [dimKey]: newVal };
                                                                    const w = dimKey === 'width' ? newVal : (r.width || 1);
                                                                    const d = dimKey === 'depth' ? newVal : (r.depth || 1);
                                                                    r.area = parseFloat((w * d).toFixed(2));
                                                                    newRooms[idx] = r;
                                                                    setRooms(newRooms);
                                                                }}
                                                                className="w-8 bg-transparent text-center font-bold text-white text-xs border-b border-transparent focus:border-amber-400 focus:outline-none transition-all hide-arrows"
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Piscina */}
                        <div className="mt-4 pt-4 border-t border-white/10">
                            <div className="flex justify-between items-center text-xs mb-2">
                                <span className="text-white/70 font-bold">Piscina e Lazer</span>
                                <span className="text-blue-400 font-bold bg-blue-400/10 px-1.5 py-0.5 rounded-md">{poolArea} m²</span>
                            </div>
                            <input type="range" min={0} max={150} value={poolArea}
                                onChange={e => setPoolArea(+e.target.value)}
                                className="w-full accent-blue-400 h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer" />
                        </div>
                    </div>
                </aside>

                {/* ── PAINEL DIREITO: ENGINE OUTPUTS ──────────────── */}
                <aside className="omnifit-right-pane absolute top-28 right-[calc(1.5rem+320px)] bottom-24 w-[340px] pointer-events-auto hidden xl:flex flex-col gap-4 overflow-hidden">
                    <div className="flex-1 bg-[#0d0d1a]/60 backdrop-blur-xl border border-white/10 rounded-3xl p-5 shadow-[0_8px_32px_rgba(0,0,0,0.5)] overflow-y-auto custom-scrollbar transition-all duration-300 hover:bg-[#0d0d1a]/80 flex flex-col gap-4">

                        <SkillCard icon="🌍" title="Ground-Master" color="orange">
                            <Row label="Vol. Aterro" val={`${earthworks.volumeAterroEstimadoM3} m³`} highlight />
                            <Row label="Limpeza" val={fmtM2(earthworks.limpezaM2)} />
                        </SkillCard>

                        <SkillCard icon="🦴" title="Estrutura" color="slate">
                            <Row label="Concreto" val={`${structure.concreteVolumeM3} m³`} />
                            <Row label="Aço" val={`${fmt(structure.steelWeightKg)} kg`} />
                        </SkillCard>

                        <SkillCard icon="⚡" title="Instalações (MEP)" color="blue">
                            <Row label="Fiação" val={`${mep.fiacaoKm} km`} />
                            <Row label="Tubulação" val={mep.tubulacaoAguaFria} />
                        </SkillCard>

                        <SkillCard icon="🎨" title="Acabamentos" color="violet">
                            <Row label="Pisos" val={fmtM2(finishes.floorM2)} />
                            <Row label="Paredes" val={fmtM2(finishes.wallPaintM2)} />
                        </SkillCard>
                    </div>
                </aside>

                {/* ── BOTTOM DOCK: CONTROLES DE VISÃO + LAYOUT SELECTOR ── */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 pointer-events-auto flex flex-col items-center gap-3">

                    {/* LAYOUT SELECTOR (somente em Aruanã) */}
                    {activeProject === 'aruana' && (
                        <div className="flex items-center gap-1 p-1.5 bg-[#0d0d1a]/80 backdrop-blur-xl border border-violet-500/20 rounded-2xl shadow-[0_8px_32px_rgba(99,102,241,0.2)]">
                            <span className="px-2 text-[9px] text-violet-400 font-black uppercase tracking-widest">Layout</span>
                            {LAYOUT_NAMES.map((name, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => handleLayoutChange(idx)}
                                    disabled={isTransitioning}
                                    className={`relative px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${
                                        activeLayout === idx
                                            ? 'bg-violet-500/30 text-violet-300 shadow-lg shadow-violet-500/20 border border-violet-500/40'
                                            : isTransitioning
                                                ? 'text-white/20 cursor-not-allowed'
                                                : 'text-white/50 hover:bg-white/5 hover:text-white/80'
                                    }`}
                                    title={LAYOUT_DESCRIPTIONS[idx]}
                                >
                                    <span className="mr-1.5">{idx === 0 ? '🏠' : idx === 1 ? '🔳' : '📏'}</span>
                                    {name}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* LAYER CONTROLS */}
                    <div className="flex items-center gap-2 p-1.5 bg-[#0d0d1a]/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
                        {([
                            { id: 'siteprep', icon: '🏕️', label: 'Canteiro', color: 'text-amber-400', bg: 'bg-amber-400/20', val: showSitePrep, set: setShowSitePrep },
                            { id: 'xray', icon: '⚡', label: 'Raio-X (MEP)', color: 'text-cyan-400', bg: 'bg-cyan-400/20', val: showXRay, set: setShowXRay },
                            { id: 'heatmap', icon: '🌡️', label: 'Heatmap $', color: 'text-rose-400', bg: 'bg-rose-400/20', val: showHeatmap, set: setShowHeatmap },
                        ] as const).map(({ id, icon, label, color, bg, val, set }) => (
                            <button
                                key={id}
                                onClick={() => (set as (v: boolean) => void)(!val)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${val ? `${bg} ${color}` : 'text-white/40 hover:bg-white/5 hover:text-white/80'}`}
                            >
                                <span>{icon}</span>
                                <span>{label}</span>
                            </button>
                        ))}

                        <div className="w-px h-6 bg-white/10 mx-1" />

                        <button
                            onClick={() => setUiVisible(!uiVisible)}
                            className="px-3 py-2 text-white/40 hover:text-white transition-colors"
                            title="Ocultar Interface"
                        >
                            👁️‍🗨️
                        </button>
                    </div>
                </div>

            </div>

            {/* ── RESTORE BOTÃO ───────────────────────────────────── */}
            {!uiVisible && (
                <button
                    onClick={() => setUiVisible(true)}
                    className="absolute bottom-6 right-6 z-50 pointer-events-auto bg-black/60 backdrop-blur-md border border-white/20 p-3 rounded-full text-xl shadow-2xl hover:scale-110 transition-transform"
                >
                    👁️
                </button>
            )}

            <style jsx>{`
                @media (min-width: 320px) {
                    .omnifit-top-dock {
                        max-width: calc(100vw - 16px);
                    }
                }

                @media (max-width: 1366px), (max-height: 768px) {
                    .omnifit-top-dock {
                        top: 8px;
                        padding: 8px 14px;
                        gap: 8px;
                    }

                    .omnifit-left-pane {
                        top: 72px;
                        left: 12px;
                        bottom: 78px;
                        width: 300px;
                    }

                    .omnifit-right-pane {
                        display: none;
                    }
                }

                @media (min-width: 320px) and (max-width: 1279px) {
                    .omnifit-left-pane,
                    .omnifit-right-pane {
                        display: none;
                    }
                }

                @media (min-width: 1280px) and (max-width: 1919px) {
                    .omnifit-right-pane {
                        right: calc(1.5rem + 320px);
                    }
                }

                @media (min-width: 1920px) {
                    .omnifit-right-pane {
                        right: calc(2rem + 320px);
                    }
                }
            `}</style>

        </div>
    );
}

// ── Componentes Auxiliares ───────────────────────────────────

function SkillCard({ icon, title, color, children }: { icon: string; title: string; color: string; children: React.ReactNode }) {
    const borderColors: Record<string, string> = {
        orange: 'border-orange-400/20 hover:border-orange-400/40',
        slate: 'border-slate-400/20 hover:border-slate-400/40',
        blue: 'border-blue-400/20 hover:border-blue-400/40',
        violet: 'border-violet-400/20 hover:border-violet-400/40',
    };
    return (
        <section className={`bg-white/5 rounded-2xl p-3 border transition-colors duration-300 ${borderColors[color] ?? 'border-white/10'}`}>
            <h2 className="text-[10px] font-bold text-white/50 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <span>{icon}</span> {title}
            </h2>
            <div className="space-y-1">
                {children}
            </div>
        </section>
    );
}

function Row({ label, val, highlight = false }: { label: string; val: string; highlight?: boolean }) {
    return (
        <div className="flex justify-between items-center py-1 text-[11px]">
            <span className="text-white/50">{label}</span>
            <span className={`font-bold ${highlight ? 'text-amber-400' : 'text-white'}`}>{val}</span>
        </div>
    );
}
