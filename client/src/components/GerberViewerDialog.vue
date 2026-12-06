<template>
  <v-dialog
    v-model="isOpen"
    width="94vw"
    max-width="1500"
    transition="dialog-transition"
  >
    <v-card
      v-if="isOpen"
      class="rounded-0 border bg-white overflow-hidden d-flex flex-column"
      style="height: 90vh;"
    >
      <!-- Top Header -->
      <v-card-title class="px-5 py-3 bg-slate-50 border-b d-flex align-center justify-space-between gap-3 flex-shrink-0">
        <div class="d-flex align-center gap-2 overflow-hidden">
          <v-icon size="22" color="primary">mdi-developer-board</v-icon>
          <span class="text-subtitle-1 font-weight-bold text-slate-900 text-truncate font-mono">
            {{ file?.originalName || file?.fileName || '' }}
          </span>
          <v-chip
            v-if="gerberData?.board"
            size="x-small"
            color="primary"
            variant="tonal"
            class="font-mono font-weight-bold ms-1 flex-shrink-0"
          >
            {{ gerberData.board.widthMm }} × {{ gerberData.board.heightMm }} mm
          </v-chip>
          <v-chip
            v-if="gerberData?.layers"
            size="x-small"
            color="secondary"
            variant="tonal"
            class="font-weight-bold flex-shrink-0"
          >
            {{ gerberData.layers.length }} {{ gerberData.layers.length === 1 ? t('gerberViewer.layerCountOne') : t('gerberViewer.layerCountMany') }}
          </v-chip>
        </div>

        <div class="d-flex align-center gap-2 flex-shrink-0">
          <v-btn
            v-if="downloadUrl"
            :href="downloadUrl"
            download
            prepend-icon="mdi-download"
            size="small"
            variant="outlined"
            color="primary"
            class="font-weight-medium"
          >
            {{ t('gerberViewer.downloadZip') }}
          </v-btn>

          <v-btn
            icon="mdi-close"
            variant="text"
            color="slate-600"
            size="small"
            :title="t('common.close')"
            @click="close"
          />
        </div>
      </v-card-title>

      <!-- Interactive Toolbar -->
      <div class="px-4 py-2 bg-white border-b d-flex flex-wrap align-center justify-space-between gap-2 flex-shrink-0">
        <div class="d-flex flex-wrap align-center gap-2">
          <!-- Sidebar Toggle -->
          <v-btn
            :icon="showSidebar ? 'mdi-dock-left' : 'mdi-dock-left'"
            size="small"
            :variant="showSidebar ? 'tonal' : 'outlined'"
            :color="showSidebar ? 'primary' : 'slate-600'"
            :title="t('gerberViewer.toggleSidebar')"
            @click="showSidebar = !showSidebar"
          />

          <v-divider vertical class="mx-1" />

          <!-- View Mode Switcher -->
          <v-btn-toggle
            v-model="viewMode"
            density="compact"
            variant="outlined"
            color="primary"
            mandatory
          >
            <v-btn value="top" size="small" prepend-icon="mdi-flip-to-front" class="text-none font-weight-medium">
              {{ t('gerberViewer.viewTop') }}
            </v-btn>
            <v-btn value="bottom" size="small" prepend-icon="mdi-flip-to-back" class="text-none font-weight-medium">
              {{ t('gerberViewer.viewBottom') }}
            </v-btn>
            <v-btn value="both" size="small" prepend-icon="mdi-view-split-vertical" class="text-none font-weight-medium">
              {{ t('gerberViewer.viewBoth') }}
            </v-btn>
            <v-btn value="layers" size="small" prepend-icon="mdi-layers-outline" class="text-none font-weight-medium">
              {{ t('gerberViewer.viewLayers') }}
            </v-btn>
          </v-btn-toggle>

          <!-- PCB Soldermask Color Swatches (Stackup modes) -->
          <template v-if="viewMode !== 'layers'">
            <v-divider vertical class="mx-1" />
            <div class="d-flex align-center gap-1">
              <span class="text-caption text-slate-500 font-weight-medium me-1 d-none d-md-inline">
                {{ t('gerberViewer.pcbColor') }}:
              </span>
              <button
                v-for="preset in pcbColorPresets"
                :key="preset.key"
                type="button"
                class="color-swatch-btn"
                :class="{ 'is-active': selectedColorKey === preset.key }"
                :style="{ backgroundColor: preset.swatch }"
                :title="t(preset.labelKey)"
                @click="selectedColorKey = preset.key"
              />
            </div>
          </template>
        </div>

        <!-- Zoom & Transform Controls -->
        <div class="d-flex align-center gap-1">
          <v-btn
            v-if="viewMode === 'layers'"
            icon="mdi-flip-horizontal"
            size="small"
            :variant="flipHorizontal ? 'tonal' : 'outlined'"
            :color="flipHorizontal ? 'primary' : 'slate-600'"
            :title="t('gerberViewer.flipHorizontal')"
            @click="flipHorizontal = !flipHorizontal"
          />

          <v-btn
            icon="mdi-rotate-right"
            size="small"
            variant="outlined"
            color="slate-600"
            :title="t('gerberViewer.rotate90')"
            @click="rotateBoard"
          />

          <v-divider vertical class="mx-1" />

          <v-btn
            icon="mdi-magnify-minus-outline"
            size="small"
            variant="outlined"
            color="slate-600"
            :disabled="zoom <= 0.25"
            :title="t('gerberViewer.zoomOut')"
            @click="stepZoom(-0.25)"
          />

          <v-btn
            size="small"
            variant="text"
            color="slate-700"
            class="font-mono font-weight-bold px-2"
            style="min-width: 60px;"
            :title="t('gerberViewer.fitToView')"
            @click="resetView"
          >
            {{ Math.round(zoom * 100) }}%
          </v-btn>

          <v-btn
            icon="mdi-magnify-plus-outline"
            size="small"
            variant="outlined"
            color="slate-600"
            :disabled="zoom >= 12"
            :title="t('gerberViewer.zoomIn')"
            @click="stepZoom(0.25)"
          />

          <v-btn
            icon="mdi-fit-to-screen-outline"
            size="small"
            variant="outlined"
            color="primary"
            :title="t('gerberViewer.fitToView')"
            @click="resetView"
          />
        </div>
      </div>

      <!-- Main Workspace -->
      <div class="d-flex flex-grow-1 overflow-hidden">
        <!-- Left Sidebar -->
        <aside
          v-if="showSidebar"
          class="bg-slate-50 border-e d-flex flex-column overflow-hidden flex-shrink-0"
          style="width: 276px;"
        >
          <!-- Board Info Summary -->
          <div v-if="gerberData?.board" class="pa-3 border-b bg-white">
            <div class="text-caption font-weight-bold text-slate-700 text-uppercase mb-2 d-flex align-center">
              <v-icon size="15" color="primary" class="me-1">mdi-ruler-square</v-icon>
              {{ t('gerberViewer.boardInfo') }}
            </div>
            <div class="d-flex justify-space-between text-caption text-slate-600 mb-1">
              <span>{{ t('gerberViewer.dimensions') }}</span>
              <span class="font-mono font-weight-bold text-slate-900">
                {{ gerberData.board.widthMm }} × {{ gerberData.board.heightMm }} mm
              </span>
            </div>
            <div class="d-flex justify-space-between text-caption text-slate-500 mb-1">
              <span></span>
              <span class="font-mono">
                {{ gerberData.board.widthIn }} × {{ gerberData.board.heightIn }} in
              </span>
            </div>
            <div class="d-flex justify-space-between text-caption text-slate-600">
              <span>{{ t('gerberViewer.layersCount') }}</span>
              <span class="font-mono font-weight-bold text-slate-900">
                {{ gerberData.layers.length }}
              </span>
            </div>
          </div>

          <!-- Layers Mode Controls -->
          <div v-if="viewMode === 'layers' && gerberData?.layers?.length" class="pa-3 border-b bg-slate-50">
            <div class="d-flex flex-wrap gap-1 mb-2">
              <v-btn size="x-small" variant="outlined" color="primary" @click="selectLayersPreset('all')">
                {{ t('gerberViewer.showAll') }}
              </v-btn>
              <v-btn size="x-small" variant="outlined" color="primary" @click="selectLayersPreset('top')">
                {{ t('gerberViewer.showTop') }}
              </v-btn>
              <v-btn size="x-small" variant="outlined" color="primary" @click="selectLayersPreset('bottom')">
                {{ t('gerberViewer.showBottom') }}
              </v-btn>
              <v-btn size="x-small" variant="outlined" color="slate-600" @click="selectLayersPreset('none')">
                {{ t('gerberViewer.hideAll') }}
              </v-btn>
            </div>

            <div class="d-flex align-center justify-space-between text-caption text-slate-600">
              <span>{{ t('gerberViewer.opacity') }}</span>
              <span class="font-mono font-weight-bold">{{ Math.round(layerOpacity * 100) }}%</span>
            </div>
            <v-slider
              v-model="layerOpacity"
              min="0.2"
              max="1"
              step="0.05"
              density="compact"
              color="primary"
              hide-details
              class="mt-0"
            />
          </div>

          <!-- Detected Layers List -->
          <div class="px-3 py-2 border-b bg-slate-50 text-caption font-weight-bold text-slate-700 text-uppercase">
            {{ t('gerberViewer.detectedLayers') }}
          </div>

          <div class="flex-grow-1 overflow-y-auto pa-2">
            <div v-if="!gerberData?.layers?.length" class="pa-3 text-caption text-slate-400 text-center">
              —
            </div>

            <div
              v-for="layer in gerberData?.layers || []"
              :key="layer.id"
              class="layer-item d-flex align-center justify-space-between px-2 py-1 rounded border mb-1 bg-white"
            >
              <div class="d-flex align-center overflow-hidden flex-grow-1 gap-2">
                <v-checkbox-btn
                  v-if="viewMode === 'layers'"
                  :model-value="visibleLayerIds.includes(layer.id)"
                  density="compact"
                  color="primary"
                  hide-details
                  class="flex-shrink-0"
                  @update:model-value="toggleLayerVisibility(layer.id)"
                />
                <span
                  class="layer-dot flex-shrink-0"
                  :style="{ backgroundColor: getLayerColor(layer) }"
                />
                <div class="overflow-hidden">
                  <div class="text-caption font-weight-bold text-slate-800 text-truncate">
                    {{ formatLayerTitle(layer) }}
                  </div>
                  <div class="text-caption text-slate-500 font-mono text-truncate" style="font-size: 11px !important;">
                    {{ layer.filename }}
                  </div>
                </div>
              </div>

              <v-btn
                v-if="viewMode === 'layers'"
                icon="mdi-eye-outline"
                size="x-small"
                variant="text"
                color="slate-500"
                :title="t('gerberViewer.soloLayer')"
                @click="soloLayer(layer.id)"
              />
            </div>

            <!-- Skipped Files Notice -->
            <div
              v-if="gerberData?.skippedFiles?.length"
              class="mt-3 pa-2 border rounded bg-white text-caption text-slate-500"
            >
              <div class="font-weight-bold text-slate-700 mb-1">
                {{ t('gerberViewer.skippedFiles') }} ({{ gerberData.skippedFiles.length }})
              </div>
              <div
                v-for="sf in gerberData.skippedFiles"
                :key="sf"
                class="font-mono text-truncate"
                style="font-size: 11px;"
                :title="sf"
              >
                {{ sf }}
              </div>
            </div>
          </div>
        </aside>

        <!-- Canvas Viewport -->
        <div
          ref="viewportRef"
          class="flex-grow-1 position-relative overflow-hidden gerber-canvas d-flex align-center justify-center"
          :class="{ 'is-panning': isPanning }"
          @wheel.prevent="onWheel"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="onPointerUp"
        >
          <!-- Loading State -->
          <div v-if="loading" class="d-flex flex-column align-center justify-center pa-8 text-center bg-white border rounded pa-6 shadow-sm">
            <v-progress-circular indeterminate color="primary" size="40" class="mb-3" />
            <div class="text-body-2 font-weight-medium text-slate-700">
              {{ t('gerberViewer.loading') }}
            </div>
          </div>

          <!-- Error State -->
          <div v-else-if="errorMessage" class="pa-6" style="max-width: 480px;">
            <v-alert type="error" variant="tonal" border="start" class="bg-white">
              <div class="font-weight-bold mb-1">{{ t('gerberViewer.loadError') }}</div>
              <div class="text-caption mb-3">{{ errorMessage }}</div>
              <v-btn size="small" color="error" variant="flat" prepend-icon="mdi-refresh" @click="loadGerber">
                {{ t('gerberViewer.retry') }}
              </v-btn>
            </v-alert>
          </div>

          <!-- Rendered PCB / Layers Viewport -->
          <div
            v-else-if="gerberData"
            class="pcb-transform-stage"
            :style="stageTransformStyle"
          >
            <!-- TOP VIEW -->
            <div
              v-if="viewMode === 'top'"
              class="pcb-board-frame pcb-stackup-host"
              :style="[singleBoardFrameStyle, pcbThemeVars]"
              v-html="gerberData.top.svg"
            />

            <!-- BOTTOM VIEW -->
            <div
              v-else-if="viewMode === 'bottom'"
              class="pcb-board-frame pcb-stackup-host"
              :style="[singleBoardFrameStyle, pcbThemeVars]"
              v-html="gerberData.bottom.svg"
            />

            <!-- SIDE-BY-SIDE VIEW -->
            <div v-else-if="viewMode === 'both'" class="d-flex flex-wrap align-center justify-center gap-6">
              <div class="d-flex flex-column align-center">
                <div class="text-caption font-weight-bold text-slate-600 text-uppercase mb-2 bg-white px-3 py-1 border rounded-pill">
                  {{ t('gerberViewer.topSide') }}
                </div>
                <div
                  class="pcb-board-frame pcb-stackup-host"
                  :style="[dualBoardFrameStyle, pcbThemeVars]"
                  v-html="gerberData.top.svg"
                />
              </div>
              <div class="d-flex flex-column align-center">
                <div class="text-caption font-weight-bold text-slate-600 text-uppercase mb-2 bg-white px-3 py-1 border rounded-pill">
                  {{ t('gerberViewer.bottomSide') }}
                </div>
                <div
                  class="pcb-board-frame pcb-stackup-host"
                  :style="[dualBoardFrameStyle, pcbThemeVars]"
                  v-html="gerberData.bottom.svg"
                />
              </div>
            </div>

            <!-- INDIVIDUAL LAYERS INSPECTOR -->
            <div
              v-else-if="viewMode === 'layers'"
              class="pcb-layers-stage bg-white border"
              :style="layersStageStyle"
            >
              <div
                v-if="visibleLayers.length === 0"
                class="d-flex align-center justify-center w-100 h-100 text-caption text-slate-400"
              >
                {{ t('gerberViewer.noLayersVisible') }}
              </div>
              <div
                v-for="layer in visibleLayers"
                :key="layer.id"
                class="layer-overlay-svg"
                :style="{ color: getLayerColor(layer), opacity: layerOpacity }"
                v-html="layer.svg"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <v-card-actions class="px-5 py-2 bg-slate-50 border-t d-flex align-center justify-space-between flex-shrink-0">
        <div class="text-caption text-slate-500 d-flex align-center gap-3">
          <span>
            <v-icon size="14" class="me-1">mdi-gesture-tap-hold</v-icon>
            {{ t('gerberViewer.panZoomHint') }}
          </span>
          <span v-if="gerberData?.board" class="font-mono d-none sm:inline text-slate-600">
            {{ gerberData.board.widthMm }} × {{ gerberData.board.heightMm }} mm
            ({{ gerberData.board.widthIn }} × {{ gerberData.board.heightIn }} in)
          </span>
        </div>

        <v-btn
          variant="flat"
          color="primary"
          size="small"
          class="font-weight-bold px-4"
          prepend-icon="mdi-close"
          @click="close"
        >
          {{ t('common.close') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { api } from '../services/api';

const { t } = useI18n();

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  projectId: {
    type: [Number, String],
    required: true
  },
  file: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['update:modelValue']);

const isOpen = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
});

