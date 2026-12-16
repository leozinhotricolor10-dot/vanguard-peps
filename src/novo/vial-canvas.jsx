// ── Gerador automático de foto de frasco Vanguard Labs (Canvas 2D) ────────────
// Replica o layout oficial de produto-fotos/gerar.py diretamente no navegador:
// base fotográfica 800x1200 + rótulo plano com projeção cilíndrica (52°),
// iluminação lateral compatível com o vidro e exportação WebP (fallback PNG).

const VIAL_BASE_URL = '/assets/frasco/vial-base-v1.webp';
const VIAL_LOGO_URL = '/assets/frasco/logo-v.png';

// Geometria de referência (1024x1536 em produto-fotos/gerar.py), escalada automaticamente para 800x1200
const VIAL_REF_W = 1024;
const VIAL_REF_H = 1536;
const VIAL_BAND_REF = { x0: 307, y0: 620, x1: 718, y1: 1078 };
const VIAL_THETA_MAX = (52 * Math.PI) / 180;
const VIAL_FONT_FAMILY = '"Montserrat", "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const VIAL_COLORS = {
  bg: '#1b1c20',
  name: '#dee0e4',
  dose: '#76c8de',
  text: '#c8cbd0',
  brand: '#d6d8dc',
  line: '#787c82',
  accentA: '#46aaa5',
  accentB: '#8cded6',
};

const _vialImgCache = {};

function _loadVialAsset(src) {
  if (_vialImgCache[src]) return _vialImgCache[src];
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      delete _vialImgCache[src];
      reject(new Error('Falha ao carregar asset do frasco: ' + src));
    };
    img.src = src;
  });
  _vialImgCache[src] = p;
  return p;
}

/**
 * Separa nome do composto e dosagem a partir do nome completo do produto.
 * Exemplos:
 *   "Retatrutida 15mg"       -> { name: "Retatrutida", dose: "15MG" }
 *   "BPC-157 + TB-500 20mg"  -> { name: "BPC-157 + TB-500", dose: "20MG" }
 *   "Água Bacteriostática 5ml" -> { name: "Água Bacteriostática", dose: "5ML" }
 */
function parseVialNameAndDose(fullName) {
  const raw = String(fullName || '').trim().replace(/\s+/g, ' ');
  if (!raw) return { name: '', dose: '' };

  // Casa dosagem no final, opcionalmente entre parênteses ou precedida por hífen/barra
  const m = raw.match(/^(.*?)(?:\s*[-–—|/]\s*|\s+)\(?(\d+(?:[.,]\d+)?)\s*(mg|mcg|ug|µg|ml|iu|ui|g)\)?\s*$/i);
  if (!m) return { name: raw, dose: '' };

  const prefix = m[1].trim().replace(/[-–—|/\s]+$/, '');
  const num = m[2].replace(',', '.');
  const unit = m[3].toUpperCase();
  if (!prefix) return { name: raw, dose: '' };

  // Evita mutilar blends onde cada composto já tem dosagem (ex: "BPC 10mg+TB 10mg")
  if (prefix.includes('+') && /\d+(?:[.,]\d+)?\s*(?:mg|mcg|ug|µg|ml|iu|ui|g)\b/i.test(prefix)) {
    return { name: raw, dose: '' };
  }

  return { name: prefix, dose: `${num}${unit}` };
}

function _vialSplitName(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  const cands = [];
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    if (b.startsWith('+')) continue; // nunca iniciar a 2ª linha com "+"
    cands.push({
      endsPlus: a.endsWith('+'),
      maxLen: Math.max(a.length, b.length),
      a,
      b,
    });
  }
  cands.sort((x, y) => {
    if (x.endsPlus !== y.endsPlus) return x.endsPlus ? -1 : 1;
    return x.maxLen - y.maxLen;
  });
  return cands.map(c => [c.a, c.b]);
}

function _vialFont(weight, sizePx) {
  return `${weight} ${Math.max(8, Math.round(sizePx))}px ${VIAL_FONT_FAMILY}`;
}

function _vialCapHeight(ctx, fontSize) {
  const m = ctx.measureText('H');
  if (m && typeof m.actualBoundingBoxAscent === 'number' && m.actualBoundingBoxAscent > 0) {
    return m.actualBoundingBoxAscent;
  }
  return fontSize * 0.72;
}

function _vialMeasureTracked(ctx, text, tracking) {
  if (!text) return 0;
  if (!tracking) return ctx.measureText(text).width;
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    w += ctx.measureText(text[i]).width;
    if (i < text.length - 1) w += tracking;
  }
  return w;
}

