export const DEFAULT_LABEL_SIZES = [
  {
    id: '24x14_landscape',
    name: '24 × 14 mm',
    widthMm: 24,
    heightMm: 14,
    builtIn: true
  }
];

export const LABEL_SIZES = DEFAULT_LABEL_SIZES;

export const DEFAULT_LABEL_MARGINS_MM = {
  top: 0.6,
  right: 0.8,
  bottom: 0.6,
  left: 0.8
};

export const LABEL_LAYOUTS = [
  { id: '1x1', label: '1×1', rows: 1, cols: 1, cellCount: 1 },
  { id: '2x1', label: '2×1', rows: 2, cols: 1, cellCount: 2 },
  { id: '1plus2', label: '1+2', rows: 2, cols: 2, cellCount: 3 },
  { id: '2plus1', label: '2+1', rows: 2, cols: 2, cellCount: 3 },
  { id: '2x2', label: '2×2', rows: 2, cols: 2, cellCount: 4 }
];

export const COMPONENT_LABEL_FIELDS = [
  { id: 'component', labelKey: 'printLabels.fields.component' },
  { id: 'package', labelKey: 'printLabels.fields.package' },
  { id: 'marking', labelKey: 'printLabels.fields.marking' },
  { id: 'shortDescription', labelKey: 'printLabels.fields.shortDescription' },
  { id: 'description', labelKey: 'printLabels.fields.description' },
  { id: 'category', labelKey: 'printLabels.fields.category' },
  { id: 'vendorName', labelKey: 'printLabels.fields.vendorName' },
  { id: 'mountType', labelKey: 'printLabels.fields.mountType' },
  { id: 'pins', labelKey: 'printLabels.fields.pins' },
  { id: 'packageAndMount', labelKey: 'printLabels.fields.packageAndMount' },
  { id: 'specs', labelKey: 'printLabels.fields.specs' },
  { id: 'qty', labelKey: 'printLabels.fields.qty' },
  { id: 'id', labelKey: 'printLabels.fields.id' },
  { id: 'custom', labelKey: 'printLabels.fields.custom' },
  { id: 'none', labelKey: 'printLabels.fields.none' }
];

export const FONT_SIZE_OPTIONS = [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 10, 11, 12];

const PREFS_STORAGE_KEY = 'bom_label_print_prefs_v1';
const TEMPLATES_STORAGE_KEY = 'bom_label_templates_v1';
const LABEL_SIZES_STORAGE_KEY = 'bom_label_sizes_v1';

const DEFAULT_CELL_FIELD_SEQUENCE = ['component', 'package', 'shortDescription', 'marking'];

/**
 * Creates a default cell definition for a given cell index (0..3).
 */
export function createDefaultCell(index = 0) {
  const field = DEFAULT_CELL_FIELD_SEQUENCE[index] || 'none';
  return {
    field,
    fontSize: index === 0 ? 7.5 : 5.5,
    bold: index === 0,
    mono: field !== 'shortDescription' && field !== 'description',
    align: index === 0 ? 'left' : 'left',
    customText: '',
    shortNumber: false
  };
}

/**
 * Ensures a template's cells array matches the cellCount of the given layoutId,
 * preserving existing cells by index and filling missing slots with defaults.
 */
export function normalizeTemplateCells(layoutId, existingCells = []) {
  const layout = LABEL_LAYOUTS.find(l => l.id === layoutId) || LABEL_LAYOUTS[2];
  const cells = [];
  for (let i = 0; i < layout.cellCount; i++) {
    const prev = Array.isArray(existingCells) ? existingCells[i] : null;
    const fallback = createDefaultCell(i);
    if (prev && typeof prev === 'object') {
      cells.push({
        field: typeof prev.field === 'string' ? prev.field : fallback.field,
        fontSize: Number(prev.fontSize) > 0 ? Number(prev.fontSize) : fallback.fontSize,
        bold: prev.bold !== undefined ? Boolean(prev.bold) : fallback.bold,
        mono: prev.mono !== undefined ? Boolean(prev.mono) : fallback.mono,
        align: ['left', 'center', 'right'].includes(prev.align) ? prev.align : fallback.align,
        customText: typeof prev.customText === 'string' ? prev.customText : '',
        shortNumber: Boolean(prev.shortNumber)
      });
    } else {
      cells.push(fallback);
    }
  }
  return cells;
}