const downloadUrl = computed(() => {
  if (!props.projectId || !props.file?.id) return '';
  return `/api/projects/${props.projectId}/files/${props.file.id}/download`;
});

const loading = ref(false);
const errorMessage = ref('');
const gerberData = ref(null);

const showSidebar = ref(true);
const viewMode = ref('top'); // 'top' | 'bottom' | 'both' | 'layers'
const selectedColorKey = ref('green');
const visibleLayerIds = ref([]);
const layerOpacity = ref(0.85);
const flipHorizontal = ref(false);

// Pan / Zoom / Rotate state
const zoom = ref(1);
const panX = ref(0);
const panY = ref(0);
const rotation = ref(0);
const isPanning = ref(false);
const panStart = ref({ x: 0, y: 0, startPanX: 0, startPanY: 0 });
const viewportRef = ref(null);

const pcbColorPresets = [
  {
    key: 'green',
    labelKey: 'gerberViewer.colorGreen',
    swatch: '#046a38',
    vars: { sm: '#046a38', smOpacity: '0.82', fr4: '#4b5563', cu: '#94a3b8', cf: '#d4af37', ss: '#ffffff', sp: '#cbd5e1' }
  },
  {
    key: 'blue',
    labelKey: 'gerberViewer.colorBlue',
    swatch: '#1d4ed8',
    vars: { sm: '#1d4ed8', smOpacity: '0.82', fr4: '#475569', cu: '#94a3b8', cf: '#d4af37', ss: '#ffffff', sp: '#cbd5e1' }
  },
  {
    key: 'black',
    labelKey: 'gerberViewer.colorBlack',
    swatch: '#18181b',
    vars: { sm: '#18181b', smOpacity: '0.86', fr4: '#3f3f46', cu: '#a1a1aa', cf: '#d4af37', ss: '#f8fafc', sp: '#cbd5e1' }
  },
  {
    key: 'red',
    labelKey: 'gerberViewer.colorRed',
    swatch: '#b91c1c',
    vars: { sm: '#b91c1c', smOpacity: '0.82', fr4: '#4b5563', cu: '#94a3b8', cf: '#d4af37', ss: '#ffffff', sp: '#cbd5e1' }
  },
  {
    key: 'white',
    labelKey: 'gerberViewer.colorWhite',
    swatch: '#f1f5f9',
    vars: { sm: '#f1f5f9', smOpacity: '0.92', fr4: '#cbd5e1', cu: '#94a3b8', cf: '#d4af37', ss: '#1e293b', sp: '#94a3b8' }
  },
  {
    key: 'purple',
    labelKey: 'gerberViewer.colorPurple',
    swatch: '#6d28d9',
    vars: { sm: '#6d28d9', smOpacity: '0.82', fr4: '#475569', cu: '#94a3b8', cf: '#d4af37', ss: '#ffffff', sp: '#cbd5e1' }
  },
  {
    key: 'yellow',
    labelKey: 'gerberViewer.colorYellow',
    swatch: '#ca8a04',
    vars: { sm: '#ca8a04', smOpacity: '0.80', fr4: '#52525b', cu: '#a1a1aa', cf: '#eab308', ss: '#1e293b', sp: '#cbd5e1' }
  }
];