// Desenha texto alinhado pelo topo das maiúsculas (cap-height) em y, igual ao gerar.py
function _vialDrawText(ctx, x, y, text, color, fontSize, tracking) {
  if (!text) return;
  const ch = _vialCapHeight(ctx, fontSize);
  const baselineY = y + ch;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  if (!tracking) {
    ctx.fillText(text, x, baselineY);
    return;
  }
  let cx = x;
  for (let i = 0; i < text.length; i++) {
    const chStr = text[i];
    ctx.fillText(chStr, cx, baselineY);
    cx += ctx.measureText(chStr).width + tracking;
  }
}

function _drawFallbackLogoV(ctx, x, y, w, h) {
  ctx.save();
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#369b97');
  grad.addColorStop(1, '#7de0d8');
  ctx.fillStyle = grad;
  // V externo
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.28);
  ctx.lineTo(x + w * 0.14, y + h * 0.14);
  ctx.lineTo(x + w * 0.50, y + h * 0.76);
  ctx.lineTo(x + w * 0.86, y + h * 0.14);
  ctx.lineTo(x + w, y + h * 0.28);
  ctx.lineTo(x + w * 0.62, y + h);
  ctx.lineTo(x + w * 0.38, y + h);
  ctx.closePath();
  ctx.fill();
  // Triângulo interno superior
  ctx.beginPath();
  ctx.moveTo(x + w * 0.20, y);
  ctx.lineTo(x + w * 0.80, y);
  ctx.lineTo(x + w * 0.50, y + h * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function _renderFlatLabelCanvas({ name, dose, sku, purity, bandW, bandH, logoImg }) {
  const SS = 2;
  const flatW = Math.round(bandW * (VIAL_THETA_MAX / Math.sin(VIAL_THETA_MAX)) * SS);
  const flatH = Math.round(bandH * SS);

  const c = document.createElement('canvas');
  c.width = flatW;
  c.height = flatH;
  const ctx = c.getContext('2d');

  // Fundo cinza-grafite fosco (#1b1c20)
  ctx.fillStyle = VIAL_COLORS.bg;
  ctx.fillRect(0, 0, flatW, flatH);

  const fx = (u) => {
    const clamped = Math.max(-1, Math.min(1, u * Math.sin(VIAL_THETA_MAX)));
    const th = Math.asin(clamped);
    return ((th / VIAL_THETA_MAX + 1) / 2) * flatW;
  };

  const left = fx(-0.80);
  const right = fx(0.84);
  const avail = right - left;
  const S = (SS * bandH) / 458.0;

  // --- Marca: símbolo V + VANGUARD LABS ---
  let y = 44 * S;
  const brandSize = 25 * S;
  const vh = 40 * S;
  const vw = logoImg && logoImg.naturalHeight
    ? (logoImg.naturalWidth * vh) / logoImg.naturalHeight
    : vh * (149 / 125);

  if (logoImg && logoImg.naturalWidth) {
    ctx.drawImage(logoImg, left, y, vw, vh);
  } else {
    _drawFallbackLogoV(ctx, left, y, vw, vh);
  }

  ctx.font = _vialFont(500, brandSize);
  const bch = _vialCapHeight(ctx, brandSize);
  _vialDrawText(ctx, left + vw + 14 * S, y + (vh - bch) / 2, 'VANGUARD LABS', VIAL_COLORS.brand, brandSize, 0.6 * S);

  // --- Nome do composto (1 linha até 75%; se não couber, quebra em 2 linhas priorizando '+') ---
  const displayName = String(name || 'PEPTIDE').trim();
  const baseSize = 60 * S;
  let lines = null;
  let nameSize = baseSize;

  for (let i = 0; i < 11; i++) {
    const sz = baseSize * (1.0 - i * 0.025);
    ctx.font = _vialFont(600, sz);
    if (ctx.measureText(displayName).width <= avail) {
      lines = [displayName];
      nameSize = sz;
      break;
    }
  }

  if (!lines) {
    let best = null;
    const splits = _vialSplitName(displayName);
    for (let s = 0; s < splits.length; s++) {
      const [a, b] = splits[s];
      for (let i = 0; i < 12; i++) {
        const scale = 0.82 - i * 0.03;
        const sz = baseSize * scale;
        ctx.font = _vialFont(600, sz);
        if (Math.max(ctx.measureText(a).width, ctx.measureText(b).width) <= avail) {
          if (!best || scale > best.scale + 1e-6) {
            best = { scale, lines: [a, b], size: sz };
          }
          break;
        }
      }
    }
    if (best) {
      lines = best.lines;
      nameSize = best.size;
    }
  }

  if (!lines) {
    // Último recurso: reduz a fonte de 1 linha até caber em avail
    let sz = baseSize * 0.55;
    while (sz > baseSize * 0.34) {
      ctx.font = _vialFont(600, sz);
      if (ctx.measureText(displayName).width <= avail) break;
      sz -= 1.5 * S;
    }
    lines = [displayName];
    nameSize = sz;
  }

  ctx.font = _vialFont(600, nameSize);
  const nch = _vialCapHeight(ctx, nameSize);
  const yName = (lines.length === 1 ? 128 : 112) * S;
  const lineGap = nch * 0.55;
  for (let i = 0; i < lines.length; i++) {
    _vialDrawText(ctx, left - 2 * S, yName + i * (nch + lineGap), lines[i], VIAL_COLORS.name, nameSize, 0);
  }
  y = yName + lines.length * nch + (lines.length - 1) * lineGap;

  // --- Dosagem em ciano caixa alta ---
  const cleanDose = String(dose || '').trim().toUpperCase();
  if (cleanDose) {
    let doseSize = 30 * S;
    let doseTracking = 1.2 * S;
    ctx.font = _vialFont(600, doseSize);
    while (_vialMeasureTracked(ctx, cleanDose, doseTracking) > avail && doseSize > 16 * S) {
      doseSize -= 1.5 * S;
      doseTracking = Math.max(0.4 * S, doseTracking * 0.9);
      ctx.font = _vialFont(600, doseSize);
    }
    y += (lines.length === 1 ? 26 : 20) * S;
    _vialDrawText(ctx, left, y, cleanDose, VIAL_COLORS.dose, doseSize, doseTracking);
    y += _vialCapHeight(ctx, doseSize);
  } else {
    y += 12 * S;
  }

  // --- Linha divisória fina ---
  y += 24 * S;
  ctx.strokeStyle = VIAL_COLORS.line;
  ctx.lineWidth = Math.max(1, 1.6 * S);
  ctx.beginPath();
  ctx.moveTo(left, y);
  ctx.lineTo(left + avail * 0.52, y);
  ctx.stroke();

  // --- 99% Purity / Research Use Only ---
  const smallSize = 26 * S;
  ctx.font = _vialFont(500, smallSize);
  const sch = _vialCapHeight(ctx, smallSize);
  const yPur = Math.max(y + 26 * S, 268 * S);
  _vialDrawText(ctx, left, yPur, purity || '99% Purity', VIAL_COLORS.text, smallSize, 0);
  const yRuo = yPur + sch + 22 * S;
  _vialDrawText(ctx, left, yRuo, 'Research Use Only', VIAL_COLORS.text, smallSize, 0);

  // --- Linha tracejada ---
  const yDash = yRuo + sch + 26 * S;
  ctx.save();
  ctx.strokeStyle = VIAL_COLORS.line;
  ctx.lineWidth = Math.max(1, 1.6 * S);
  ctx.setLineDash([7 * S, 5 * S]);
  ctx.beginPath();
  ctx.moveTo(left, yDash);
  ctx.lineTo(right, yDash);
  ctx.stroke();
  ctx.restore();

  // --- SKU + barra de acento teal no canto inferior direito ---
  const skuSize = 25 * S;
  const skuTracking = 0.5 * S;
  const ySku = yDash + 26 * S;
  ctx.font = _vialFont(500, skuSize);
  const kch = _vialCapHeight(ctx, skuSize);
  const cleanSku = String(sku || '').trim().toUpperCase();
  const skuLabel = cleanSku ? `SKU: ${cleanSku}` : '';
  let skuEnd = left;
  if (skuLabel) {
    _vialDrawText(ctx, left, ySku, skuLabel, VIAL_COLORS.text, skuSize, skuTracking);
    skuEnd = left + _vialMeasureTracked(ctx, skuLabel, skuTracking);
  }

  const yb = ySku + kch * 0.55;
  const barW = avail * 0.30;
  const barH = 9 * S;
  const bx1 = right;
  const bx0 = bx1 - barW;

  const barGrad = ctx.createLinearGradient(bx0, yb, bx1, yb);
  barGrad.addColorStop(0, VIAL_COLORS.accentA);
  barGrad.addColorStop(1, VIAL_COLORS.accentB);
  ctx.fillStyle = barGrad;
  ctx.fillRect(bx0, yb - barH, barW, barH);

  const thinX0 = Math.max(bx0 - avail * 0.17, skuEnd + (skuLabel ? 30 * S : 0));
  if (thinX0 < bx0 - 4 * S) {
    ctx.strokeStyle = VIAL_COLORS.accentA;
    ctx.lineWidth = Math.max(1, 1.6 * S);
    ctx.beginPath();
    ctx.moveTo(thinX0, yb - 1 * S);
    ctx.lineTo(bx0, yb - 1 * S);
    ctx.stroke();
    ctx.fillStyle = VIAL_COLORS.accentA;
    for (let k = 0; k < 2; k++) {
      const sx = thinX0 - (k + 1) * 6 * S;
      if (sx > skuEnd + 10 * S) {
        ctx.fillRect(sx, yb - 3 * S, 3 * S, 3 * S);
      }
    }
  }

  return c;
}

// Aplica projeção cilíndrica + sombreamento medido da foto base + granulação sutil de papel fosco
function _warpAndShadeLabel(flatCanvas, bandW, bandH) {
  const out = document.createElement('canvas');
  out.width = bandW;
  out.height = bandH;
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const flatW = flatCanvas.width;
  const flatH = flatCanvas.height;
  const sinMax = Math.sin(VIAL_THETA_MAX);

  // Projeção coluna a coluna: u em [-1, 1] -> theta = asin(u * sin(THETA_MAX))
  for (let x = 0; x < bandW; x++) {
    const u0 = (x / bandW) * 2 - 1;
    const u1 = ((x + 1) / bandW) * 2 - 1;
    const th0 = Math.asin(Math.max(-1, Math.min(1, u0 * sinMax)));
    const th1 = Math.asin(Math.max(-1, Math.min(1, u1 * sinMax)));
    const sx0 = ((th0 / VIAL_THETA_MAX + 1) / 2) * flatW;
    const sx1 = ((th1 / VIAL_THETA_MAX + 1) / 2) * flatW;
    const sw = Math.max(0.5, sx1 - sx0);
    ctx.drawImage(flatCanvas, sx0, 0, sw, flatH, x, 0, 1, bandH);
  }

  // Sombreamento cilíndrico fiel ao mapa de luz da foto base (vial_base.png):
  // brilho suave na borda esquerda, sombra fosca no centro-esquerdo, brilho principal à direita (0.68-0.82), queda antes da borda direita
  const hShade = ctx.createLinearGradient(0, 0, bandW, 0);
  hShade.addColorStop(0.00, 'rgba(255,255,255,0.08)');
  hShade.addColorStop(0.05, 'rgba(255,255,255,0.03)');
  hShade.addColorStop(0.14, 'rgba(0,0,0,0.22)');
  hShade.addColorStop(0.32, 'rgba(0,0,0,0.24)');
  hShade.addColorStop(0.46, 'rgba(0,0,0,0.12)');
  hShade.addColorStop(0.58, 'rgba(255,255,255,0.03)');
  hShade.addColorStop(0.72, 'rgba(255,255,255,0.11)');
  hShade.addColorStop(0.83, 'rgba(255,255,255,0.07)');
  hShade.addColorStop(0.91, 'rgba(0,0,0,0.12)');
  hShade.addColorStop(0.96, 'rgba(255,255,255,0.02)');
  hShade.addColorStop(1.00, 'rgba(255,255,255,0.08)');
  ctx.fillStyle = hShade;
  ctx.fillRect(0, 0, bandW, bandH);

  // Sutil queda vertical de iluminação (topo um pouco mais iluminado que a base)
  const vShade = ctx.createLinearGradient(0, 0, 0, bandH);
  vShade.addColorStop(0.00, 'rgba(255,255,255,0.02)');
  vShade.addColorStop(0.15, 'rgba(255,255,255,0.03)');
  vShade.addColorStop(0.65, 'rgba(0,0,0,0.00)');
  vShade.addColorStop(1.00, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = vShade;
  ctx.fillRect(0, 0, bandW, bandH);

  // Granulação leve determinística para casar com a textura fotográfica do adesivo fosco
  try {
    const imgData = ctx.getImageData(0, 0, bandW, bandH);
    const d = imgData.data;
    let seed = 1337;
    for (let i = 0; i < d.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) | 0;
      const n = ((seed >>> 24) / 255 - 0.5) * 7.5;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(imgData, 0, 0);
  } catch (e) {
    // Se getImageData falhar por qualquer política do ambiente, segue sem granulação
  }

  return out;
}

function _canvasToBlobWithFallback(canvas) {
  return new Promise((resolve) => {
    const finish = (blob, mime) => {
      if (blob) {
        let dataUrl;
        try { dataUrl = canvas.toDataURL(mime, 0.88); } catch { dataUrl = canvas.toDataURL('image/png'); }
        resolve({ dataUrl, blob });
        return;
      }
      // Fallback extremo caso toBlob retorne null
      const dataUrl = canvas.toDataURL('image/png');
      const bin = atob(dataUrl.split(',')[1]);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      resolve({ dataUrl, blob: new Blob([arr], { type: 'image/png' }) });
    };

    if (typeof canvas.toBlob !== 'function') {
      finish(null, 'image/png');
      return;
    }

    canvas.toBlob((webpBlob) => {
      if (webpBlob && webpBlob.type === 'image/webp' && webpBlob.size > 0) {
        finish(webpBlob, 'image/webp');
      } else {
        canvas.toBlob((pngBlob) => finish(pngBlob, 'image/png'), 'image/png');
      }
    }, 'image/webp', 0.88);
  });
}

/**
 * Gera a foto oficial do frasco Vanguard Labs (800x1200 WebP com fallback PNG).
 * @param {object} params
 * @param {string} params.name   Nome do produto (ex: "Retatrutida 15mg" ou "Retatrutida")
 * @param {string} [params.dose] Dosagem opcional (se omitida, extraída automaticamente de `name`)
 * @param {string} [params.sku]  SKU exibido no rodapé do rótulo (ex: "RT15")
 * @param {string} [params.purity] Linha de pureza (padrão: "99% Purity")
 * @returns {Promise<{ dataUrl: string, blob: Blob }>}
 */
async function renderVanguardVial({ name, dose, sku, purity } = {}) {
  // Garante carregamento da fonte web sem travar se estiver offline
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    try {
      await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 700))]);
    } catch (e) {}
  }

  const [baseImg, logoImg] = await Promise.all([
    _loadVialAsset(VIAL_BASE_URL),
    _loadVialAsset(VIAL_LOGO_URL).catch(() => null),
  ]);

  const W = baseImg.naturalWidth || 800;
  const H = baseImg.naturalHeight || 1200;

  const parsed = dose ? { name: String(name || '').trim(), dose: String(dose).trim() } : parseVialNameAndDose(name);
  const labelName = parsed.name || String(name || 'Vanguard').trim();
  const labelDose = parsed.dose || '';

  const sx = W / VIAL_REF_W;
  const sy = H / VIAL_REF_H;
  const x0 = Math.round(VIAL_BAND_REF.x0 * sx);
  const y0 = Math.round(VIAL_BAND_REF.y0 * sy);
  const x1 = Math.round(VIAL_BAND_REF.x1 * sx);
  const y1 = Math.round(VIAL_BAND_REF.y1 * sy);
  const bandW = x1 - x0;
  const bandH = y1 - y0;

  const flatCanvas = _renderFlatLabelCanvas({
    name: labelName,
    dose: labelDose,
    sku: sku || '',
    purity: purity || '99% Purity',
    bandW,
    bandH,
    logoImg,
  });
  const shadedBand = _warpAndShadeLabel(flatCanvas, bandW, bandH);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Contexto Canvas 2D indisponível.');

  ctx.drawImage(baseImg, 0, 0, W, H);
  // Substitui integralmente a faixa do rótulo com transição suave nas bordas laterais
  ctx.drawImage(shadedBand, x0, y0, bandW, bandH);

  // Suavização de 1px nas bordas superior/inferior do rótulo para integrar com o vidro
  ctx.save();
  const topEdge = ctx.createLinearGradient(0, y0, 0, y0 + 2);
  topEdge.addColorStop(0, 'rgba(10,12,14,0.35)');
  topEdge.addColorStop(1, 'rgba(10,12,14,0)');
  ctx.fillStyle = topEdge;
  ctx.fillRect(x0, y0, bandW, 2);

  const botEdge = ctx.createLinearGradient(0, y1 - 2, 0, y1);
  botEdge.addColorStop(0, 'rgba(10,12,14,0)');
  botEdge.addColorStop(1, 'rgba(10,12,14,0.35)');
  ctx.fillStyle = botEdge;
  ctx.fillRect(x0, y1 - 2, bandW, 2);
  ctx.restore();

  return _canvasToBlobWithFallback(canvas);
}
