/**
 * ============================================================
 * OMNIFIT ENGINE CORE — POC v1.0
 * Empresa: Vértice — Inteligência Visual e Estratégia Territorial
 * Skills #001 a #006 + Padrão Vértice de Entrega
 * ============================================================
 * Consolida todos os motores de cálculo BIM do OmniFit.
 * Parâmetros fotogramétricos calibrados pelo relatório ODM real.
 */

// ============================================================
// PARÂMETROS TÉCNICOS ODM — RELATÓRIO FOTOGRAMÉTRICO REAL
// Aplicação: Skills #001 e #002 (Terraplenagem e Estrutura)
// ============================================================
export const VERTICE_ODM_PARAMS = {
  softwareCore: 'ODM v3.5.3',
  areaCobertaKm2: 1.36,
  gsdCmPerPixel: 9.8,
  totalDisparos: 639,
  disparosReconstruidos: 639,
  taxaReconstrucaoPercent: 100,
  duracaoVooMin: 36,
  janelaVoo: '14:27 às 15:03',

  // Métricas de Precisão (Erro)
  erroGpsMetrosMedio: 3.47,
  erro3dRmsMetros: 0.216,
  acuraciaVerticalLe90Metros: 0.717,

  /**
   * ⚠️ INSTRUÇÃO CRÍTICA — OFFSET OBRIGATÓRIO DO EIXO Z
   * Erro vertical medido: 0,43 m (43 cm).
   * DEVE ser aplicado como compensação em todos os cálculos de
   * terraplenagem, fundação e volume de aterro (Skill #001).
   */
  zAxisOffsetCalibracaoM: 0.43,
} as const;

// ============================================================
// TIPOS GLOBAIS
// ============================================================

export interface ProjectState {
  builtAreaM2: number;
  poolAreaM2: number;
  luxuryFactor: number;
  floors: number;
  walls: WallData[];
  rooms: RoomData[];
  wetAreas: string[];
}

export interface WallData {
  id: string;
  label: string;
  length: number;
  height: number;
  thickness: number;
  isStructural: boolean;
  x: number;
  z: number;
  color?: string;
}

export interface RoomData {
  id: string;
  label: string;
  floor: 'terreo' | 'superior';
  area: number;
  width?: number;
  depth?: number;
  perimeter: number;
  height: number;
  isWetArea?: boolean;
}

// ── ESCALAMENTO VÉRTICE ────────────────────────────────────
/**
 * Gatilhos de escalonamento do Manifesto Vértice.
 * - financeiro: custo > CAP → reportar ao Diretor Executivo (Lauro)
 * - tecnico: área/posição fere lógica urbanística → pausar e acionar Diretora Técnica (Ticiane)
 */
export interface EscalationAlert {
  type: 'financeiro' | 'tecnico' | 'none';
  triggered: boolean;
  responsavel: string;
  cargo: string;
  motivo: string;
  acao: string;
  severity: 'ok' | 'warning' | 'critical';
}

// ── RESULTADO CONSOLIDADO ──────────────────────────────────
export interface OmniFitResult {
  earthworks: EarthworksResult;
  structure: StructureResult;
  mep: MEPResult;
  finishes: FinishResult;
  monitor: DriftResult;
  escalation: EscalationAlert;
  odmCalibration: {
    zOffsetAplicadoM: number;
    gsd: string;
    precisao3dRms: string;
    nota: string;
  };
}

// ============================================================
// SKILL #001 — GROUND MASTER (Terraplenagem e Canteiro)
// ============================================================
export interface EarthworksResult {
  tapumesLinear: number;
  barracaoObra: string;
  limpezaM2: number;
  groundZeroNote: string;
  maquinario: string[];
  // Calibração ODM obrigatória
  zOffsetAplicadoM: number;
  volumeAterroEstimadoM3: number;
  notaCalibracaoODM: string;
}