const pcbThemeVars = computed(() => {
  const preset = pcbColorPresets.find(p => p.key === selectedColorKey.value) || pcbColorPresets[0];
  return {
    '--pcb-sm': preset.vars.sm,
    '--pcb-sm-opacity': preset.vars.smOpacity,
    '--pcb-fr4': preset.vars.fr4,
    '--pcb-cu': preset.vars.cu,
    '--pcb-cf': preset.vars.cf,
    '--pcb-ss': preset.vars.ss,
    '--pcb-sp': preset.vars.sp,
    '--pcb-out': '#0f172a'
  };
});

const boardAspectRatio = computed(() => {
  const w = Number(gerberData.value?.board?.widthMm) || 100;
  const h = Number(gerberData.value?.board?.heightMm) || 60;
  return w / h;
});

function computeFrameDimensions(maxWidthPx, maxHeightPx) {
  const ratio = boardAspectRatio.value;
  let width = maxWidthPx;
  let height = width / ratio;
  if (height > maxHeightPx) {
    height = maxHeightPx;
    width = height * ratio;
  }
  return {
    width: `${Math.round(width)}px`,
    height: `${Math.round(height)}px`
  };
}

const singleBoardFrameStyle = computed(() => computeFrameDimensions(740, 480));
const dualBoardFrameStyle = computed(() => computeFrameDimensions(480, 380));

