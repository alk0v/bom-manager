const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');
const pcbStackup = require('pcb-stackup');
const wtg = require('whats-that-gerber');
const xmlElementString = require('xml-element-string');

const MAX_CACHE_ENTRIES = 20;
const MAX_ZIP_SIZE_BYTES = 50 * 1024 * 1024;
const gerberCache = new Map();

const KNOWN_GERBER_EXTENSIONS = new Set([
  '.gbr', '.gbx', '.ger', '.pho', '.art',
  '.gtl', '.gbl', '.gts', '.gbs', '.gto', '.gbo', '.gtp', '.gbp',
  '.gm1', '.gm2', '.gm3', '.gm4', '.gko', '.gml', '.dim', '.mil',
  '.g1', '.g2', '.g3', '.g4', '.gp1', '.gp2', '.in1', '.in2',
  '.drl', '.xln', '.exc', '.drd', '.tap', '.npt',
  '.cmp', '.sol', '.stc', '.sts', '.plc', '.pls', '.crc', '.crs',
  '.top', '.bot', '.tsm', '.bsm', '.tsk', '.bsk', '.tsp', '.bsp',
  '.smt', '.smb', '.sst', '.ssb', '.spt', '.spb',
  '.oln', '.mln', '.fab'
]);

const IGNORED_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.bmp', '.ico',
  '.pdf', '.html', '.htm', '.csv', '.tsv', '.xlsx', '.xls', '.doc', '.docx',
  '.zip', '.7z', '.rar', '.tar', '.gz', '.tgz',
  '.gbrjob', '.pos', '.cpl', '.bom', '.json', '.xml', '.md',
  '.step', '.stp', '.stl', '.iges', '.igs', '.kicad_pcb', '.kicad_sch', '.sch', '.brd',
  '.gpi', '.dri', '.log', '.ds_store'
]);

const LAYER_ORDER_WEIGHT = {
  outline: 0,
  drill: 1,
  'silkscreen:top': 2,
  'solderpaste:top': 3,
  'soldermask:top': 4,
  'copper:top': 5,
  'copper:inner': 6,
  'copper:bottom': 7,
  'soldermask:bottom': 8,
  'solderpaste:bottom': 9,
  'silkscreen:bottom': 10
};

/**
 * Store value in bounded LRU map.
 */
function setCache(key, value) {
  if (gerberCache.has(key)) {
    gerberCache.delete(key);
  } else if (gerberCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = gerberCache.keys().next().value;
    gerberCache.delete(oldestKey);
  }
  gerberCache.set(key, value);
}

/**
 * Invalidate cached Gerber renders for a specific project file.
 */
function invalidateGerberCache(projectId, fileId) {
  const prefix = `${projectId}:${fileId}:`;
  for (const key of gerberCache.keys()) {
    if (key.startsWith(prefix)) {
      gerberCache.delete(key);
    }
  }
}

/**
 * Determine if a zip entry should be ignored based on path/name.
 */
function isIgnoredZipEntry(entry) {
  if (!entry || entry.isDirectory) return true;
  const entryName = (entry.entryName || '').replace(/\\/g, '/');
  if (!entryName) return true;

  const baseName = path.posix.basename(entryName);
  const lowerName = entryName.toLowerCase();
  const lowerBase = baseName.toLowerCase();

  if (
    lowerName.startsWith('__macosx/') ||
    lowerName.includes('/__macosx/') ||
    lowerBase.startsWith('.') ||
    lowerBase === 'thumbs.db' ||
    lowerBase === 'desktop.ini'
  ) {
    return true;
  }

  const ext = path.posix.extname(lowerBase);
  if (IGNORED_EXTENSIONS.has(ext)) {
    return true;
  }

  return false;
}

/**
 * Check whether text content looks like Gerber RS-274X or Excellon drill data.
 */
function looksLikeGerberOrDrillContent(text) {
  if (!text || text.includes('\u0000')) return false;
  const head = text.slice(0, 2048);
  // Gerber directives
  if (/%FS|%MO|%ADD|G04\b/i.test(head)) {
    return true;
  }
  // Excellon drill directives
  if (/(^|\r?\n)\s*M48\b/i.test(head)) {
    return true;
  }
  if (/(^|\r?\n)\s*(INCH|METRIC)\b/i.test(head) && /(^|\r?\n)\s*(T\d+C[\d.]+|X[+-]?\d+Y[+-]?\d+)/i.test(head)) {
    return true;
  }
  if (/(^|\r?\n)\s*T0?1C[\d.]+/i.test(head)) {
    return true;
  }
  return false;
}