export class GroundMaster {
  calculateSetup(areaM2: number): EarthworksResult {
    // ⚠️ OFFSET Z OBRIGATÓRIO: compensa o erro vertical de 43cm do ODM
    // Instrução Crítica do Relatório Fotogramétrico Vértice
    const zOffset = VERTICE_ODM_PARAMS.zAxisOffsetCalibracaoM;
    const limpezaBase = +(areaM2 + 1.5 * Math.sqrt(areaM2) * 4).toFixed(1);

    // Volume de aterro calibrado: área × offset Z (compensação mínima)
    const volumeAterroEstimadoM3 = +(limpezaBase * zOffset).toFixed(1);

    return {
      tapumesLinear: +(Math.sqrt(areaM2) * 4).toFixed(1),
      barracaoObra: areaM2 > 500 ? '20m²' : '12m²',
      limpezaM2: limpezaBase,
      groundZeroNote: `Nível ±0.00 referenciado ao ODM (GSD ${VERTICE_ODM_PARAMS.gsdCmPerPixel}cm/px). Offset Z +${zOffset}m aplicado.`,
      maquinario: ['Escavadeira Hidráulica', 'Caminhão Basculante 10m³', 'Rolo Compactador'],
      zOffsetAplicadoM: zOffset,
      volumeAterroEstimadoM3,
      notaCalibracaoODM: `⚠️ Calibração ODM ativa: erro eixo Z = ${zOffset}m | RMS 3D = ${VERTICE_ODM_PARAMS.erro3dRmsMetros}m | LE90 = ${VERTICE_ODM_PARAMS.acuraciaVerticalLe90Metros}m`,
    };
  }
}

// ============================================================
// SKILL #002 — STRUCTURE ENGINE (Supraestrutura)
// ============================================================
export interface StructureResult {
  concreteVolumeM3: number;
  steelWeightKg: number;
  formworkM2: number;
  masonryBricks: number;
  plasterM2: number;
  largSpanAlert: boolean;
  largSpanMessage?: string;
}

export class StructureEngine {
  estimateConcrete(areaM2: number, floors: number): StructureResult {
    const concreteVolumeM3 = +(areaM2 * 0.2 * floors).toFixed(2);
    const steelWeightKg = +(concreteVolumeM3 * 80).toFixed(0);
    const formworkM2 = +(areaM2 * 2.5).toFixed(1);

    // Guardrail: verifica área que pode implicar vão > 6m
    const largSpanAlert = areaM2 > 60; // Sala de 65m² com pé-dir. duplo
    return {
      concreteVolumeM3,
      steelWeightKg,
      formworkM2,
      masonryBricks: +(areaM2 * 25).toFixed(0),
      plasterM2: +(areaM2 * 2).toFixed(1),
      largSpanAlert,
      largSpanMessage: largSpanAlert
        ? '⚠️ Vão potencialmente > 6m. Avaliar Viga Protendida ou Reforço Estrutural.'
        : undefined,
    };
  }
}

// ============================================================
// SKILL #003 — MEP ENGINE (Instalações Hidro e Elétrica)
// ============================================================
export interface MEPResult {
  pontosTUG: number;
  eletrodutosM: number;
  fiacaoKm: number;
  tubulacaoAguaFria: string;
  esgotoLinear: string;
  caixaGordura: number;
  subQuadroAlert: boolean;
}

export class MEPEngine {
  routeElectrical(totalInternalAreaM2: number, hasAutomation: boolean): MEPResult {
    const pontosTUG = Math.ceil(totalInternalAreaM2 / 5); // NBR 5410
    const eletrodutosM = +(pontosTUG * 3).toFixed(0);
    const fiacaoKm = +((pontosTUG * 12) / 1000).toFixed(3);
    return {
      pontosTUG,
      eletrodutosM,
      fiacaoKm,
      tubulacaoAguaFria: 'PVC 25mm / 32mm',
      esgotoLinear: 'PVC 100mm',
      caixaGordura: 1,
      subQuadroAlert: hasAutomation,
    };
  }
}

