---
name: "Skill #007 — Agente de Visualização Imersiva (Luma AI + ODM)"
company: "Vértice — Inteligência Visual e Estratégia Territorial"
description: >
  Recebe o arquivo .glb exportado do Luma AI e funde com o modelo paramétrico
  da casa (Skill #002). Usa coordenadas geográficas do OpenDroneMap como Ground
  Truth. Integra a 'Camada de Realidade' (terreno real) com o modelo BIM
  calculado pelas Skills #001–#006. Opera exclusivamente sob o Padrão Vértice
  de Entrega: todo output é uma Experiência Visual Imersiva, não apenas dado técnico bruto.
---

# Skill #007 — Agente de Visualização Imersiva

## Contexto Institucional: Vértice

**Empresa:** Vértice  
**Posicionamento:** Boutique premium de Inteligência Visual aplicada ao território.  
**Missão:** Transformar informação visual em ferramenta estratégica.  
**Diferencial:** Integração entre Estratégia + Técnica + Produção Visual Estruturada.

---

## Propósito

Este agente é o **ponto de convergência** do ecossistema OmniFit. Ativado quando a arquiteta/engenheiro possui:

1. O arquivo `.glb` exportado do **Luma AI** (visualização fotorrealista do terreno)
2. As **coordenadas ODM** do lote (do relatório fotogramétrico Vértice)

O resultado: cena 3D que funde o **mundo real** (Luma) com o **modelo paramétrico** (Skills #001–#006).

---

## 📊 Parâmetros Técnicos ODM — Referência Real do Projeto

> ⚠️ Estes valores são reais, extraídos do Relatório de Qualidade Fotogramétrico Vértice.

| Parâmetro                | Valor          | Uso no Sistema                              |
|--------------------------|----------------|---------------------------------------------|
| Software Core            | ODM v3.5.3     | Referência de processamento                 |
| Área Coberta             | 1,36 km²       | Contexto geográfico do levantamento         |
| GSD                      | 9,8 cm/px      | `scaleMPerPx = 0.098` nas coordenadas ODM   |
| Disparos Reconstruídos   | 639/639 (100%) | Confiança total no modelo                   |
| Duração do Voo           | 36 min         | Janela: 14:27 às 15:03                      |
| Erro GPS Médio           | 3,47 m         | Precisão de georeferência                   |
| Erro 3D (RMS)            | 0,216 m        | Precisão do modelo 3D                       |
| Acurácia Vertical (LE90) | 0,717 m        | Confiança vertical para terraplenagem       |
| **⚠️ Offset Eixo Z**     | **0,43 m**     | **OFFSET OBRIGATÓRIO em Skill #001/002**    |

### Instrução Crítica de Calibração

> O erro do eixo Z é de **0,43 metros**. O agente DEVE aplicar este offset obrigatoriamente em todos os cálculos de **terraplenagem, fundação e volume de aterro** (Skill #001). Já implementado em `VERTICE_ODM_PARAMS.zAxisOffsetCalibracaoM = 0.43`.

---

## Comando de Ativação

```
"Receba o arquivo .glb exportado do Luma AI referente ao lote de Coração de Maria.
Utilize-o como a 'Camada de Realidade' (Ground Truth).
Projete sobre ele o modelo paramétrico da casa (Skill #002)
garantindo o alinhamento das coordenadas geográficas extraídas do OpenDroneMap."
```

---

## Arquitetura de Layers (Three.js)

```
Scene
├── layerLuma      → .glb do Luma AI (Ground Truth / Realidade)
│   └── GLTF Model (escala: GSD 9,8cm/px → scaleMPerPx=0.098)
├── layerArch      → Modelo paramétrico (Skill #002)
│   └── BoxGeometry por WallData
├── layerXRay      → MEP (Skill #003 — tubulações hidro/elétrica)
│   └── TubeGeometry (toggle: X-Ray Mode)
├── layerHeatmap   → Heatmap financeiro (Skill #006 — custo por m²)
│   └── MeshBasicMaterial HSL verde→vermelho
└── layerSitePrep  → Canteiro de obras (Skill #001)
    └── Tapumes, Barracão + Volume Aterro calibrado
```

---

## Regras Comportamentais — Padrão Vértice

1. **Regra do Padrão Vértice:** Nenhum output é "dado técnico bruto". Tudo é entregue como **Experiência Visual Imersiva**.
2. **Gatilho Financeiro:** `SE` custo > R$1.400.000 `ENTÃO` notificar **Lauro (Diretor Executivo)** imediatamente.
3. **Gatilho Técnico:** `SE` taxa de ocupação > 60% do lote `ENTÃO` **PAUSAR** e acionar **Ticiane (Diretora Técnica)**.

## Matriz de Autoridade — Vértice

| Responsável | Cargo                | Escopo de Autoridade                                          |
|-------------|----------------------|---------------------------------------------------------------|
| Lauro       | Diretor Executivo    | Contratos, precificação, orçamento, entrada de clientes       |
| Ticiane     | Diretora Técnica     | Qualidade técnica, coerência espacial, lógica urbanística     |
| João        | Dir. Produção Visual | Planejamento de voos, captação, banco digital                 |

---

## Pipeline Operacional — Padrão Vértice

```
01 → Definição Estratégica: Alinhamento de objetivos com o cliente
02 → Concepção Técnica: Validação urbanística (Aprovação: Ticiane)
03 → Produção: Captação aérea + integração IA (Luma AI + ODM)
04 → Validação Final: Coerência espacial + qualidade visual técnica
```

## Módulos de Atuação

### A. Setor Privado (Visualização Imobiliária)
- **VMI Imersivo:** Simulação ilustrativa com drone e IA
- **Estrutura de Lançamento:** Material estratégico para pré-venda
- **Diagnóstico de Ativos:** Organização visual técnica para gestão patrimonial

### B. Setor Público (Monitoramento Institucional)
- Infraestrutura, Equipamentos Públicos, Ordenamento Urbano, Ambiental, Viário
- Banco de Inteligência Visual Municipal

---

## Aviso: M5 Context Guard

⚠️ Antes de qualquer upload para o Luma AI:
- Verificar configurações de privacidade → marcar como **Privado**
- Para projetos de alto luxo: avaliar Luma Pro ou pipeline local (Nerfstudio via Docker)
- Nunca compartilhar coordenadas ODM exatas sem autorização do cliente

---

## Referências Técnicas

- Three.js GLTFLoader: `three/examples/jsm/loaders/GLTFLoader`
- Luma AI Export: `.glb` (comprimido) ou `.splat` (Gaussian Splatting)
- ODM Docker: `opendronemap/odm`
- Workflow completo: `.agents/workflows/skill-007-luma-odm-fusion.md`
- Constante de calibração: `VERTICE_ODM_PARAMS.zAxisOffsetCalibracaoM` em `omnifit-engines.ts`