/**
 * Check if a file on disk is a ZIP archive containing Gerber / Excellon files.
 * Safe wrapper that returns false on any read/parse error.
 */
function isGerberZipFile(filePath) {
  try {
    if (!filePath || !fs.existsSync(filePath)) return false;
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size === 0 || stat.size > MAX_ZIP_SIZE_BYTES) return false;
    if (path.extname(filePath).toLowerCase() !== '.zip') return false;

    const zip = new AdmZip(filePath);
    const entries = zip.getEntries();

    for (const entry of entries) {
      if (isIgnoredZipEntry(entry)) continue;
      const base = path.posix.basename(entry.entryName);
      const ext = path.posix.extname(base).toLowerCase();

      if (KNOWN_GERBER_EXTENSIONS.has(ext)) {
        return true;
      }

      if (ext === '.txt' || ext === '') {
        const buf = entry.getData();
        const snippet = buf.subarray(0, 1024).toString('utf8');
        if (looksLikeGerberOrDrillContent(snippet)) {
          return true;
        }
      }
    }

    return false;
  } catch (_) {
    return false;
  }
}

/**
 * Parse Gerber X2 TF.FileFunction attribute from Gerber header.
 */
function parseFileFunctionAttribute(content) {
  const head = content.slice(0, 4096);
  const x2Match = head.match(/%TF\.FileFunction,([^%*]+)\*%/i) ||
    head.match(/G04\s+#@!\s+TF\.FileFunction,([^*]+)\*/i);

  if (!x2Match) return null;

  const tokens = x2Match[1].split(',').map(t => t.trim().toLowerCase());
  const fn = tokens[0] || '';
  const hasTop = tokens.includes('top');
  const hasBot = tokens.includes('bot') || tokens.includes('bottom');
  const hasInr = tokens.includes('inr') || tokens.includes('inner');

  if (fn === 'copper') {
    if (hasTop) return { type: wtg.TYPE_COPPER, side: wtg.SIDE_TOP };
    if (hasBot) return { type: wtg.TYPE_COPPER, side: wtg.SIDE_BOTTOM };
    if (hasInr) return { type: wtg.TYPE_COPPER, side: wtg.SIDE_INNER };
  }

  if (fn === 'soldermask') {
    if (hasTop) return { type: wtg.TYPE_SOLDERMASK, side: wtg.SIDE_TOP };
    if (hasBot) return { type: wtg.TYPE_SOLDERMASK, side: wtg.SIDE_BOTTOM };
  }

  if (fn === 'legend') {
    if (hasTop) return { type: wtg.TYPE_SILKSCREEN, side: wtg.SIDE_TOP };
    if (hasBot) return { type: wtg.TYPE_SILKSCREEN, side: wtg.SIDE_BOTTOM };
  }

  if (fn === 'paste') {
    if (hasTop) return { type: wtg.TYPE_SOLDERPASTE, side: wtg.SIDE_TOP };
    if (hasBot) return { type: wtg.TYPE_SOLDERPASTE, side: wtg.SIDE_BOTTOM };
  }

  if (fn === 'profile') {
    return { type: wtg.TYPE_OUTLINE, side: wtg.SIDE_ALL };
  }

  if (fn === 'plated' || fn === 'nonplated' || fn === 'mixedplating') {
    return { type: wtg.TYPE_DRILL, side: wtg.SIDE_ALL };
  }

  if (fn === 'assemblydrawing' || fn === 'fabricationdrawing' || fn === 'otherdrawing') {
    const side = hasTop ? wtg.SIDE_TOP : (hasBot ? wtg.SIDE_BOTTOM : wtg.SIDE_ALL);
    return { type: wtg.TYPE_DRAWING, side };
  }

  return null;
}

/**
 * Identify Gerber / Drill layer type and side using a 3-tier strategy:
 *   1. Gerber X2 TF.FileFunction attributes (e.g. KiCad, DipTrace, Altium)
 *   2. Excellon drill header detection
 *   3. Filename heuristics (whats-that-gerber + DipTrace/generic patterns)
 */
function identifyLayer(filename, content) {
  const x2 = parseFileFunctionAttribute(content);
  if (x2) return x2;

  const head = content.slice(0, 2048);
  const ext = path.posix.extname(filename).toLowerCase();

  if (
    /(^|\r?\n)\s*M48\b/i.test(head) ||
    (/(^|\r?\n)\s*T0?1C[\d.]+/i.test(head) && ['.drl', '.xln', '.txt', '.exc', '.drd'].includes(ext))
  ) {
    return { type: wtg.TYPE_DRILL, side: wtg.SIDE_ALL };
  }

  // Fallback to whats-that-gerber filename matcher
  const wtgResult = wtg([filename])[filename];
  if (wtgResult && wtgResult.type && wtgResult.type !== wtg.TYPE_DRAWING) {
    return {
      type: wtgResult.type,
      side: wtgResult.side || (wtgResult.type === wtg.TYPE_OUTLINE || wtgResult.type === wtg.TYPE_DRILL ? wtg.SIDE_ALL : null)
    };
  }

  // Generic / DipTrace filename heuristics
  const base = path.posix.basename(filename, ext).toLowerCase();
  if (/outline|edge[_-]?cuts|profile|board[_-]?outline/.test(base)) {
    return { type: wtg.TYPE_OUTLINE, side: wtg.SIDE_ALL };
  }
  if (/drill|pth|npth|through/.test(base)) {
    return { type: wtg.TYPE_DRILL, side: wtg.SIDE_ALL };
  }
  if (/top.*mask|mask.*top|f[_.-]?mask/.test(base)) {
    return { type: wtg.TYPE_SOLDERMASK, side: wtg.SIDE_TOP };
  }
  if (/bot(tom)?.*mask|mask.*bot(tom)?|b[_.-]?mask/.test(base)) {
    return { type: wtg.TYPE_SOLDERMASK, side: wtg.SIDE_BOTTOM };
  }
  if (/top.*silk|silk.*top|f[_.-]?silks?/.test(base)) {
    return { type: wtg.TYPE_SILKSCREEN, side: wtg.SIDE_TOP };
  }
  if (/bot(tom)?.*silk|silk.*bot(tom)?|b[_.-]?silks?/.test(base)) {
    return { type: wtg.TYPE_SILKSCREEN, side: wtg.SIDE_BOTTOM };
  }
  if (/top.*paste|paste.*top|f[_.-]?paste/.test(base)) {
    return { type: wtg.TYPE_SOLDERPASTE, side: wtg.SIDE_TOP };
  }
  if (/bot(tom)?.*paste|paste.*bot(tom)?|b[_.-]?paste/.test(base)) {
    return { type: wtg.TYPE_SOLDERPASTE, side: wtg.SIDE_BOTTOM };
  }
  if (/(^|\b)top(\b|$)|f[_.-]?cu|top.*copper|copper.*top/.test(base)) {
    return { type: wtg.TYPE_COPPER, side: wtg.SIDE_TOP };
  }
  if (/(^|\b)bot(tom)?(\b|$)|b[_.-]?cu|bot(tom)?.*copper|copper.*bot(tom)?/.test(base)) {
    return { type: wtg.TYPE_COPPER, side: wtg.SIDE_BOTTOM };
  }

  return { type: wtg.TYPE_DRAWING, side: wtg.SIDE_ALL };
}

/**
 * Namespace all internal SVG IDs inside an SVG string to prevent DOM ID collisions
 * when multiple SVGs (e.g. Top & Bottom side-by-side or individual layers) are mounted simultaneously.
 * Preserves CSS class names so theme selectors remain intact.
 */
function namespaceSvgIds(svgString, prefix) {
  if (!svgString) return svgString;

  const ids = new Set();
  const idRegex = /\bid="([^"]+)"/g;
  let match;
  while ((match = idRegex.exec(svgString)) !== null) {
    ids.add(match[1]);
  }

  let out = svgString;
  for (const id of ids) {
    // Keep the outer <svg id="pcb-viewer_top"> / <svg id="pcb-viewer_bottom"> unique as-is if already prefixed
    if (id.startsWith('pcb-viewer_top') && id === 'pcb-viewer_top') continue;
    if (id.startsWith('pcb-viewer_bottom') && id === 'pcb-viewer_bottom') continue;

    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const newId = `${prefix}${id}`;
    out = out
      .replace(new RegExp(`id="${escaped}"`, 'g'), `id="${newId}"`)
      .replace(new RegExp(`url\\(#${escaped}\\)`, 'g'), `url(#${newId})`)
      .replace(new RegExp(`href="#${escaped}"`, 'g'), `href="#${newId}"`);
  }

  // Strip any accidental script tags as defense-in-depth
  out = out.replace(/<script[\s\S]*?<\/script>/gi, '');
  return out;
}