const layersStageStyle = computed(() => {
  const dims = computeFrameDimensions(740, 480);
  return {
    ...dims,
    position: 'relative',
    transform: flipHorizontal.value ? 'scaleX(-1)' : 'none'
  };
});

const stageTransformStyle = computed(() => ({
  transform: `translate(${panX.value}px, ${panY.value}px) scale(${zoom.value}) rotate(${rotation.value}deg)`,
  transformOrigin: 'center center',
  transition: isPanning.value ? 'none' : 'transform 0.12s ease-out'
}));

const visibleLayers = computed(() => {
  if (!gerberData.value?.layers) return [];
  return gerberData.value.layers.filter(l => visibleLayerIds.value.includes(l.id));
});

function getLayerColor(layer) {
  const key = `${layer.type}:${layer.side}`;
  const palette = {
    'copper:top': '#dc2626',
    'copper:bottom': '#2563eb',
    'copper:inner': '#ea580c',
    'soldermask:top': '#16a34a',
    'soldermask:bottom': '#0d9488',
    'silkscreen:top': '#d97706',
    'silkscreen:bottom': '#7c3aed',
    'solderpaste:top': '#db2777',
    'solderpaste:bottom': '#9333ea',
    'outline:all': '#0f172a',
    'drill:all': '#334155'
  };
  return palette[key] || (layer.type === 'outline' ? '#0f172a' : layer.type === 'drill' ? '#334155' : '#64748b');
}