export const DEFAULT_TEMPLATES = [
  {
    id: 'tpl_2x1_default',
    name: '2×1 Part + Package',
    nameKey: 'printLabels.builtinTemplates.tpl_2x1_default',
    layoutId: '2x1',
    showDividers: true,
    showBorder: false,
    builtIn: true,
    cells: [
      { field: 'component', fontSize: 7.5, bold: true, mono: true, align: 'center', customText: '' },
      { field: 'package', fontSize: 6, bold: false, mono: true, align: 'center', customText: '' }
    ]
  },
  {
    id: 'tpl_1x1_default',
    name: '1×1 Part Only',
    nameKey: 'printLabels.builtinTemplates.tpl_1x1_default',
    layoutId: '1x1',
    showDividers: false,
    showBorder: false,
    builtIn: true,
    cells: [
      { field: 'component', fontSize: 9, bold: true, mono: true, align: 'center', customText: '' }
    ]
  },
  {
    id: 'tpl_1plus2_default',
    name: '1+2 Wide Top + 2 Bottom',
    nameKey: 'printLabels.builtinTemplates.tpl_1plus2_default',
    layoutId: '1plus2',
    showDividers: true,
    showBorder: false,
    builtIn: true,
    cells: [
      { field: 'component', fontSize: 7.5, bold: true, mono: true, align: 'center', customText: '' },
      { field: 'package', fontSize: 5.5, bold: false, mono: true, align: 'left', customText: '' },
      { field: 'marking', fontSize: 5.5, bold: false, mono: true, align: 'right', customText: '' }
    ]
  },
  {
    id: 'tpl_2plus1_default',
    name: '2+1 Top 2 + Wide Bottom',
    nameKey: 'printLabels.builtinTemplates.tpl_2plus1_default',
    layoutId: '2plus1',
    showDividers: true,
    showBorder: false,
    builtIn: true,
    cells: [
      { field: 'component', fontSize: 6.5, bold: true, mono: true, align: 'left', customText: '' },
      { field: 'package', fontSize: 5.5, bold: false, mono: true, align: 'right', customText: '' },
      { field: 'shortDescription', fontSize: 5.5, bold: false, mono: false, align: 'center', customText: '' }
    ]
  },
  {
    id: 'tpl_2x2_default',
    name: '2×2 Compact Grid',
    nameKey: 'printLabels.builtinTemplates.tpl_2x2_default',
    layoutId: '2x2',
    showDividers: true,
    showBorder: false,
    builtIn: true,
    cells: [
      { field: 'component', fontSize: 6.5, bold: true, mono: true, align: 'left', customText: '' },
      { field: 'package', fontSize: 5.5, bold: true, mono: true, align: 'right', customText: '' },
      { field: 'shortDescription', fontSize: 5, bold: false, mono: false, align: 'left', customText: '' },
      { field: 'marking', fontSize: 5, bold: false, mono: true, align: 'right', customText: '' }
    ]
  }
];

function cloneTemplates(list) {
  return JSON.parse(JSON.stringify(list));
}

function sanitizeTemplate(tpl) {
  const mappedLayoutId = tpl?.layoutId === '1x2' ? '1plus2' : tpl?.layoutId;
  const layoutId = LABEL_LAYOUTS.some(l => l.id === mappedLayoutId) ? mappedLayoutId : '2x1';
  const id = tpl?.id === 'tpl_1x2_default' ? 'tpl_1plus2_default' : String(tpl?.id || `tpl_${Date.now()}`);
  const nameKey = tpl?.nameKey === 'printLabels.builtinTemplates.tpl_1x2_default'
    ? 'printLabels.builtinTemplates.tpl_1plus2_default'
    : (tpl?.nameKey || undefined);
  return {
    id,
    name: String(tpl?.name || 'Template'),
    nameKey,
    layoutId,
    showDividers: tpl?.showDividers !== undefined ? Boolean(tpl.showDividers) : true,
    showBorder: Boolean(tpl?.showBorder),
    builtIn: Boolean(tpl?.builtIn),
    cells: normalizeTemplateCells(layoutId, tpl?.cells)
  };
}