// ============================================================
// SKILL #004 — FINISH ENGINE (Acabamentos e Cobertura)
// ============================================================
export interface FinishResult {
  floorM2: number;
  wallPaintM2: number;
  ceilingM2: number;
  roofAreaM2: number;
  calhasLinear: number;
  impermeabilizacaoLaje: number;
  roofType: string;
}

export class FinishEngine {
  calculateSurfaces(rooms: RoomData[]): Pick<FinishResult, 'floorM2' | 'wallPaintM2' | 'ceilingM2'> {
    const floorM2 = +rooms.reduce((a, r) => a + r.area * 1.1, 0).toFixed(2);
    const wallPaintM2 = +rooms.reduce((a, r) => a + (r.perimeter * r.height - 1.8), 0).toFixed(2);
    const ceilingM2 = +rooms.reduce((a, r) => a + r.area, 0).toFixed(2);
    return { floorM2, wallPaintM2, ceilingM2 };
  }

  estimateRoof(footprintArea: number, type: 'PLATIBANDA' | 'COLONIAL'): Pick<FinishResult, 'roofAreaM2' | 'calhasLinear' | 'impermeabilizacaoLaje' | 'roofType'> {
    const slope = type === 'COLONIAL' ? 1.35 : 1.05;
    return {
      roofAreaM2: +(footprintArea * slope).toFixed(2),
      calhasLinear: +(Math.sqrt(footprintArea) * 4).toFixed(1),
      impermeabilizacaoLaje: type === 'PLATIBANDA' ? footprintArea : 0,
      roofType: type,
    };
  }
}

// ============================================================
// SKILL #006 — DRIFT MONITOR (Guardião Financeiro)
// ============================================================
export const PROJECT_BASELINE = 1385100.0;
export const PROJECT_CAP = 1400000.0;
export const CUB_BA_LUXURY = 3800.0; // R$/m² - CUB-BA Luxo

export interface DriftResult {
  currentCost: number;
  drift: number;
  driftPercent: number;
  status: 'SAFE' | 'WARNING' | 'CRITICAL_DRIFT';
  message: string;
  recommendation?: string;
  uiColor: string;
  costPerM2: number;
  exposureRisk: number;
  efficiencyRatio: number;
}

export class DriftMonitor {
  calculate(state: ProjectState): DriftResult {
    const constructionCost = state.builtAreaM2 * CUB_BA_LUXURY * state.luxuryFactor;
    const leisureCost = state.poolAreaM2 * 2500 + 150000;
    const currentCost = constructionCost + leisureCost;
    const drift = currentCost - PROJECT_CAP;
    const driftPercent = +((drift / PROJECT_CAP) * 100).toFixed(2);

    // Métricas de Compliance
    const costPerM2 = +(currentCost / state.builtAreaM2).toFixed(2);
    const exposureRisk = Math.max(0, +((drift / PROJECT_CAP) * 100).toFixed(2));
    // Net area estimado: built - 15% circulação
    const netArea = state.builtAreaM2 * 0.85;
    const efficiencyRatio = +((netArea / state.builtAreaM2) * 100).toFixed(1);

    let status: DriftResult['status'] = 'SAFE';
    let message = '';
    let recommendation: string | undefined;
    let uiColor = '#22c55e';

    if (currentCost > PROJECT_CAP) {
      status = 'CRITICAL_DRIFT';
      message = `⚠️ Orçamento estourado em R$ ${Math.abs(drift).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`;
      recommendation = 'Sugerimos reduzir a área da Suíte 04 ou simplificar o Deck Gourmet.';
      uiColor = '#ef4444';
    } else if (currentCost > PROJECT_CAP * 0.92) {
      status = 'WARNING';
      message = `⚠️ Atenção: Margem restante de R$ ${(PROJECT_CAP - currentCost).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`;
      uiColor = '#f59e0b';
    } else {
      const margin = PROJECT_CAP - currentCost;
      message = `✅ Orçamento Seguro. Margem de R$ ${margin.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`;
      uiColor = '#22c55e';
    }

    return { currentCost, drift, driftPercent, status, message, recommendation, uiColor, costPerM2, exposureRisk, efficiencyRatio };
  }
}