function formatLayerTitle(layer) {
  const typeMap = {
    copper: t('gerberViewer.layerCopper'),
    soldermask: t('gerberViewer.layerSoldermask'),
    silkscreen: t('gerberViewer.layerSilkscreen'),
    solderpaste: t('gerberViewer.layerSolderpaste'),
    outline: t('gerberViewer.layerOutline'),
    drill: t('gerberViewer.layerDrill'),
    drawing: t('gerberViewer.layerDrawing')
  };
  const sideMap = {
    top: t('gerberViewer.sideTop'),
    bottom: t('gerberViewer.sideBottom'),
    inner: t('gerberViewer.sideInner'),
    all: t('gerberViewer.sideAll')
  };

  const typeLabel = typeMap[layer.type] || layer.type;
  if (layer.type === 'outline' || layer.type === 'drill') {
    return typeLabel;
  }
  const sideLabel = sideMap[layer.side];
  return sideLabel ? `${sideLabel} · ${typeLabel}` : typeLabel;
}

function toggleLayerVisibility(layerId) {
  const idx = visibleLayerIds.value.indexOf(layerId);
  if (idx >= 0) {
    visibleLayerIds.value.splice(idx, 1);
  } else {
    visibleLayerIds.value.push(layerId);
  }
}

function soloLayer(layerId) {
  visibleLayerIds.value = [layerId];
}