function cloneSizes(list) {
  return JSON.parse(JSON.stringify(list));
}

function clampDimensionMm(val, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.round(Math.min(300, Math.max(5, num)) * 10) / 10;
}

function sanitizeLabelSize(size) {
  const widthMm = clampDimensionMm(size?.widthMm, 24);
  const heightMm = clampDimensionMm(size?.heightMm, 14);
  const id = String(size?.id || `size_${Date.now()}`);
  const rawName = typeof size?.name === 'string' ? size.name.trim() : '';
  return {
    id,
    name: rawName || `${widthMm} × ${heightMm} mm`,
    widthMm,
    heightMm,
    builtIn: Boolean(size?.builtIn)
  };
}

/**
 * Loads label sizes from localStorage, ensuring built-in sizes are present.
 */
export function loadLabelSizes() {
  try {
    if (typeof localStorage === 'undefined') return cloneSizes(DEFAULT_LABEL_SIZES);
    const raw = localStorage.getItem(LABEL_SIZES_STORAGE_KEY);
    if (!raw) return cloneSizes(DEFAULT_LABEL_SIZES);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return cloneSizes(DEFAULT_LABEL_SIZES);
    }
    const sanitized = parsed.map(sanitizeLabelSize);
    for (const def of DEFAULT_LABEL_SIZES) {
      if (!sanitized.some(s => s.id === def.id)) {
        sanitized.unshift(cloneSizes(def));
      }
    }
    return sanitized;
  } catch {
    return cloneSizes(DEFAULT_LABEL_SIZES);
  }
}

/**
 * Persists label sizes array to localStorage.
 */
export function saveLabelSizes(sizes) {
  try {
    if (typeof localStorage === 'undefined') return;
    const normalized = (sizes || []).map(sanitizeLabelSize);
    localStorage.setItem(LABEL_SIZES_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage errors
  }
}

/**
 * Loads persisted size/template preferences from localStorage.
 */
export function loadLabelPreferences(availableSizes) {
  const sizes = Array.isArray(availableSizes) && availableSizes.length > 0
    ? availableSizes
    : loadLabelSizes();
  const defaults = {
    sizeId: sizes[0]?.id || '24x14_landscape',
    templateId: 'tpl_2x1_default'
  };
  try {
    if (typeof localStorage === 'undefined') return defaults;
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      sizeId: sizes.some(s => s.id === parsed.sizeId) ? parsed.sizeId : defaults.sizeId,
      templateId: parsed.templateId || defaults.templateId
    };
  } catch {
    return defaults;
  }
}

/**
 * Saves size/template preferences to localStorage.
 */
export function saveLabelPreferences(prefs) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({
      sizeId: prefs.sizeId,
      templateId: prefs.templateId
    }));
  } catch {
    // ignore storage errors
  }
}

/**
 * Loads label templates from localStorage, falling back to normalized DEFAULT_TEMPLATES.
 */
export function loadLabelTemplates() {
  try {
    if (typeof localStorage === 'undefined') return cloneTemplates(DEFAULT_TEMPLATES);
    const raw = localStorage.getItem(TEMPLATES_STORAGE_KEY);
    if (!raw) return cloneTemplates(DEFAULT_TEMPLATES);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return cloneTemplates(DEFAULT_TEMPLATES);
    }
    return parsed.map(sanitizeTemplate);
  } catch {
    return cloneTemplates(DEFAULT_TEMPLATES);
  }
}

