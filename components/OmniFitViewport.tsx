'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { OmniFitScene, ModelStatus, ModelFeedback, LayoutTransitionState } from '@/lib/omnifit-scene';
import { DEFAULT_WALLS, MEP_PIPES } from '@/lib/omnifit-data';

// ── PROPS ────────────────────────────────────────────────────
interface ViewportProps {
    costPerM2: number;
    showXRay: boolean;
    showHeatmap: boolean;
    showSitePrep: boolean;
    builtArea: number;
    activeProject: 'hub' | 'aruana' | 'campogrande';
    activeLayout: number;
    onLayoutTransitionComplete?: () => void;
}

// ── COMPONENTE PRINCIPAL ─────────────────────────────────────
export default function OmniFitViewport({
    costPerM2, showXRay, showHeatmap, showSitePrep,
    builtArea, activeProject, activeLayout, onLayoutTransitionComplete,
}: ViewportProps) {
    const DEFAULT_GLB_MODEL_URL = '/Projects/Aruana/Aruana.glb';
    const MAX_MODEL_SIZE_MB = 250;
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const sceneRef = useRef<OmniFitScene | null>(null);
    const dropZoneRef = useRef<HTMLDivElement>(null);
    const sceneInitialized = useRef(false);
    const prevLayoutRef = useRef<number>(0);

    // ── Estado do modelo ─────────────────────────────────────
    const [modelStatus, setModelStatus] = useState<ModelStatus>('idle');
    const [modelMessage, setModelMessage] = useState('');
    const [modelDetail, setModelDetail] = useState('');
    const [modelProgress, setModelProgress] = useState(0);
    const [modelFileName, setModelFileName] = useState('');
    const [showModelLayer, setShowModelLayer] = useState(true);
    const [isDragOver, setIsDragOver] = useState(false);
    const [modelFormat, setModelFormat] = useState<'ifc' | 'glb' | 'gltf' | ''>('');
    const [isCompact1366, setIsCompact1366] = useState(false);
    const [transitionState, setTransitionState] = useState<LayoutTransitionState>('idle');
    const [transitionProgress, setTransitionProgress] = useState(0);

    const handleModelFeedback = useCallback((feedback: ModelFeedback) => {
        setModelStatus(feedback.status);
        setModelMessage(feedback.message ?? '');
        setModelDetail(feedback.detail ?? '');
        setModelProgress(feedback.progress ?? (feedback.status === 'loaded' ? 100 : 0));
    }, []);

    // ── Inicializa a cena Three.js ──────────────────────────
    useEffect(() => {
        if (!canvasRef.current || sceneInitialized.current) return;
        sceneInitialized.current = true;

        const scene = new OmniFitScene();
        sceneRef.current = scene;

        scene.init(canvasRef.current).then(async () => {
            scene.drawSitePrep();
            scene.drawBuilding(0);
            scene.drawMEP(MEP_PIPES);
            scene.startLoop();
        });

        const obs = new ResizeObserver(entries => {
            const { width, height } = entries[0].contentRect;
            scene.resize(width, height);
        });
        obs.observe(canvasRef.current.parentElement!);

        return () => {
            obs.disconnect();
            scene.dispose();
            sceneInitialized.current = false;
        };
    }, []);

    useEffect(() => {
        const media = window.matchMedia('(max-width: 1366px), (max-height: 768px)');
        const sync = () => setIsCompact1366(media.matches);
        sync();
        media.addEventListener('change', sync);
        return () => media.removeEventListener('change', sync);
    }, []);

    // ── Reage a mudança de projeto ──────────────────────────
    useEffect(() => {
        const s = sceneRef.current;
        if (!s || !sceneInitialized.current) return;

        if (activeProject === 'campogrande') {
            s.drawCampoGrandeDrone();
            setModelStatus('loaded');
            setModelMessage('🛰️ Ortomosaico de Drone Ativo');
            setModelDetail('Camada raster para inspeção visual de terreno.');
            setModelProgress(100);
            setModelFileName('campo-grande-drone.jpeg');
        } else if (activeProject === 'aruana') {
            s.clearAll();
            s.drawSitePrep();
            s.drawBuilding();
            s.drawMEP(MEP_PIPES);
            s.drawHeatmap(DEFAULT_WALLS, costPerM2);

            setModelStatus('idle');
            setModelMessage('');
            setModelDetail('');
            setModelProgress(0);
            setModelFileName('');

            // Load default GLB model
            (async () => {
                try {
                    const safeUrl = encodeURI(DEFAULT_GLB_MODEL_URL);
                    const response = await fetch(safeUrl);
                    if (response.ok) {
                        const blob = await response.blob();
                        const defaultGlb = new File([blob], 'Aruana.glb', { type: 'model/gltf-binary' });

                        await s.loadReferenceModel(defaultGlb, (feedback) => {
                            handleModelFeedback(feedback);
                            if (feedback.status === 'loaded') {
                                setShowModelLayer(true);
                                setModelFormat('glb');
                                setModelFileName('Aruana.glb (padrão)');
                            }
                        });
                    } else {
                        console.warn(`[Viewport] Modelo padrão não encontrado (${response.status}).`);
                        s.drawBuilding();
                    }
                } catch (err) {
                    console.error('[Viewport] Erro ao carregar modelo padrão:', err);
                    s.drawBuilding();
                }
            })();
        }
    }, [activeProject, costPerM2, handleModelFeedback]);

    // ── Reage a mudança de layout (ANIMAÇÃO DE TRANSIÇÃO) ───
    useEffect(() => {
        const s = sceneRef.current;
        if (!s || !sceneInitialized.current) return;
        if (activeProject !== 'aruana') return;
        if (prevLayoutRef.current === activeLayout) return;

        prevLayoutRef.current = activeLayout;

        s.transitionToLayout(activeLayout, (state, progress) => {
            setTransitionState(state);
            setTransitionProgress(progress);
            if (state === 'idle') {
                onLayoutTransitionComplete?.();
            }
        });
    }, [activeLayout, activeProject, onLayoutTransitionComplete]);

    // ── Reage a mudança de layers ───────────────────────────
    useEffect(() => {
        const s = sceneRef.current;
        if (!s) return;
        s.setLayerVisible('xray', showXRay);
        s.setLayerVisible('heatmap', showHeatmap);
        s.setLayerVisible('siteprep', showSitePrep);
    }, [showXRay, showHeatmap, showSitePrep]);

    // ── Atualiza heatmap ────────────────────────────────────
    useEffect(() => {
        const s = sceneRef.current;
        if (!s) return;
        s.drawHeatmap(DEFAULT_WALLS, costPerM2);
    }, [costPerM2]);

    // ── Atualiza a escala da casa ───────────────────────────
    useEffect(() => {
        const s = sceneRef.current;
        if (!s) return;
        s.updateScale(builtArea);
    }, [builtArea]);

    // ── Toggle layer modelo ─────────────────────────────────
    const handleToggleModel = useCallback(() => {
        const s = sceneRef.current;
        if (!s) return;
        const next = !showModelLayer;
        setShowModelLayer(next);
        s.setLayerVisible('model', next);
    }, [showModelLayer]);

    const validateModelFile = useCallback((file: File): string | null => {
        const lower = file.name.toLowerCase();
        const valid = lower.endsWith('.ifc') || lower.endsWith('.glb') || lower.endsWith('.gltf');
        if (!valid) return '❌ Formato inválido. Envie .ifc, .glb ou .gltf.';
        if (file.size <= 0) return '❌ Arquivo vazio.';
        if (file.size > MAX_MODEL_SIZE_MB * 1024 * 1024) return `❌ Arquivo acima de ${MAX_MODEL_SIZE_MB}MB.`;
        return null;
    }, []);

    // ── Carrega modelos IFC/GLB/GLTF ────────────────────────
    const handleLoadModel = useCallback(async (file: File) => {
        const s = sceneRef.current;
        if (!s) return;
        const validationError = validateModelFile(file);
        if (validationError) {
            setModelStatus('error');
            setModelMessage(validationError);
            setModelDetail('Formatos suportados: IFC (Revit), GLB e GLTF.');
            setModelProgress(0);
            return;
        }

        const lower = file.name.toLowerCase();
        if (lower.endsWith('.ifc')) setModelFormat('ifc');
        else if (lower.endsWith('.glb')) setModelFormat('glb');
        else setModelFormat('gltf');

        setModelFileName(file.name);
        try {
            await s.loadReferenceModel(file, (feedback) => {
                handleModelFeedback(feedback);
                if (feedback.status === 'loaded') setShowModelLayer(true);
            });
        } catch {
            setModelStatus('error');
            setModelMessage('❌ Erro ao importar modelo.');
            setModelDetail('Verifique se o arquivo não está corrompido.');
            setModelProgress(0);
        }
    }, [handleModelFeedback, validateModelFile]);

    // ── File picker ─────────────────────────────────────────
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFilePicker = useCallback(() => {
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
            fileInputRef.current.click();
        }
    }, []);

    const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handleLoadModel(file);
    }, [handleLoadModel]);

    // ── Drag & Drop ─────────────────────────────────────────
    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(true);
    }, []);

    const handleDragLeave = useCallback(() => {
        setIsDragOver(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleLoadModel(file);
    }, [handleLoadModel]);

    // ── Screenshot ──────────────────────────────────────────
    const handleScreenshot = useCallback(() => {
        sceneRef.current?.captureScreenshot(`omnifit-${Date.now()}.png`);
    }, []);

    // ── Cores de status ─────────────────────────────────────
    const statusColors: Record<ModelStatus, string> = {
        idle: '#64748b',
        loading: '#f59e0b',
        loaded: '#22c55e',
        error: '#ef4444',
    };

    return (
        <div className="relative w-full h-full" style={{ minHeight: '400px' }}>
            {/* Canvas Three.js */}
            <canvas
                ref={canvasRef}
                className="w-full h-full rounded-2xl"
                style={{ display: 'block' }}
            />

            {/* ── PAINEL: IMPORTAÇÃO DE MODELOS 3D ────────────── */}
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".ifc,.glb,.gltf"
                className="hidden"
                style={{ display: 'none' }}
            />
            <div
                className="omnifit-import-panel absolute rounded-xl overflow-hidden pointer-events-auto"
                style={{
                    background: 'rgba(13, 17, 23, 0.88)',
                    backdropFilter: 'blur(12px)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    width: isCompact1366 ? '280px' : 'clamp(260px, 30vw, 320px)',
                    maxWidth: 'calc(100vw - 16px)',
                    zIndex: 40,
                }}
            >
                {/* Header */}
                <div className="flex items-center gap-2 px-3 py-2"
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <span style={{ fontSize: '14px' }}>🏗️</span>
                    <span style={{ color: '#e2e8f0', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                        Modelo 3D — Importação
                    </span>
                </div>

                <div style={{ padding: '10px 12px' }}>
                    <div
                        ref={dropZoneRef}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onClick={handleFilePicker}
                        className="cursor-pointer transition-all"
                        style={{
                            marginBottom: '10px',
                            padding: '14px 12px',
                            border: `2px dashed ${isDragOver ? '#6366f1' : 'rgba(99,102,241,0.4)'}`,
                            borderRadius: '10px',
                            textAlign: 'center',
                            background: isDragOver ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.03)',
                            transition: 'all 0.2s ease',
                            opacity: modelStatus === 'loading' ? 0.8 : 1,
                        }}
                    >
                        <div style={{ fontSize: '18px', marginBottom: '6px' }}>📐</div>
                        <div style={{ color: '#cbd5e1', fontSize: '10px', lineHeight: 1.45 }}>
                            Arraste <strong style={{ color: '#818cf8' }}>.IFC/.GLB/.GLTF</strong> ou clique para importar
                        </div>
                        <div style={{ color: '#64748b', fontSize: '9px', marginTop: '5px' }}>
                            IFC (Revit) ou GLB/GLTF (SketchUp, Blender, etc.)
                        </div>
                    </div>

                    <div className="flex items-center gap-2" style={{ marginBottom: '8px' }}>
                        <div style={{
                            width: 8, height: 8, borderRadius: '50%',
                            background: statusColors[modelStatus],
                            boxShadow: `0 0 8px ${statusColors[modelStatus]}`,
                            flexShrink: 0,
                        }} />
                        <span style={{ color: '#e2e8f0', fontSize: '10px', lineHeight: 1.4 }}>
                            {modelMessage || 'Aguardando modelo 3D para visualização.'}
                        </span>
                    </div>

                    {(modelStatus !== 'idle' || modelProgress > 0) && (
                        <div style={{ marginBottom: '8px' }}>
                            <div style={{
                                width: '100%', height: 6, borderRadius: 999,
                                background: 'rgba(255,255,255,0.08)', overflow: 'hidden',
                            }}>
                                <div style={{
                                    width: `${Math.max(0, Math.min(100, modelProgress))}%`,
                                    height: '100%', borderRadius: 999,
                                    background: modelStatus === 'error' ? '#ef4444' : modelStatus === 'loaded' ? '#22c55e' : '#f59e0b',
                                    transition: 'width 0.25s ease',
                                }} />
                            </div>
                            <div style={{ marginTop: '4px', fontSize: '9px', color: '#94a3b8' }}>
                                Progresso: {Math.round(modelProgress)}%
                            </div>
                        </div>
                    )}

                    {modelDetail && (
                        <div style={{
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid rgba(255,255,255,0.08)',
                            borderRadius: '6px', padding: '6px 8px',
                            fontSize: '9px', color: '#94a3b8',
                            marginBottom: '8px', lineHeight: 1.45,
                        }}>
                            {modelDetail}
                        </div>
                    )}

                    {modelStatus === 'loaded' && modelFileName && (
                        <div style={{
                            background: 'rgba(34,197,94,0.08)',
                            border: '1px solid rgba(34,197,94,0.2)',
                            borderRadius: '6px', padding: '6px 8px',
                            fontSize: '10px', color: '#86efac',
                            fontFamily: 'monospace', marginBottom: '8px',
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}>
                            📁 {modelFileName}
                        </div>
                    )}

                    <div className="flex gap-2">
                        {modelStatus === 'loaded' && (
                            <button
                                onClick={handleToggleModel}
                                style={{
                                    flex: 1, padding: '5px 8px', borderRadius: '6px',
                                    fontSize: '10px', cursor: 'pointer', border: 'none',
                                    background: showModelLayer ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.05)',
                                    color: showModelLayer ? '#a5b4fc' : '#64748b',
                                    transition: 'all 0.2s',
                                }}
                            >
                                {showModelLayer ? '👁️ Modelo ON' : '🙈 Modelo OFF'}
                            </button>
                        )}
                        <button
                            onClick={handleScreenshot}
                            title="Exportar screenshot"
                            style={{
                                padding: '5px 8px', borderRadius: '6px',
                                fontSize: '10px', cursor: 'pointer', border: 'none',
                                background: 'rgba(255,255,255,0.05)', color: '#94a3b8',
                            }}
                        >
                            📸
                        </button>
                        {modelStatus === 'loaded' && (
                            <button
                                onClick={() => {
                                    sceneRef.current?.clearModel();
                                    sceneRef.current?.drawBuilding();
                                    setModelStatus('idle');
                                    setModelFileName('');
                                    setModelFormat('');
                                    setModelMessage('');
                                    setModelDetail('');
                                    setModelProgress(0);
                                }}
                                title="Remover modelo"
                                style={{
                                    padding: '5px 8px', borderRadius: '6px',
                                    fontSize: '10px', cursor: 'pointer', border: 'none',
                                    background: 'rgba(239,68,68,0.08)', color: '#f87171',
                                }}
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    {modelStatus === 'loaded' && modelFormat && (
                        <div style={{ marginTop: '6px', fontSize: '9px', color: '#64748b' }}>
                            Formato ativo: <strong style={{ color: '#94a3b8' }}>{modelFormat.toUpperCase()}</strong>
                        </div>
                    )}

                    <button
                        onClick={() => {
                            setModelStatus('loaded');
                            setModelMessage('✅ Volumetria Concept (Glass) Paramétrica');
                            setModelDetail('Volumetria procedural com ajuste paramétrico por área construída.');
                            setModelProgress(100);
                            setShowModelLayer(true);
                            sceneRef.current?.drawProceduralBlocks(builtArea);
                            setModelFormat('glb');
                            setModelFileName('procedural-concept.glb');
                        }}
                        className="mt-3 w-full px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-400 font-bold text-[9px] uppercase tracking-widest hover:bg-amber-500/40 transition-colors border border-amber-500/30"
                    >
                        Gerar Volumetria Concept (Sem Arquivo)
                    </button>
                </div>
            </div>

            <style jsx>{`
                .omnifit-import-panel {
                    top: 12px;
                    right: 12px;
                }

                @media (min-width: 320px) and (max-width: 767px) {
                    .omnifit-import-panel {
                        top: 72px;
                        right: 8px;
                        width: calc(100vw - 16px);
                    }
                }

                @media (min-width: 768px) and (max-width: 1365px) {
                    .omnifit-import-panel {
                        top: 16px;
                        right: 16px;
                    }
                }

                @media (min-width: 1366px) {
                    .omnifit-import-panel {
                        top: 16px;
                        right: 16px;
                    }
                }
            `}</style>

            {/* ── INDICADOR DE TRANSIÇÃO DE LAYOUT ────────────── */}
            {transitionState !== 'idle' && (
                <div
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none"
                    style={{
                        background: 'rgba(13,17,23,0.85)',
                        backdropFilter: 'blur(16px)',
                        border: '1px solid rgba(99,102,241,0.3)',
                        borderRadius: '16px',
                        padding: '20px 32px',
                        textAlign: 'center',
                        boxShadow: '0 0 40px rgba(99,102,241,0.2)',
                    }}
                >
                    <div style={{ fontSize: '28px', marginBottom: '8px' }}>
                        {transitionState === 'dissolving' ? '💫' : '✨'}
                    </div>
                    <div style={{ color: '#a5b4fc', fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                        {transitionState === 'dissolving' ? 'Dissolvendo...' : 'Reconstruindo...'}
                    </div>
                    <div style={{
                        marginTop: '10px', width: '160px', height: 4,
                        borderRadius: 999, background: 'rgba(255,255,255,0.1)', overflow: 'hidden',
                    }}>
                        <div style={{
                            width: `${transitionProgress}%`, height: '100%', borderRadius: 999,
                            background: 'linear-gradient(90deg, #818cf8, #a78bfa)',
                            transition: 'width 0.1s ease',
                        }} />
                    </div>
                </div>
            )}

            {/* ── SCREENSHOT BTN (quando não tem modelo carregado) ── */}
            {modelStatus !== 'idle' && modelStatus !== 'loaded' && (
                <div className="absolute top-3 left-3 z-50">
                    <button
                        onClick={handleScreenshot}
                        style={{
                            padding: '8px 12px', borderRadius: '8px',
                            background: 'rgba(13,17,23,0.8)', backdropFilter: 'blur(8px)',
                            border: '1px solid rgba(255,255,255,0.08)',
                            color: '#94a3b8', fontSize: '11px', cursor: 'pointer',
                        }}
                    >
                        📸 Screenshot
                    </button>
                </div>
            )}
        </div>
    );
}