/**
 * Build a standalone SVG for an individual layer aligned exactly to the full board viewBox.
 */
function buildAlignedLayerSvg(layer, boardViewBox, boardUnits, index) {
  const converter = layer.converter;
  if (!converter || !converter.layer || converter.layer.length === 0) {
    return null;
  }

  const [vx, vy, vw, vh] = boardViewBox;
  const layerUnits = converter.units || boardUnits || 'in';
  const targetUnits = boardUnits || layerUnits;
  const scale = targetUnits === layerUnits ? 1 : (targetUnits === 'in' ? 1 / 25.4 : 25.4);

  const yTranslate = vh + 2 * vy;
  const flipTransform = `translate(0,${yTranslate}) scale(1,-1)`;
  const contentGroup = scale !== 1
    ? xmlElementString('g', { transform: `scale(${scale},${scale})` }, converter.layer)
    : converter.layer.join('');

  const children = [];
  if (converter.defs && converter.defs.length > 0) {
    children.push(xmlElementString('defs', {}, converter.defs));
  }

  children.push(
    xmlElementString(
      'g',
      {
        transform: flipTransform,
        fill: 'currentColor',
        stroke: 'currentColor'
      },
      [contentGroup]
    )
  );

  const rawSvg = xmlElementString(
    'svg',
    {
      version: '1.1',
      xmlns: 'http://www.w3.org/2000/svg',
      'xmlns:xlink': 'http://www.w3.org/1999/xlink',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'stroke-width': '0',
      'fill-rule': 'evenodd',
      'clip-rule': 'evenodd',
      viewBox: `${vx} ${vy} ${vw} ${vh}`,
      width: `${vw / 1000}${targetUnits}`,
      height: `${vh / 1000}${targetUnits}`
    },
    children
  );

  return namespaceSvgIds(rawSvg, `gv_l${index}_`);
}