/**
 * Persists label templates array to localStorage.
 */
export function saveLabelTemplates(templates) {
  try {
    if (typeof localStorage === 'undefined') return;
    const normalized = (templates || []).map(sanitizeTemplate);
    localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage errors
  }
}

/**
 * Restores built-in default templates in localStorage and returns them.
 */
export function resetDefaultTemplates() {
  const defaults = cloneTemplates(DEFAULT_TEMPLATES);
  saveLabelTemplates(defaults);
  return defaults;
}

/**
 * Normalizes a component record from /api/components or /api/components/:id
 * into a printable component label item.
 */
export function normalizeComponentLabel(comp) {
  if (!comp) return null;
  if (comp.uid && String(comp.uid).startsWith('comp_') && comp.component !== undefined) {
    return {
      ...comp,
      selected: comp.selected !== undefined ? Boolean(comp.selected) : true,
      copies: Math.max(1, Number(comp.copies) || 1)
    };
  }

  const rawId = comp.ID ?? comp.id;
  const smdNum = comp.isSmd !== undefined && comp.isSmd !== null ? Number(comp.isSmd) : null;
  const mountType = smdNum === 1
    ? 'SMD'
    : (smdNum === 2 ? 'MECH' : (comp.package ? 'THT' : ''));
  const pinQuantity = Number(comp.pinQuantity) || 0;
  const pkg = comp.package || '';

  return {
    uid: `comp_${rawId}`,
    id: rawId,
    component: comp.component || '',
    package: pkg,
    marking: comp.marking || '',
    shortDescription: comp.shortDescription || '',
    description: comp.description || '',
    category_id: comp.category_id ?? comp.categoryId ?? null,
    category: comp.category || '',
    vendorName: comp.vendorName || '',
    isSmd: comp.isSmd,
    mountType,
    pinQuantity,
    pins: pinQuantity ? `${pinQuantity}p` : '',
    packageAndMount: [pkg, mountType].filter(Boolean).join(' '),
    customFields: Array.isArray(comp.customFields) ? comp.customFields : [],
    qty: comp.qty ?? 0,
    copies: 1,
    selected: true
  };
}

const SI_PREFIXES = [
  { exp: -15, symbol: 'f' },
  { exp: -12, symbol: 'p' },
  { exp: -9, symbol: 'n' },
  { exp: -6, symbol: 'µ' },
  { exp: -3, symbol: 'm' },
  { exp: 0, symbol: '' },
  { exp: 3, symbol: 'k' },
  { exp: 6, symbol: 'M' },
  { exp: 9, symbol: 'G' },
  { exp: 12, symbol: 'T' }
];

const SI_PREFIX_EXP_MAP = {
  f: -15,
  p: -12,
  n: -9,
  'µ': -6,
  'μ': -6,
  u: -6,
  m: -3,
  '': 0,
  k: 3,
  K: 3,
  M: 6,
  G: 9,
  T: 12
};

const SCALABLE_BASE_UNITS = ['Ω', 'Ohm', 'F', 'H', 'V', 'A', 'W', 'Hz', 's', 'S', 'Ом', 'В', 'А', 'Вт', 'Гц'];
const NO_SPACE_BASE_UNITS = new Set(['Ω', 'Ohm', 'Ом']);

function formatDecimalNumber(num, locale = 'en') {
  const rounded = Number(num.toPrecision(6));
  const str = String(rounded);
  return locale === 'uk' ? str.replace('.', ',') : str;
}

/**
 * Formats a numeric value + unit into a compact SI-prefixed representation
 * (e.g., 6800 Ω -> 6,8 kΩ, 0.1 µF -> 100 nF).
 */