function selectLayersPreset(preset) {
  const all = gerberData.value?.layers || [];
  if (preset === 'all') {
    visibleLayerIds.value = all.map(l => l.id);
  } else if (preset === 'none') {
    visibleLayerIds.value = [];
  } else if (preset === 'top') {
    visibleLayerIds.value = all
      .filter(l => l.side === 'top' || l.type === 'outline' || l.type === 'drill')
      .map(l => l.id);
  } else if (preset === 'bottom') {
    visibleLayerIds.value = all
      .filter(l => l.side === 'bottom' || l.type === 'outline' || l.type === 'drill')
      .map(l => l.id);
  }
}

function resetView() {
  zoom.value = 1;
  panX.value = 0;
  panY.value = 0;
  rotation.value = 0;
}

function stepZoom(delta) {
  const next = Math.min(12, Math.max(0.25, Math.round((zoom.value + delta) * 100) / 100));
  zoom.value = next;
}

function rotateBoard() {
  rotation.value = (rotation.value + 90) % 360;
}

function onWheel(event) {
  const factor = event.deltaY < 0 ? 1.15 : 1 / 1.15;
  const next = Math.min(12, Math.max(0.25, zoom.value * factor));
  zoom.value = Math.round(next * 100) / 100;
}

function onPointerDown(event) {
  if (event.button !== 0) return;
  isPanning.value = true;
  panStart.value = {
    x: event.clientX,
    y: event.clientY,
    startPanX: panX.value,
    startPanY: panY.value
  };
  event.currentTarget.setPointerCapture?.(event.pointerId);
}