function getLayerSortWeight(layer) {
  if (layer.type === 'outline') return LAYER_ORDER_WEIGHT.outline;
  if (layer.type === 'drill') return LAYER_ORDER_WEIGHT.drill;
  const key = `${layer.type}:${layer.side || 'all'}`;
  if (key in LAYER_ORDER_WEIGHT) return LAYER_ORDER_WEIGHT[key];
  return 99;
}

/**
 * Parse and render a Gerber/Excellon ZIP archive into top/bottom composite SVGs
 * and individual aligned layer SVGs.
 */
async function renderGerberZip(filePath, cacheKey = '') {
  if (!fs.existsSync(filePath)) {
    const err = new Error('Gerber archive not found on disk');
    err.statusCode = 404;
    throw err;
  }

  const stat = fs.statSync(filePath);
  if (stat.size > MAX_ZIP_SIZE_BYTES) {
    const err = new Error('Gerber archive exceeds maximum supported size (50 MB)');
    err.statusCode = 400;
    throw err;
  }

  const fullCacheKey = `${cacheKey}:${stat.mtimeMs}:${stat.size}`;
  if (cacheKey && gerberCache.has(fullCacheKey)) {
    const cached = gerberCache.get(fullCacheKey);
    // Refresh LRU order
    gerberCache.delete(fullCacheKey);
    gerberCache.set(fullCacheKey, cached);
    return cached;
  }

  const zip = new AdmZip(filePath);
  const entries = zip.getEntries();

  const layerInputs = [];
  const skippedFiles = [];

  for (const entry of entries) {
    if (isIgnoredZipEntry(entry)) {
      if (!entry.isDirectory && entry.entryName) {
        const base = path.posix.basename(entry.entryName);
        if (base && !base.startsWith('.')) {
          skippedFiles.push(entry.entryName);
        }
      }
      continue;
    }

    const filename = path.posix.basename(entry.entryName);
    const ext = path.posix.extname(filename).toLowerCase();
    const buf = entry.getData();

    if (!buf || buf.length === 0) {
      skippedFiles.push(entry.entryName);
      continue;
    }

    // Reject binary files masquerading as unknown extensions
    if (buf.subarray(0, 1024).includes(0)) {
      skippedFiles.push(entry.entryName);
      continue;
    }

    const content = buf.toString('utf8');
    if (!KNOWN_GERBER_EXTENSIONS.has(ext) && !looksLikeGerberOrDrillContent(content)) {
      skippedFiles.push(entry.entryName);
      continue;
    }

    const identified = identifyLayer(filename, content);
    layerInputs.push({
      filename,
      gerber: content,
      type: identified.type,
      side: identified.side
    });
  }

  if (layerInputs.length === 0) {
    const err = new Error('No valid Gerber or Excellon drill files found inside this ZIP archive');
    err.statusCode = 400;
    throw err;
  }

  const hasOutline = layerInputs.some(l => l.type === wtg.TYPE_OUTLINE);

  let stackup = await pcbStackup(layerInputs, {
    id: 'pcb-viewer',
    maskWithOutline: hasOutline,
    outlineGapFill: 0.011
  });

  // Fallback if outline clipping yielded an empty bounding box
  if (
    hasOutline &&
    (!stackup?.top?.viewBox || stackup.top.width <= 0 || stackup.top.height <= 0)
  ) {
    stackup = await pcbStackup(layerInputs, {
      id: 'pcb-viewer',
      maskWithOutline: false
    });
  }

  const units = stackup.top.units || 'in';
  const widthRaw = Number(stackup.top.width) || 0;
  const heightRaw = Number(stackup.top.height) || 0;
  const widthMm = units === 'mm' ? widthRaw : widthRaw * 25.4;
  const heightMm = units === 'mm' ? heightRaw : heightRaw * 25.4;
  const widthIn = units === 'in' ? widthRaw : widthRaw / 25.4;
  const heightIn = units === 'in' ? heightRaw : heightRaw / 25.4;

  const boardViewBox = Array.isArray(stackup.top.viewBox) && stackup.top.viewBox.length === 4
    ? stackup.top.viewBox
    : [0, 0, 0, 0];

  const sortedLayers = [...(stackup.layers || [])].sort(
    (a, b) => getLayerSortWeight(a) - getLayerSortWeight(b)
  );

  const layers = sortedLayers
    .map((layer, index) => {
      const svg = buildAlignedLayerSvg(layer, boardViewBox, units, index);
      if (!svg) return null;
      return {
        id: `layer-${index}`,
        filename: layer.filename,
        type: layer.type || 'drawing',
        side: layer.side || 'all',
        svg,
        viewBox: boardViewBox
      };
    })
    .filter(Boolean);

  const result = {
    board: {
      widthMm: Math.round(widthMm * 100) / 100,
      heightMm: Math.round(heightMm * 100) / 100,
      widthIn: Math.round(widthIn * 1000) / 1000,
      heightIn: Math.round(heightIn * 1000) / 1000,
      units,
      viewBox: boardViewBox
    },
    top: {
      svg: namespaceSvgIds(stackup.top.svg, 'gv_top_'),
      viewBox: stackup.top.viewBox,
      width: stackup.top.width,
      height: stackup.top.height,
      units: stackup.top.units
    },
    bottom: {
      svg: namespaceSvgIds(stackup.bottom.svg, 'gv_bot_'),
      viewBox: stackup.bottom.viewBox,
      width: stackup.bottom.width,
      height: stackup.bottom.height,
      units: stackup.bottom.units
    },
    layers,
    skippedFiles
  };

  if (cacheKey) {
    setCache(fullCacheKey, result);
  }

  return result;
}

module.exports = {
  isGerberZipFile,
  renderGerberZip,
  invalidateGerberCache
};