export function formatShortNumberValue(rawValue, unit = '', locale = 'en') {
  if (rawValue === undefined || rawValue === null || rawValue === '') return '';
  const trimmed = String(rawValue).trim();
  const unitStr = unit ? String(unit).trim() : '';

  // Only scale pure numeric values
  if (!/^-?\d+(?:[.,]\d+)?$/.test(trimmed)) {
    if (unitStr && trimmed.toLowerCase().endsWith(unitStr.toLowerCase())) {
      return trimmed;
    }
    return `${rawValue}${unitStr ? unitStr : ''}`;
  }

  const num = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(num)) {
    return `${rawValue}${unitStr ? unitStr : ''}`;
  }

  if (num === 0) {
    if (!unitStr) return '0';
    const noSpaceZero = [...NO_SPACE_BASE_UNITS].some(b => unitStr.endsWith(b));
    return noSpaceZero ? `0${unitStr}` : `0 ${unitStr}`;
  }

  if (!unitStr) {
    if (Math.abs(num) >= 1000) {
      const sign = num < 0 ? -1 : 1;
      const absNum = Math.abs(num);
      const target = [...SI_PREFIXES]
        .reverse()
        .find(p => p.exp >= 3 && absNum >= Math.pow(10, p.exp) * (1 - 1e-12));
      if (target) {
        const scaled = (sign * absNum) / Math.pow(10, target.exp);
        return `${formatDecimalNumber(scaled, locale)}${target.symbol}`;
      }
    }
    return formatDecimalNumber(num, locale);
  }

  // Match optional SI prefix + known scalable base unit
  let matchedPrefixExp = null;
  let matchedBaseUnit = null;
  for (const base of SCALABLE_BASE_UNITS) {
    if (unitStr === base) {
      matchedPrefixExp = 0;
      matchedBaseUnit = base;
      break;
    }
    if (unitStr.endsWith(base) && unitStr.length === base.length + 1) {
      const prefixChar = unitStr.slice(0, 1);
      if (Object.prototype.hasOwnProperty.call(SI_PREFIX_EXP_MAP, prefixChar)) {
        matchedPrefixExp = SI_PREFIX_EXP_MAP[prefixChar];
        matchedBaseUnit = base;
        break;
      }
    }
  }

  if (matchedBaseUnit === null) {
    return `${formatDecimalNumber(num, locale)}${unitStr}`;
  }

  const total = num * Math.pow(10, matchedPrefixExp);
  const absTotal = Math.abs(total);

  let target = SI_PREFIXES[0];
  for (let i = SI_PREFIXES.length - 1; i >= 0; i--) {
    if (absTotal >= Math.pow(10, SI_PREFIXES[i].exp) * (1 - 1e-12)) {
      target = SI_PREFIXES[i];
      break;
    }
  }

  const scaled = total / Math.pow(10, target.exp);
  const separator = NO_SPACE_BASE_UNITS.has(matchedBaseUnit) ? '' : ' ';
  return `${formatDecimalNumber(scaled, locale)}${separator}${target.symbol}${matchedBaseUnit}`;
}

/**
 * Formats a custom specification entry as value + optional unit.
 */
export function formatSpecValue(spec, options = {}) {
  if (!spec || spec.fieldValue === undefined || spec.fieldValue === null || spec.fieldValue === '') {
    return '';
  }
  const valStr = String(spec.fieldValue).trim();
  const unitStr = spec.unit ? String(spec.unit).trim() : '';
  if (options.shortNumber) {
    return formatShortNumberValue(valStr, unitStr, options.locale || 'en');
  }
  if (unitStr && valStr.toLowerCase().endsWith(unitStr.toLowerCase())) {
    return valStr;
  }
  return `${spec.fieldValue}${unitStr}`;
}

/**
 * Resolves the text value to render inside a template cell for a component item.
 */