function onPointerMove(event) {
  if (!isPanning.value) return;
  panX.value = panStart.value.startPanX + (event.clientX - panStart.value.x);
  panY.value = panStart.value.startPanY + (event.clientY - panStart.value.y);
}

function onPointerUp(event) {
  if (!isPanning.value) return;
  isPanning.value = false;
  event.currentTarget.releasePointerCapture?.(event.pointerId);
}

async function loadGerber() {
  if (!props.projectId || !props.file?.id) return;
  loading.value = true;
  errorMessage.value = '';
  gerberData.value = null;

  try {
    const data = await api.getProjectFileGerber(props.projectId, props.file.id);
    gerberData.value = data;
    visibleLayerIds.value = (data.layers || []).map(l => l.id);
    resetView();
  } catch (err) {
    console.error('Failed to load Gerber preview:', err);
    errorMessage.value = err.response?.data?.error || err.message || 'Failed to render Gerber files';
  } finally {
    loading.value = false;
  }
}

function close() {
  isOpen.value = false;
}

watch(
  () => [props.modelValue, props.file?.id],
  ([open]) => {
    if (open && props.file?.id) {
      viewMode.value = 'top';
      flipHorizontal.value = false;
      loadGerber();
    }
  },
  { immediate: true }
);
</script>

<style scoped>
.gerber-canvas {
  background-color: #f8fafc;
  background-image:
    linear-gradient(to right, #e2e8f0 1px, transparent 1px),
    linear-gradient(to bottom, #e2e8f0 1px, transparent 1px);
  background-size: 24px 24px;
  cursor: grab;
  user-select: none;
  touch-action: none;
}

.gerber-canvas.is-panning {
  cursor: grabbing;
}

.pcb-board-frame :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
  filter: drop-shadow(0 8px 18px rgba(15, 23, 42, 0.14));
}

.pcb-stackup-host :deep(.pcb-viewer_fr4) {
  color: var(--pcb-fr4) !important;
}

.pcb-stackup-host :deep(.pcb-viewer_cu) {
  color: var(--pcb-cu) !important;
}

.pcb-stackup-host :deep(.pcb-viewer_cf) {
  color: var(--pcb-cf) !important;
}

.pcb-stackup-host :deep(.pcb-viewer_sm) {
  color: var(--pcb-sm) !important;
  opacity: var(--pcb-sm-opacity) !important;
}

.pcb-stackup-host :deep(.pcb-viewer_ss) {
  color: var(--pcb-ss) !important;
}

.pcb-stackup-host :deep(.pcb-viewer_sp) {
  color: var(--pcb-sp) !important;
}

.pcb-stackup-host :deep(.pcb-viewer_out) {
  color: var(--pcb-out) !important;
}

.pcb-layers-stage {
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.10);
}

.layer-overlay-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.layer-overlay-svg :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
}

.color-swatch-btn {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 2px solid #cbd5e1;
  cursor: pointer;
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.color-swatch-btn:hover {
  transform: scale(1.12);
}

.color-swatch-btn.is-active {
  border-color: #1d4ed8;
  box-shadow: 0 0 0 2px #bfdbfe;
  transform: scale(1.12);
}

.layer-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1px solid rgba(15, 23, 42, 0.18);
}

.layer-item {
  border-color: #e2e8f0 !important;
}
</style>