// ============================================================
// ESCALAMENTO VÉRTICE — Gatilhos do Manifesto Institucional
// ============================================================
function evaluateEscalation(state: ProjectState, monitor: DriftResult): EscalationAlert {
  // GATILHO 1 — FINANCEIRO: custo > CAP → Lauro (Diretor Executivo)
  if (monitor.currentCost > PROJECT_CAP) {
    return {
      type: 'financeiro',
      triggered: true,
      responsavel: 'Lauro',
      cargo: 'Diretor Executivo',
      motivo: `Custo atual (R$ ${monitor.currentCost.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}) ultrapassou o teto do projeto (R$ ${PROJECT_CAP.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}).`,
      acao: '🚨 Reportar imediatamente. Aguardar aprovação antes de prosseguir com o projeto.',
      severity: 'critical',
    };
  }

  // GATILHO 2 — TÉCNICO: área construída > 85% do lote (800m²) → Ticiane (Diretora Técnica)
  const taxaOcupacaoPercent = (state.builtAreaM2 / 800) * 100;
  const TAXA_OCUPACAO_MAX = 60; // Taxa máxima permitida (legislação urbanística BA)
  if (taxaOcupacaoPercent > TAXA_OCUPACAO_MAX) {
    return {
      type: 'tecnico',
      triggered: true,
      responsavel: 'Ticiane',
      cargo: 'Diretora Técnica',
      motivo: `Taxa de ocupação (${taxaOcupacaoPercent.toFixed(1)}%) excede o limite urbanístico de ${TAXA_OCUPACAO_MAX}% do lote (800m²).`,
      acao: '⚠️ PAUSAR o projeto. Solicitar revisão e aprovação da Diretora Técnica antes de qualquer avanço.',
      severity: 'warning',
    };
  }

  return {
    type: 'none',
    triggered: false,
    responsavel: '',
    cargo: '',
    motivo: '',
    acao: '',
    severity: 'ok',
  };
}

// ============================================================
// ORQUESTRADOR CENTRAL — Agrega todos os Engines
// ============================================================
export function runOmniFit(state: ProjectState): OmniFitResult {
  const groundMaster = new GroundMaster();
  const structureEngine = new StructureEngine();
  const mepEngine = new MEPEngine();
  const finishEngine = new FinishEngine();
  const driftMonitor = new DriftMonitor();

  const earthworks = groundMaster.calculateSetup(800); // Lote: 800m² (Coração de Maria)
  const structure = structureEngine.estimateConcrete(state.builtAreaM2, state.floors);
  const mep = mepEngine.routeElectrical(state.builtAreaM2, state.luxuryFactor >= 1.2);
  const surfaces = finishEngine.calculateSurfaces(state.rooms);
  const roof = finishEngine.estimateRoof(state.builtAreaM2, 'PLATIBANDA');
  const finishes: FinishResult = { ...surfaces, ...roof };
  const monitor = driftMonitor.calculate(state);

  // Avalia gatilhos de escalonamento Vértice
  const escalation = evaluateEscalation(state, monitor);

  // Metadados de calibração ODM para transparência no output
  const odmCalibration = {
    zOffsetAplicadoM: VERTICE_ODM_PARAMS.zAxisOffsetCalibracaoM,
    gsd: `${VERTICE_ODM_PARAMS.gsdCmPerPixel} cm/px`,
    precisao3dRms: `${VERTICE_ODM_PARAMS.erro3dRmsMetros} m`,
    nota: `ODM ${VERTICE_ODM_PARAMS.softwareCore} | ${VERTICE_ODM_PARAMS.taxaReconstrucaoPercent}% reconstruído (${VERTICE_ODM_PARAMS.disparosReconstruidos}/${VERTICE_ODM_PARAMS.totalDisparos} disparos)`,
  };

  return { earthworks, structure, mep, finishes, monitor, escalation, odmCalibration };
}