export function resolveCellValue(item, cell, options = {}) {
  if (!item || !cell || !cell.field || cell.field === 'none') return '';

  const specOptions = {
    shortNumber: Boolean(cell.shortNumber),
    locale: options.locale || 'en'
  };

  if (cell.field.startsWith('cf:')) {
    const targetFieldId = Number(cell.field.slice(3));
    const found = (item.customFields || []).find(f => Number(f.fieldId ?? f.id) === targetFieldId);
    return formatSpecValue(found, specOptions);
  }

  switch (cell.field) {
    case 'component':
      return item.component || '';
    case 'package':
      return item.package || '';
    case 'marking':
      return item.marking || '';
    case 'shortDescription':
      return item.shortDescription || '';
    case 'description':
      return item.description || '';
    case 'category':
      return item.category || '';
    case 'vendorName':
      return item.vendorName || '';
    case 'mountType':
      return item.mountType || '';
    case 'pins':
      return item.pins || (item.pinQuantity ? `${item.pinQuantity}p` : '');
    case 'packageAndMount':
      return item.packageAndMount || [item.package, item.mountType].filter(Boolean).join(' ');
    case 'specs':
      return (item.customFields || []).map(cf => formatSpecValue(cf, specOptions)).filter(Boolean).join(' ');
    case 'spec_1':
      return formatSpecValue((item.customFields || [])[0], specOptions);
    case 'spec_2':
      return formatSpecValue((item.customFields || [])[1], specOptions);
    case 'qty': {
      const qtyVal = item.qty !== undefined && item.qty !== null ? item.qty : 0;
      return cell.shortNumber ? formatShortNumberValue(qtyVal, '', specOptions.locale) : String(qtyVal);
    }
    case 'id':
      return item.id !== undefined && item.id !== null ? `#${item.id}` : '';
    case 'custom':
      return cell.customText || '';
    default:
      return '';
  }
}

