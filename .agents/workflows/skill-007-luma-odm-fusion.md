---
description: Workflow Pro — Integração Drone + ODM + Luma AI no OmniFit (Skill #007)
---

# 🛠️ Workflow Pro: Drone → ODM → Luma AI → OmniFit

Este workflow documenta o pipeline completo para a **Skill #007 — Agente de Visualização Imersiva**.  
O objetivo é fundir a precisão técnica do OpenDroneMap (ODM) com o poder visual do Luma AI, 
dentro do ecossistema OmniFit.

---

## FASE 1: Captura de Dados com Drone (DJI Air 2S)

**Objetivo:** Capturar dados brutos para dois pipelines distintos.

### Missão A — Para o OpenDroneMap (Precisão Técnica)
- Modo: **Grade / Grid** (fotogrametria)
- Sobreposição: 80% frontal / 70% lateral
- Altitude: 60–80m AGL
- Formato: JPG com GPS EXIF (verificar no DJI Fly: "Salvar localização" ativo)
- Resultado: ~200–400 fotos do lote de Coração de Maria

### Missão B — Para o Luma AI (Visualização "Uau!")
- Modo: **Órbita suave** em torno do lote/estrutura
- Duração: 60–120 segundos de vídeo estável
- Altitude: 15–25m AGL (close, dramático)
- Formato: MP4 4K / NeRF-friendly (sem movimentos bruscos)
- Foco: Luz dourada (golden hour) para resultado cinematográfico

---

## FASE 2: Processamento ODM (Grátis via Docker)

**Objetivo:** Gerar o Terreno Técnico com escala, curvas de nível e coordenadas geográficas reais.

### Pré-requisitos
- Docker Desktop instalado e rodando
- Fotos da Missão A organizadas em uma pasta

### Execução
```powershell
# Cria a pasta de projeto ODM
mkdir C:\ODM\projeto-coracao-de-maria\images

# Copia as fotos do drone para a pasta images
# (copie manualmente do cartão SD do DJI)

# Roda o ODM via Docker (primeira execução baixa ~2GB de imagem)
docker run -ti --rm `
  -v "C:\ODM\projeto-coracao-de-maria:/datasets/code" `
  opendronemap/odm `
  --project-path /datasets

# Aguarda processamento (30–120 min dependendo do hardware)
```

### Outputs Gerados pelo ODM (importante para o OmniFit)
- `odm_dem/dsm.tif` — Modelo Digital de Superfície (altimetria)
- `odm_orthophoto/odm_orthophoto.tif` — Foto aérea ortoretificada
- `odm_report/report.pdf` — Relatório com escala e precisão
- `odm_georeferencing/coords.txt` — **COORD geográficas** → usar no Skill #007

### Extração das coordenadas para o OmniFit
```powershell
# Lê o arquivo de coordenadas geradas pelo ODM
Get-Content "C:\ODM\projeto-coracao-de-maria\odm_georeferencing\coords.txt"

# Usar os valores de latitude/longitude/altitude_base para
# preencher os campos no painel "Camada de Realidade" do OmniFit
```

---

## FASE 3: Geração do Modelo 3D com Luma AI (Grátis)

**Objetivo:** Gerar o arquivo `.glb` que serve como "Camada de Realidade" no OmniFit.

### Passos
1. Acesse [lumalabs.ai](https://lumalabs.ai) e crie uma conta gratuita
2. Clique em **"New Capture"**
3. Faça upload do vídeo da Missão B (MP4 4K)
4. Aguarde o processamento Nerf/Gaussian Splatting (~15–30 min)
5. **⚠️ ATENÇÃO PRIVACIDADE:** Antes de finalizar, verifique as configurações de privacidade:
   - Clique em "Settings" do capture
   - Altere para **"Private"** (disponível na conta Luma gratuita)
   - Para projetos de alto luxo: considere [Luma Pro](https://lumalabs.ai/pricing) para garantia de privacidade contratual
6. Clique em **"Download"** → selecione **".glb"**
7. Renomeie o arquivo: `luma-coracao-de-maria.glb`

---

## FASE 4: Fusão no OmniFit (Skill #007)

**Objetivo:** Carregar o `.glb` do Luma no viewport 3D do OmniFit e alinhar com o modelo paramétrico.

### No Dashboard OmniFit
1. Vá até o painel **"Visualização 3D"**
2. Localize o botão **"Carregar Realidade (.glb Luma AI)"**
3. Selecione o arquivo `luma-coracao-de-maria.glb`
4. Preencha as **Coordenadas ODM** nos campos exibidos:
   - Latitude Base (do `coords.txt` do ODM)
   - Longitude Base
   - Altitude Base (m)
   - Escala do Terreno (m/px — do relatório ODM)
5. Clique em **"Fundir Camadas"**

### O que acontece internamente
- O OmniFit carrega o `.glb` como **layerLuma** (Camada de Realidade/Ground Truth)
- O modelo paramétrico da casa (Skill #002) é projetado **sobre** o terreno real
- As paredes e MEP se alinham às coordenadas extraídas do ODM
- O Heatmap Financeiro sobrepõe ambas as camadas

---

## FASE 5: Entrega para a Arquiteta e Pro Forma

### O que o OmniFit Entrega após a Fusão

| Dado                 | Fonte       | Uso                          |
|----------------------|-------------|------------------------------|
| Topografia real      | ODM         | Cálculo de terraplenagem     |
| Medidas e escala     | ODM         | Pro Forma / Orçamento        |
| Visual imersivo      | Luma AI     | Apresentação ao cliente      |
| Custo por m²        | Skill #006  | Drift Monitor                |
| Estrutura (concreto) | Skill #002  | Memorial Descritivo          |
| MEP (elétrica/hidro) | Skill #003  | Projeto Complementar         |

---

## 🛡️ M5: Context Guard — Aviso de Privacidade

> **ALTO LUXO = ALTA PRIVACIDADE**
>
> - Luma AI (conta gratuita): Modelos podem ficar **públicos** na galeria pública por padrão.
> - **Ação mínima:** Configurar como "Private" imediatamente após o upload (disponível grátis).
> - **Ação recomendada para projetos premium:** Assinar Luma Pro ou usar pipeline local (NeRF Studio + Nerfstudio no Docker).
> - **Regra M5:** Nunca fazer upload de renders ou dados do cliente sem confirmar configurações de privacidade.

---

## Referências Rápidas

- OpenDroneMap (Docker): `docker pull opendronemap/odm`
- Luma AI: [lumalabs.ai](https://lumalabs.ai)
- Three.js GLTFLoader: [threejs.org/docs/#examples/en/loaders/GLTFLoader](https://threejs.org/docs/#examples/en/loaders/GLTFLoader)
- Coordenadas Bahia (Coração de Maria aprox.): Lat -11.67°, Lon -39.46°