export function escapeHtml(str) {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Shared CSS for both the live preview and the isolated print iframe.
 */
export function getLabelStylesheet(size, forPrint = true) {
  const s = size || DEFAULT_LABEL_SIZES[0];
  const w = s.widthMm;
  const h = s.heightMm;
  const m = DEFAULT_LABEL_MARGINS_MM;

  const pageCss = forPrint ? `
    @page {
      size: ${w}mm ${h}mm;
      margin: 0mm;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: ${w}mm;
      background: #ffffff;
      color: #000000;
      font-family: 'Arial', 'Roboto', sans-serif;
    }
  ` : '';

  return `
    ${pageCss}
    .bom-label-page, .bom-label-page * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .bom-label-page {
      width: ${w}mm;
      height: ${h}mm;
      padding: ${m.top}mm ${m.right}mm ${m.bottom}mm ${m.left}mm;
      page-break-after: always;
      break-after: page;
      overflow: hidden;
      background: #ffffff;
      color: #000000;
      font-family: 'Arial', 'Roboto', sans-serif;
    }
    .bom-label-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .bom-label {
      width: 100%;
      height: 100%;
      display: grid;
      overflow: hidden;
    }
    .bom-label--border {
      border: 0.25mm solid #000000;
    }
    .bom-label-cell {
      min-width: 0;
      min-height: 0;
      overflow: hidden;
      display: flex;
      align-items: center;
      padding: 0.2mm 0.4mm;
    }
    .bom-label-cell--divider-right {
      border-right: 0.2mm solid #000000;
    }
    .bom-label-cell--divider-bottom {
      border-bottom: 0.2mm solid #000000;
    }
    .bom-label-cell__text {
      width: 100%;
      max-width: 100%;
      line-height: 1.08;
      overflow: hidden;
      word-break: break-word;
      overflow-wrap: anywhere;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      text-overflow: ellipsis;
    }
  `;
}

/**
 * Renders HTML for a single thermal component label according to the active template.
 */
export function renderSingleLabelHtml(item, template, size = DEFAULT_LABEL_SIZES[0], options = {}) {
  const layout = LABEL_LAYOUTS.find(l => l.id === template?.layoutId) || LABEL_LAYOUTS[2];
  const cells = normalizeTemplateCells(layout.id, template?.cells);
  const s = size || DEFAULT_LABEL_SIZES[0];
  const margins = DEFAULT_LABEL_MARGINS_MM;
  const printableHeightMm = Math.max(2, s.heightMm - margins.top - margins.bottom);
  const cellHeightMm = printableHeightMm / layout.rows;

  const gridStyle = `grid-template-rows: repeat(${layout.rows}, minmax(0, 1fr)); grid-template-columns: repeat(${layout.cols}, minmax(0, 1fr));`;
  const borderClass = template?.showBorder ? ' bom-label--border' : '';

  const cellsHtml = cells.map((cell, index) => {
    const isSpanTop = layout.id === '1plus2' && index === 0;
    const isSpanBottom = layout.id === '2plus1' && index === 2;
    const isSpanRow = isSpanTop || isSpanBottom;
    const rowIndex = layout.id === '1plus2'
      ? (index === 0 ? 0 : 1)
      : (layout.id === '2plus1' ? (index === 2 ? 1 : 0) : Math.floor(index / layout.cols));
    const colIndex = layout.id === '1plus2'
      ? (index === 0 ? 0 : index - 1)
      : (layout.id === '2plus1' ? (index === 2 ? 0 : index) : (index % layout.cols));
    const colSpan = isSpanRow ? 2 : 1;

    const dividerClasses = [];
    if (template?.showDividers) {
      if (colIndex + colSpan < layout.cols) dividerClasses.push('bom-label-cell--divider-right');
      if (rowIndex < layout.rows - 1) dividerClasses.push('bom-label-cell--divider-bottom');
    }

    const align = ['left', 'center', 'right'].includes(cell.align) ? cell.align : 'left';
    const justifyContent = align === 'center' ? 'center' : (align === 'right' ? 'flex-end' : 'flex-start');
    const fontSizePt = Number(cell.fontSize) || 6.5;
    const fontWeight = cell.bold ? '800' : '500';
    const fontFamily = cell.mono ? "'Courier New', monospace" : "'Arial', 'Roboto', sans-serif";
    const maxLines = Math.max(1, Math.floor(cellHeightMm / (fontSizePt * 0.3528 * 1.12)));
    const spanStyle = isSpanRow ? 'grid-column: 1 / -1; ' : '';

    const rawText = resolveCellValue(item, cell, { locale: options.locale || 'en' });
    const safeText = escapeHtml(rawText);

    return `
      <div class="bom-label-cell ${dividerClasses.join(' ')}" style="${spanStyle}justify-content: ${justifyContent};">
        <div
          class="bom-label-cell__text"
          style="font-size: ${fontSizePt}pt; font-weight: ${fontWeight}; font-family: ${fontFamily}; text-align: ${align}; -webkit-line-clamp: ${maxLines};"
        >${safeText}</div>
      </div>
    `;
  }).join('');

  return `<div class="bom-label${borderClass}" style="${gridStyle}">${cellsHtml}</div>`;
}

/**
 * Opens an isolated hidden iframe and triggers the browser print dialog.
 */
export function executeBrowserLabelPrint(labels, template, options = {}) {
  const allSizes = loadLabelSizes();
  const size = options.size || allSizes.find(s => s.id === options.sizeId) || allSizes[0] || DEFAULT_LABEL_SIZES[0];

  const pagesHtml = [];
  for (const item of labels || []) {
    if (!item || !item.selected) continue;
    const copies = Math.max(1, Number(item.copies) || 1);
    const innerHtml = renderSingleLabelHtml(item, template, size, { locale: options.locale || 'en' });
    for (let c = 0; c < copies; c++) {
      pagesHtml.push(`<div class="bom-label-page">${innerHtml}</div>`);
    }
  }

  if (pagesHtml.length === 0) return;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const cleanup = () => {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Print Component Labels</title>
        <style>${getLabelStylesheet(size, true)}</style>
      </head>
      <body>
        ${pagesHtml.join('\n')}
      </body>
    </html>
  `);
  doc.close();

  const fallbackTimer = setTimeout(cleanup, 60000);
  iframe.contentWindow.addEventListener('afterprint', () => {
    clearTimeout(fallbackTimer);
    setTimeout(cleanup, 250);
  });

  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  }, 200);
}
