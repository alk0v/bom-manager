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
          <v-icon size="22" color="primary">
            {{ isZipArchive ? 'mdi-folder-zip-outline' : 'mdi-cube-outline' }}
          </v-icon>
          <span class="text-subtitle-1 font-weight-bold text-slate-900 text-truncate font-mono">
            {{ file?.originalName || file?.fileName || '' }}
          </span>
          <v-chip
            v-if="isZipArchive && archiveEntries.length"
            size="x-small"
            color="deep-orange-darken-1"
            variant="tonal"
            class="font-weight-bold ms-1 flex-shrink-0"
          >
            {{ archiveEntries.length }}
            {{ archiveEntries.length === 1 ? t('stlViewer.modelsOne') : t('stlViewer.modelsMany') }}
          </v-chip>
          <v-chip
            v-if="modelStats"
            size="x-small"
            color="primary"
            variant="tonal"
            class="font-mono font-weight-bold flex-shrink-0"
          >
            {{ modelStats.widthMm }} × {{ modelStats.depthMm }} × {{ modelStats.heightMm }} mm
          </v-chip>
          <v-chip
            v-if="modelStats"
            size="x-small"
            color="secondary"
            variant="tonal"
            class="font-weight-bold flex-shrink-0"
          >
            {{ formatNumber(modelStats.triangles) }}
            {{ modelStats.triangles === 1 ? t('stlViewer.trianglesOne') : t('stlViewer.trianglesMany') }}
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
            {{ isZipArchive ? t('stlViewer.downloadZip') : t('stlViewer.downloadStl') }}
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
            icon="mdi-dock-left"
            size="small"
            :variant="showSidebar ? 'tonal' : 'outlined'"
            :color="showSidebar ? 'primary' : 'slate-600'"
            :title="t('stlViewer.toggleSidebar')"
            @click="showSidebar = !showSidebar"
          />

          <v-divider vertical class="mx-1" />

          <!-- Camera View Presets -->
          <v-btn-toggle
            v-model="activeViewPreset"
            density="compact"
            variant="outlined"
            color="primary"
          >
            <v-btn
              v-for="preset in viewPresets"
              :key="preset.key"
              :value="preset.key"
              size="small"
              class="text-none font-weight-medium"
              @click="setCameraPreset(preset.key)"
            >
              {{ t(preset.labelKey) }}
            </v-btn>
          </v-btn-toggle>

          <v-divider vertical class="mx-1" />

          <!-- Filament / Model Color Swatches -->
          <div class="d-flex align-center gap-1">
            <span class="text-caption text-slate-500 font-weight-medium me-1 d-none d-md-inline">
              {{ t('stlViewer.colorLabel') }}:
            </span>
            <button
              v-for="preset in colorPresets"
              :key="preset.key"
              type="button"
              class="color-swatch-btn"
              :class="{ 'is-active': (!viewAllModels || useUniformColorInAssembly) && selectedColorKey === preset.key }"
              :style="{ backgroundColor: preset.swatch }"
              :title="t(preset.labelKey)"
              @click="onSelectColorSwatch(preset.key)"
            />
          </div>
        </div>

        <!-- Render Mode & Helper Toggles -->
        <div class="d-flex flex-wrap align-center gap-1">
          <v-btn-toggle
            v-model="renderMode"
            density="compact"
            variant="outlined"
            color="primary"
            mandatory
            class="me-1"
          >
            <v-btn value="solid" size="small" prepend-icon="mdi-cube" class="text-none font-weight-medium">
              {{ t('stlViewer.modeSolid') }}
            </v-btn>
            <v-btn value="wireframe" size="small" prepend-icon="mdi-grid-large" class="text-none font-weight-medium">
              {{ t('stlViewer.modeWireframe') }}
            </v-btn>
            <v-btn value="xray" size="small" prepend-icon="mdi-cube-transparent" class="text-none font-weight-medium">
              {{ t('stlViewer.modeXray') }}
            </v-btn>
          </v-btn-toggle>

          <v-btn
            icon="mdi-grid"
            size="small"
            :variant="showGrid ? 'tonal' : 'outlined'"
            :color="showGrid ? 'primary' : 'slate-600'"
            :title="t('stlViewer.toggleGrid')"
            @click="showGrid = !showGrid"
          />

          <v-btn
            icon="mdi-cube-scan"
            size="small"
            :variant="showBoundingBox ? 'tonal' : 'outlined'"
            :color="showBoundingBox ? 'primary' : 'slate-600'"
            :title="t('stlViewer.toggleBoundingBox')"
            @click="showBoundingBox = !showBoundingBox"
          />

          <v-btn
            icon="mdi-rotate-3d-variant"
            size="small"
            :variant="autoRotate ? 'tonal' : 'outlined'"
            :color="autoRotate ? 'primary' : 'slate-600'"
            :title="t('stlViewer.toggleAutoRotate')"
            @click="autoRotate = !autoRotate"
          />

          <v-btn
            icon="mdi-fit-to-screen-outline"
            size="small"
            variant="outlined"
            color="primary"
            :title="t('stlViewer.fitToView')"
            @click="fitCameraToModel('iso')"
          />
        </div>
      </div>

      <!-- Main Workspace -->
      <div class="d-flex flex-grow-1 overflow-hidden">
        <!-- Left Sidebar -->
        <aside
          v-if="showSidebar"
          class="bg-slate-50 border-e d-flex flex-column overflow-y-auto flex-shrink-0"
          style="width: 276px;"
        >
          <!-- Models in Archive (for ZIPs containing .stl files) -->
          <div v-if="isZipArchive && archiveEntries.length > 0" class="pa-3 border-b bg-white">
            <div class="d-flex align-center justify-space-between mb-2">
              <div class="text-caption font-weight-bold text-slate-700 text-uppercase d-flex align-center">
                <v-icon size="15" color="primary" class="me-1">mdi-folder-zip-outline</v-icon>
                {{ t('stlViewer.archiveModels') }} ({{ archiveEntries.length }})
              </div>

              <v-btn
                v-if="archiveEntries.length > 1"
                size="x-small"
                :variant="viewAllModels ? 'flat' : 'outlined'"
                color="primary"
                class="font-weight-bold text-none"
                @click="showAllArchiveModels"
              >
                {{ t('stlViewer.viewAllModels') }}
              </v-btn>
            </div>

            <div class="overflow-y-auto" style="max-height: 220px;">
              <div
                v-for="(entry, idx) in archiveEntries"
                :key="entry.entryName"
                class="archive-item d-flex align-center justify-space-between px-2 py-1 rounded border mb-1 cursor-pointer"
                :class="{ 'is-active': !viewAllModels && activeEntryName === entry.entryName }"
                @click="selectArchiveEntry(entry.entryName)"
              >
                <div class="d-flex align-center overflow-hidden flex-grow-1 gap-2">
                  <span
                    v-if="viewAllModels"
                    class="part-color-dot flex-shrink-0"
                    :style="{ backgroundColor: getAssemblyPartColor(idx) }"
                  />
                  <v-icon
                    v-else
                    size="16"
                    :color="activeEntryName === entry.entryName ? 'primary' : 'slate-500'"
                    class="flex-shrink-0"
                  >
                    mdi-cube-outline
                  </v-icon>
                  <div class="overflow-hidden">
                    <div
                      class="text-caption font-weight-bold text-truncate font-mono"
                      :class="!viewAllModels && activeEntryName === entry.entryName ? 'text-primary' : 'text-slate-800'"
                      :title="entry.entryName"
                    >
                      {{ entry.fileName }}
                    </div>
                    <div class="text-caption text-slate-500 font-mono text-truncate" style="font-size: 11px !important;">
                      <span v-if="entry.folder">{{ entry.folder }} · </span>{{ formatFileSize(entry.size) }}
                    </div>
                  </div>
                </div>

                <v-btn
                  :href="entry.downloadUrl"
                  download
                  icon="mdi-download"
                  size="x-small"
                  variant="text"
                  color="slate-500"
                  class="flex-shrink-0"
                  :title="t('stlViewer.downloadPart')"
                  @click.stop
                />
              </div>
            </div>
          </div>

          <!-- Model Specifications -->
          <div v-if="modelStats" class="pa-3 border-b bg-white">
            <div class="text-caption font-weight-bold text-slate-700 text-uppercase mb-2 d-flex align-center">
              <v-icon size="15" color="primary" class="me-1">mdi-ruler-square</v-icon>
              {{ t('stlViewer.modelInfo') }}
            </div>

            <div class="d-flex justify-space-between text-caption text-slate-600 mb-1">
              <span>{{ t('stlViewer.widthX') }}</span>
              <span class="font-mono font-weight-bold text-slate-900">
                {{ modelStats.widthMm }} mm
                <span class="text-slate-400 font-weight-regular">({{ modelStats.widthIn }} in)</span>
              </span>
            </div>
            <div class="d-flex justify-space-between text-caption text-slate-600 mb-1">
              <span>{{ t('stlViewer.depthY') }}</span>
              <span class="font-mono font-weight-bold text-slate-900">
                {{ modelStats.depthMm }} mm
                <span class="text-slate-400 font-weight-regular">({{ modelStats.depthIn }} in)</span>
              </span>
            </div>
            <div class="d-flex justify-space-between text-caption text-slate-600 mb-1">
              <span>{{ t('stlViewer.heightZ') }}</span>
              <span class="font-mono font-weight-bold text-slate-900">
                {{ modelStats.heightMm }} mm
                <span class="text-slate-400 font-weight-regular">({{ modelStats.heightIn }} in)</span>
              </span>
            </div>

            <v-divider class="my-2" />

            <div class="d-flex justify-space-between text-caption text-slate-600 mb-1">
              <span>{{ t('stlViewer.volume') }}</span>
              <span class="font-mono font-weight-bold text-slate-900">
                {{ modelStats.volumeCm3 }} cm³
              </span>
            </div>
            <div class="d-flex justify-space-between text-caption text-slate-600 mb-1">
              <span>{{ t('stlViewer.triangles') }}</span>
              <span class="font-mono font-weight-bold text-slate-900">
                {{ formatNumber(modelStats.triangles) }}
              </span>
            </div>
            <div class="d-flex justify-space-between text-caption text-slate-600 mb-1">
              <span>{{ t('stlViewer.vertices') }}</span>
              <span class="font-mono font-weight-bold text-slate-900">
                {{ formatNumber(modelStats.vertices) }}
              </span>
            </div>
            <div v-if="activePartSize" class="d-flex justify-space-between text-caption text-slate-600 mb-1">
              <span>{{ t('stlViewer.fileSize') }}</span>
              <span class="font-mono font-weight-bold text-slate-900">
                {{ formatFileSize(activePartSize) }}
              </span>
            </div>
            <div v-if="modelStats.format" class="d-flex justify-space-between text-caption text-slate-600">
              <span>{{ t('stlViewer.stlFormat') }}</span>
              <span class="font-mono font-weight-bold text-slate-900">
                {{ modelStats.format === 'binary' ? t('stlViewer.formatBinary') : t('stlViewer.formatAscii') }}
              </span>
            </div>
          </div>

          <!-- Orientation Controls -->
          <div v-if="modelStats" class="pa-3 border-b bg-white">
            <div class="text-caption font-weight-bold text-slate-700 text-uppercase mb-2 d-flex align-center">
              <v-icon size="15" color="primary" class="me-1">mdi-axis-arrow</v-icon>
              {{ t('stlViewer.orientationTitle') }}
            </div>

            <div class="d-flex flex-wrap gap-1">
              <v-btn
                size="x-small"
                variant="outlined"
                color="primary"
                class="font-mono font-weight-bold"
                @click="rotateModelAxis('x')"
              >
                {{ t('stlViewer.rotateX90') }}
              </v-btn>
              <v-btn
                size="x-small"
                variant="outlined"
                color="primary"
                class="font-mono font-weight-bold"
                @click="rotateModelAxis('y')"
              >
                {{ t('stlViewer.rotateY90') }}
              </v-btn>
              <v-btn
                size="x-small"
                variant="outlined"
                color="primary"
                class="font-mono font-weight-bold"
                @click="rotateModelAxis('z')"
              >
                {{ t('stlViewer.rotateZ90') }}
              </v-btn>
              <v-btn
                size="x-small"
                variant="tonal"
                color="slate-700"
                class="font-weight-medium"
                @click="resetOrientation"
              >
                {{ t('stlViewer.resetOrientation') }}
              </v-btn>
            </div>
          </div>

          <!-- Display Options -->
          <div class="pa-3 border-b bg-white">
            <div class="text-caption font-weight-bold text-slate-700 text-uppercase mb-2 d-flex align-center">
              <v-icon size="15" color="primary" class="me-1">mdi-tune-variant</v-icon>
              {{ t('stlViewer.displayOptions') }}
            </div>

            <v-checkbox
              v-model="showGrid"
              :label="t('stlViewer.showGrid')"
              density="compact"
              color="primary"
              hide-details
              class="mb-1"
            />
            <v-checkbox
              v-model="showAxes"
              :label="t('stlViewer.showAxes')"
              density="compact"
              color="primary"
              hide-details
              class="mb-1"
            />
            <v-checkbox
              v-model="showBoundingBox"
              :label="t('stlViewer.showBoundingBox')"
              density="compact"
              color="primary"
              hide-details
              class="mb-1"
            />
            <v-checkbox
              v-model="flatShading"
              :label="t('stlViewer.flatShading')"
              density="compact"
              color="primary"
              hide-details
            />
          </div>

          <!-- Controls Guide -->
          <div class="pa-3 text-caption text-slate-500">
            <div class="font-weight-bold text-slate-700 text-uppercase mb-1 d-flex align-center">
              <v-icon size="15" color="primary" class="me-1">mdi-mouse-outline</v-icon>
              {{ t('stlViewer.controlsTitle') }}
            </div>
            <div>{{ t('stlViewer.controlsHint') }}</div>
          </div>
        </aside>

        <!-- 3D WebGL Viewport -->
        <div
          ref="viewportRef"
          class="flex-grow-1 position-relative overflow-hidden stl-canvas d-flex align-center justify-center"
        >
          <!-- Loading Overlay -->
          <div
            v-if="loading"
            class="position-absolute d-flex flex-column align-center justify-center pa-6 text-center bg-white border rounded shadow-sm"
            style="z-index: 2;"
          >
            <v-progress-circular indeterminate color="primary" size="40" class="mb-3" />
            <div class="text-body-2 font-weight-medium text-slate-700">
              {{ loadingMessage }}
            </div>
          </div>

          <!-- Error Overlay -->
          <div
            v-else-if="errorMessage"
            class="position-absolute pa-6"
            style="max-width: 480px; z-index: 2;"
          >
            <v-alert type="error" variant="tonal" border="start" class="bg-white">
              <div class="font-weight-bold mb-1">{{ t('stlViewer.loadError') }}</div>
              <div class="text-caption mb-3">{{ errorMessage }}</div>
              <v-btn size="small" color="error" variant="flat" prepend-icon="mdi-refresh" @click="loadStl">
                {{ t('stlViewer.retry') }}
              </v-btn>
            </v-alert>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <v-card-actions class="px-5 py-2 bg-slate-50 border-t d-flex align-center justify-space-between flex-shrink-0">
        <div class="text-caption text-slate-500 d-flex align-center gap-3">
          <span>
            <v-icon size="14" class="me-1">mdi-rotate-orbit</v-icon>
            {{ t('stlViewer.panZoomHint') }}
          </span>
          <span v-if="modelStats" class="font-mono d-none sm:inline text-slate-600">
            {{ modelStats.widthMm }} × {{ modelStats.depthMm }} × {{ modelStats.heightMm }} mm
            ({{ modelStats.volumeCm3 }} cm³)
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
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue';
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
    default: null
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

const isZipArchive = computed(() => {
  if (!props.file) return false;
  if (props.file.isStlZip) return true;
  const name = (props.file.originalName || props.file.fileName || '').toLowerCase();
  return name.endsWith('.zip');
});

const downloadUrl = computed(() => {
  if (!props.projectId || !props.file?.id) return '';
  return `/api/projects/${props.projectId}/files/${props.file.id}/download`;
});

const viewportRef = ref(null);
const loading = ref(false);
const loadingArchive = ref(false);
const errorMessage = ref('');
const modelStats = ref(null);

const archiveEntries = ref([]);
const activeEntryName = ref('');
const viewAllModels = ref(false);
const useUniformColorInAssembly = ref(false);

const showSidebar = ref(true);
const activeViewPreset = ref('iso');
const selectedColorKey = ref('blue');
const renderMode = ref('solid'); // 'solid' | 'wireframe' | 'xray'
const showGrid = ref(true);
const showAxes = ref(true);
const showBoundingBox = ref(false);
const flatShading = ref(false);
const autoRotate = ref(false);

const viewPresets = [
  { key: 'iso', labelKey: 'stlViewer.viewIso' },
  { key: 'front', labelKey: 'stlViewer.viewFront' },
  { key: 'back', labelKey: 'stlViewer.viewBack' },
  { key: 'top', labelKey: 'stlViewer.viewTop' },
  { key: 'bottom', labelKey: 'stlViewer.viewBottom' },
  { key: 'left', labelKey: 'stlViewer.viewLeft' },
  { key: 'right', labelKey: 'stlViewer.viewRight' }
];

const colorPresets = [
  { key: 'blue', labelKey: 'stlViewer.colorBlue', swatch: '#2563eb' },
  { key: 'slate', labelKey: 'stlViewer.colorSlate', swatch: '#64748b' },
  { key: 'orange', labelKey: 'stlViewer.colorOrange', swatch: '#ea580c' },
  { key: 'emerald', labelKey: 'stlViewer.colorEmerald', swatch: '#059669' },
  { key: 'red', labelKey: 'stlViewer.colorRed', swatch: '#dc2626' },
  { key: 'white', labelKey: 'stlViewer.colorWhite', swatch: '#e2e8f0' },
  { key: 'charcoal', labelKey: 'stlViewer.colorCharcoal', swatch: '#334155' }
];

const loadingMessage = computed(() => {
  return loadingArchive.value ? t('stlViewer.loadingArchive') : t('stlViewer.loading');
});

const activePartSize = computed(() => {
  if (isZipArchive.value) {
    if (viewAllModels.value) {
      return archiveEntries.value.reduce((sum, e) => sum + (Number(e.size) || 0), 0);
    }
    const found = archiveEntries.value.find(e => e.entryName === activeEntryName.value);
    return found?.size || props.file?.fileSize || 0;
  }
  return props.file?.fileSize || 0;
});

// Non-reactive Three.js engine references
let THREE = null;
let STLLoaderClass = null;
let OrbitControlsClass = null;
let scene = null;
let camera = null;
let renderer = null;
let controls = null;
let modelPivot = null;
let modelMeshes = []; // Array<{ mesh, material, geometry, assemblyColorHex }>
let gridHelper = null;
let axesHelper = null;
let boxHelper = null;
let resizeObserver = null;
let animationFrameId = null;
let activeAbortController = null;
let currentLoadToken = 0;
const entryBufferCache = new Map();

let parsedFormat = 'binary';
let parsedVolumeCm3 = '0.00';
let parsedTriangles = 0;
let parsedVertices = 0;

function formatNumber(val) {
  if (val == null) return '0';
  return Number(val).toLocaleString();
}

function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function getAssemblyPartColor(index) {
  const preset = colorPresets[index % colorPresets.length];
  return preset.swatch;
}

function detectStlFormat(buffer) {
  if (!buffer || buffer.byteLength < 84) return 'ascii';
  const view = new DataView(buffer);
  const triCount = view.getUint32(80, true);
  if (triCount > 0 && 84 + triCount * 50 === buffer.byteLength) {
    return 'binary';
  }
  return 'ascii';
}

function computeSignedVolumeMm3(geometry) {
  const pos = geometry.getAttribute('position');
  if (!pos) return 0;

  const index = geometry.getIndex();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const cb = new THREE.Vector3();
  let signedVolume = 0;

  if (index) {
    const arr = index.array;
    for (let i = 0; i < arr.length; i += 3) {
      a.fromBufferAttribute(pos, arr[i]);
      b.fromBufferAttribute(pos, arr[i + 1]);
      c.fromBufferAttribute(pos, arr[i + 2]);
      cb.crossVectors(b, c);
      signedVolume += a.dot(cb) / 6.0;
    }
  } else {
    for (let i = 0; i < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i);
      b.fromBufferAttribute(pos, i + 1);
      c.fromBufferAttribute(pos, i + 2);
      cb.crossVectors(b, c);
      signedVolume += a.dot(cb) / 6.0;
    }
  }

  return Math.abs(signedVolume);
}

function getSelectedSwatchHex() {
  const preset = colorPresets.find(p => p.key === selectedColorKey.value) || colorPresets[0];
  return preset.swatch;
}

function onSelectColorSwatch(key) {
  selectedColorKey.value = key;
  if (viewAllModels.value) {
    useUniformColorInAssembly.value = true;
  }
  applyMaterialSettings();
}

function applyMaterialSettings() {
  if (!modelMeshes.length) return;
  const uniformHex = getSelectedSwatchHex();

  for (const item of modelMeshes) {
    const mat = item.material;
    if (!mat) continue;

    const targetHex = viewAllModels.value && !useUniformColorInAssembly.value
      ? item.assemblyColorHex
      : uniformHex;

    mat.color.set(targetHex);
    mat.flatShading = flatShading.value;

    if (renderMode.value === 'wireframe') {
      mat.wireframe = true;
      mat.transparent = false;
      mat.opacity = 1;
      mat.depthWrite = true;
    } else if (renderMode.value === 'xray') {
      mat.wireframe = false;
      mat.transparent = true;
      mat.opacity = 0.42;
      mat.depthWrite = false;
    } else {
      mat.wireframe = false;
      mat.transparent = false;
      mat.opacity = 1;
      mat.depthWrite = true;
    }

    mat.needsUpdate = true;
  }
}

function updateHelpersVisibility() {
  if (gridHelper) gridHelper.visible = showGrid.value;
  if (axesHelper) axesHelper.visible = showAxes.value;
  if (boxHelper) boxHelper.visible = showBoundingBox.value;
  if (controls) controls.autoRotate = autoRotate.value;
}

function alignModelToBuildPlate() {
  if (!THREE || !scene || !modelPivot || modelMeshes.length === 0) return;

  modelPivot.position.set(0, 0, 0);
  modelPivot.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(modelPivot);
  if (box.isEmpty()) return;

  const center = new THREE.Vector3();
  box.getCenter(center);

  modelPivot.position.set(-center.x, -box.min.y, -center.z);
  modelPivot.updateMatrixWorld(true);

  const alignedBox = new THREE.Box3().setFromObject(modelPivot);
  const size = new THREE.Vector3();
  alignedBox.getSize(size);

  const widthMm = Math.max(size.x, 0);
  const depthMm = Math.max(size.z, 0);
  const heightMm = Math.max(size.y, 0);
  const maxDim = Math.max(widthMm, depthMm, heightMm, 1);

  modelStats.value = {
    widthMm: widthMm.toFixed(1),
    depthMm: depthMm.toFixed(1),
    heightMm: heightMm.toFixed(1),
    widthIn: (widthMm / 25.4).toFixed(2),
    depthIn: (depthMm / 25.4).toFixed(2),
    heightIn: (heightMm / 25.4).toFixed(2),
    volumeCm3: parsedVolumeCm3,
    triangles: parsedTriangles,
    vertices: parsedVertices,
    format: parsedFormat
  };

  if (gridHelper) {
    scene.remove(gridHelper);
    gridHelper.geometry?.dispose();
    if (Array.isArray(gridHelper.material)) {
      gridHelper.material.forEach(m => m.dispose());
    } else {
      gridHelper.material?.dispose();
    }
  }
  const footprint = Math.max(widthMm, depthMm, 10);
  const gridSize = Math.max(20, Math.ceil((footprint * 1.8) / 10) * 10);
  const divisions = Math.min(40, Math.max(10, Math.round(gridSize / 10) * 2));
  gridHelper = new THREE.GridHelper(gridSize, divisions, 0x94a3b8, 0xe2e8f0);
  gridHelper.position.y = 0;
  gridHelper.visible = showGrid.value;
  scene.add(gridHelper);

  if (axesHelper) {
    scene.remove(axesHelper);
    axesHelper.geometry?.dispose();
    axesHelper.material?.dispose();
  }
  axesHelper = new THREE.AxesHelper(maxDim * 0.45);
  axesHelper.visible = showAxes.value;
  scene.add(axesHelper);

  if (boxHelper) {
    scene.remove(boxHelper);
    boxHelper.dispose?.();
  }
  boxHelper = new THREE.Box3Helper(alignedBox, 0x2563eb);
  boxHelper.visible = showBoundingBox.value;
  scene.add(boxHelper);

  if (camera && controls) {
    camera.near = Math.max(maxDim / 1000, 0.001);
    camera.far = Math.max(maxDim * 100, 1000);
    camera.updateProjectionMatrix();
    controls.minDistance = maxDim * 0.1;
    controls.maxDistance = maxDim * 20;
  }
}

function fitCameraToModel(preset = 'iso') {
  if (!THREE || !camera || !controls || !modelPivot || modelMeshes.length === 0) return;

  activeViewPreset.value = preset;

  const box = new THREE.Box3().setFromObject(modelPivot);
  if (box.isEmpty()) return;

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const maxDim = Math.max(size.x, size.y, size.z, 1);
  const fovRad = (camera.fov * Math.PI) / 180;
  const dist = (maxDim / (2 * Math.tan(fovRad / 2))) * 1.55;

  const directionMap = {
    iso: new THREE.Vector3(1, 0.85, 1),
    front: new THREE.Vector3(0, 0, 1),
    back: new THREE.Vector3(0, 0, -1),
    top: new THREE.Vector3(0, 1, 0.001),
    bottom: new THREE.Vector3(0, -1, 0.001),
    left: new THREE.Vector3(-1, 0, 0),
    right: new THREE.Vector3(1, 0, 0)
  };

  const dir = (directionMap[preset] || directionMap.iso).clone().normalize();
  camera.position.copy(center).addScaledVector(dir, dist);
  controls.target.copy(center);
  controls.update();
}

function setCameraPreset(preset) {
  fitCameraToModel(preset);
}

function rotateModelAxis(axis) {
  if (!THREE || !modelPivot) return;
  const axisVec = axis === 'x'
    ? new THREE.Vector3(1, 0, 0)
    : axis === 'y'
      ? new THREE.Vector3(0, 1, 0)
      : new THREE.Vector3(0, 0, 1);

  modelPivot.rotateOnWorldAxis(axisVec, Math.PI / 2);
  alignModelToBuildPlate();
  fitCameraToModel(activeViewPreset.value || 'iso');
}

function resetOrientation() {
  if (!modelPivot) return;
  modelPivot.rotation.set(-Math.PI / 2, 0, 0);
  alignModelToBuildPlate();
  fitCameraToModel('iso');
}

function resizeRenderer() {
  if (!viewportRef.value || !renderer || !camera) return;
  const width = viewportRef.value.clientWidth;
  const height = viewportRef.value.clientHeight;
  if (width <= 0 || height <= 0) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

function clearModelMeshes() {
  for (const item of modelMeshes) {
    if (modelPivot && item.mesh) {
      modelPivot.remove(item.mesh);
    }
    item.geometry?.dispose();
    item.material?.dispose();
  }
  modelMeshes = [];
}

function cleanupScene() {
  currentLoadToken += 1;

  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }

  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }

  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }

  if (controls) {
    controls.dispose();
    controls = null;
  }

  clearModelMeshes();
  entryBufferCache.clear();

  if (gridHelper) {
    gridHelper.geometry?.dispose();
    if (Array.isArray(gridHelper.material)) {
      gridHelper.material.forEach(m => m.dispose());
    } else {
      gridHelper.material?.dispose();
    }
    gridHelper = null;
  }

  if (axesHelper) {
    axesHelper.geometry?.dispose();
    axesHelper.material?.dispose();
    axesHelper = null;
  }

  if (boxHelper) {
    boxHelper.dispose?.();
    boxHelper = null;
  }

  if (renderer) {
    renderer.dispose();
    if (renderer.domElement && renderer.domElement.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
    renderer = null;
  }

  scene = null;
  camera = null;
  modelPivot = null;
}

async function ensureThreeInitialized() {
  if (!viewportRef.value || !isOpen.value) return false;
  if (renderer && scene && camera && modelPivot && THREE && STLLoaderClass) {
    return true;
  }

  const [threeMod, stlLoaderMod, orbitControlsMod] = await Promise.all([
    import('three'),
    import('three/examples/jsm/loaders/STLLoader.js'),
    import('three/examples/jsm/controls/OrbitControls.js')
  ]);

  if (!isOpen.value || !viewportRef.value) return false;

  THREE = threeMod;
  STLLoaderClass = stlLoaderMod.STLLoader;
  OrbitControlsClass = orbitControlsMod.OrbitControls;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf8fafc);

  const width = Math.max(viewportRef.value.clientWidth, 300);
  const height = Math.max(viewportRef.value.clientHeight, 300);

  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 10000);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  viewportRef.value.appendChild(renderer.domElement);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 0.95);
  keyLight.position.set(1.5, 2.2, 1.8);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.55);
  fillLight.position.set(-1.8, 0.9, -1.4);
  scene.add(fillLight);

  const bottomRimLight = new THREE.DirectionalLight(0xffffff, 0.35);
  bottomRimLight.position.set(0, -1.5, 0.5);
  scene.add(bottomRimLight);

  controls = new OrbitControlsClass(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.autoRotate = autoRotate.value;
  controls.autoRotateSpeed = 1.6;

  modelPivot = new THREE.Group();
  modelPivot.rotation.set(-Math.PI / 2, 0, 0);
  scene.add(modelPivot);

  resizeObserver = new ResizeObserver(() => {
    resizeRenderer();
  });
  resizeObserver.observe(viewportRef.value);

  const animate = () => {
    if (!renderer || !scene || !camera) return;
    animationFrameId = requestAnimationFrame(animate);
    controls?.update();
    renderer.render(scene, camera);
  };
  animate();

  return true;
}

async function fetchArrayBuffer(url, cacheKey = null, signal = null) {
  if (cacheKey && entryBufferCache.has(cacheKey)) {
    return entryBufferCache.get(cacheKey);
  }
  const response = await fetch(url, signal ? { signal } : undefined);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`);
  }
  const buffer = await response.arrayBuffer();
  if (cacheKey) {
    entryBufferCache.set(cacheKey, buffer);
  }
  return buffer;
}

function renderSingleBuffer(arrayBuffer) {
  const loader = new STLLoaderClass();
  const geometry = loader.parse(arrayBuffer);

  const posAttr = geometry.getAttribute('position');
  if (!posAttr || posAttr.count < 3) {
    geometry.dispose();
    throw new Error(t('stlViewer.invalidStlError'));
  }

  geometry.computeVertexNormals();
  geometry.center();

  const indexAttr = geometry.getIndex();
  parsedFormat = detectStlFormat(arrayBuffer);
  parsedVertices = posAttr.count;
  parsedTriangles = indexAttr ? Math.floor(indexAttr.count / 3) : Math.floor(posAttr.count / 3);
  parsedVolumeCm3 = (computeSignedVolumeMm3(geometry) / 1000).toFixed(2);

  clearModelMeshes();

  const material = new THREE.MeshStandardMaterial({
    color: getSelectedSwatchHex(),
    roughness: 0.45,
    metalness: 0.1,
    flatShading: flatShading.value,
    side: THREE.DoubleSide
  });

  const mesh = new THREE.Mesh(geometry, material);
  modelMeshes.push({ mesh, material, geometry, assemblyColorHex: getSelectedSwatchHex() });
  modelPivot.add(mesh);

  modelPivot.rotation.set(-Math.PI / 2, 0, 0);
  applyMaterialSettings();
  alignModelToBuildPlate();
  fitCameraToModel('iso');
}

function renderAssemblyBuffers(buffersWithColors) {
  const loader = new STLLoaderClass();
  const createdItems = [];
  let totalVerts = 0;
  let totalTris = 0;
  let totalVolMm3 = 0;
  const formats = new Set();

  for (let i = 0; i < buffersWithColors.length; i += 1) {
    const { buffer, colorHex } = buffersWithColors[i];
    const geometry = loader.parse(buffer);
    const posAttr = geometry.getAttribute('position');

    if (!posAttr || posAttr.count < 3) {
      geometry.dispose();
      continue;
    }

    geometry.computeVertexNormals();

    const indexAttr = geometry.getIndex();
    formats.add(detectStlFormat(buffer));
    totalVerts += posAttr.count;
    totalTris += indexAttr ? Math.floor(indexAttr.count / 3) : Math.floor(posAttr.count / 3);
    totalVolMm3 += computeSignedVolumeMm3(geometry);

    const material = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.45,
      metalness: 0.1,
      flatShading: flatShading.value,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geometry, material);
    createdItems.push({ mesh, material, geometry, assemblyColorHex: colorHex });
  }

  if (createdItems.length === 0) {
    throw new Error(t('stlViewer.invalidStlError'));
  }

  clearModelMeshes();
  for (const item of createdItems) {
    modelMeshes.push(item);
    modelPivot.add(item.mesh);
  }

  parsedFormat = formats.size === 1 ? [...formats][0] : '';
  parsedVertices = totalVerts;
  parsedTriangles = totalTris;
  parsedVolumeCm3 = (totalVolMm3 / 1000).toFixed(2);

  modelPivot.rotation.set(-Math.PI / 2, 0, 0);
  applyMaterialSettings();
  alignModelToBuildPlate();
  fitCameraToModel('iso');
}

async function selectArchiveEntry(entryName) {
  const entry = archiveEntries.value.find(e => e.entryName === entryName);
  if (!entry) return;

  viewAllModels.value = false;
  activeEntryName.value = entryName;
  errorMessage.value = '';
  loadingArchive.value = false;
  loading.value = true;

  const token = ++currentLoadToken;
  if (activeAbortController) {
    activeAbortController.abort();
  }
  const abortController = new AbortController();
  activeAbortController = abortController;

  try {
    const ready = await ensureThreeInitialized();
    if (!ready || token !== currentLoadToken || abortController.signal.aborted) return;

    const buffer = await fetchArrayBuffer(entry.url, entry.entryName, abortController.signal);
    if (token !== currentLoadToken || abortController.signal.aborted || !isOpen.value) return;

    renderSingleBuffer(buffer);
  } catch (err) {
    if (err?.name === 'AbortError' || token !== currentLoadToken) return;
    console.error('Failed to load STL entry:', err);
    errorMessage.value = err?.message || t('stlViewer.loadError');
  } finally {
    if (activeAbortController === abortController) {
      activeAbortController = null;
    }
    if (token === currentLoadToken) {
      loading.value = false;
    }
  }
}

async function showAllArchiveModels() {
  if (!archiveEntries.value.length) return;

  viewAllModels.value = true;
  useUniformColorInAssembly.value = false;
  activeEntryName.value = '';
  errorMessage.value = '';
  loadingArchive.value = true;
  loading.value = true;

  const token = ++currentLoadToken;
  if (activeAbortController) {
    activeAbortController.abort();
  }
  const abortController = new AbortController();
  activeAbortController = abortController;

  try {
    const ready = await ensureThreeInitialized();
    if (!ready || token !== currentLoadToken || abortController.signal.aborted) return;

    const buffersWithColors = await Promise.all(
      archiveEntries.value.map(async (entry, idx) => {
        const buffer = await fetchArrayBuffer(entry.url, entry.entryName, abortController.signal);
        return {
          buffer,
          colorHex: getAssemblyPartColor(idx)
        };
      })
    );

    if (token !== currentLoadToken || abortController.signal.aborted || !isOpen.value) return;

    renderAssemblyBuffers(buffersWithColors);
  } catch (err) {
    if (err?.name === 'AbortError' || token !== currentLoadToken) return;
    console.error('Failed to load STL archive assembly:', err);
    errorMessage.value = err?.message || t('stlViewer.loadError');
  } finally {
    if (activeAbortController === abortController) {
      activeAbortController = null;
    }
    if (token === currentLoadToken) {
      loadingArchive.value = false;
      loading.value = false;
    }
  }
}

async function loadStl() {
  const sourceUrl = props.file?.url || downloadUrl.value;
  if (!sourceUrl) {
    errorMessage.value = t('stlViewer.loadError');
    return;
  }

  cleanupScene();
  loading.value = true;
  loadingArchive.value = isZipArchive.value;
  errorMessage.value = '';
  modelStats.value = null;
  archiveEntries.value = [];
  activeEntryName.value = '';
  viewAllModels.value = false;
  useUniformColorInAssembly.value = false;

  await nextTick();
  if (!viewportRef.value || !isOpen.value) {
    loading.value = false;
    loadingArchive.value = false;
    return;
  }

  const token = ++currentLoadToken;
  const abortController = new AbortController();
  activeAbortController = abortController;

  try {
    if (isZipArchive.value) {
      if (!props.projectId || !props.file?.id) {
        throw new Error(t('stlViewer.noStlInZip'));
      }
      const data = await api.getProjectFileStlEntries(props.projectId, props.file.id);
      if (token !== currentLoadToken || abortController.signal.aborted || !isOpen.value) return;

      const entries = data?.entries || [];
      if (entries.length === 0) {
        throw new Error(t('stlViewer.noStlInZip'));
      }

      archiveEntries.value = entries;
      activeEntryName.value = entries[0].entryName;
      loadingArchive.value = false;

      const ready = await ensureThreeInitialized();
      if (!ready || token !== currentLoadToken || abortController.signal.aborted) return;

      const buffer = await fetchArrayBuffer(entries[0].url, entries[0].entryName, abortController.signal);
      if (token !== currentLoadToken || abortController.signal.aborted || !isOpen.value) return;

      renderSingleBuffer(buffer);
    } else {
      const ready = await ensureThreeInitialized();
      if (!ready || token !== currentLoadToken || abortController.signal.aborted) return;

      const buffer = await fetchArrayBuffer(sourceUrl, null, abortController.signal);
      if (token !== currentLoadToken || abortController.signal.aborted || !isOpen.value) return;

      renderSingleBuffer(buffer);
    }
  } catch (err) {
    if (err?.name === 'AbortError' || token !== currentLoadToken) return;
    console.error('Failed to load STL preview:', err);
    errorMessage.value = err?.response?.data?.error || err?.message || t('stlViewer.loadError');
    cleanupScene();
  } finally {
    if (activeAbortController === abortController) {
      activeAbortController = null;
    }
    if (token === currentLoadToken) {
      loadingArchive.value = false;
      loading.value = false;
    }
  }
}

function close() {
  isOpen.value = false;
}

watch(
  [selectedColorKey, renderMode, flatShading],
  () => {
    applyMaterialSettings();
  }
);

watch(
  [showGrid, showAxes, showBoundingBox, autoRotate],
  () => {
    updateHelpersVisibility();
  }
);

watch(
  () => [props.modelValue, props.file?.id, props.file?.url],
  ([open]) => {
    if (open && (props.file?.url || downloadUrl.value)) {
      activeViewPreset.value = 'iso';
      loadStl();
    } else if (!open) {
      cleanupScene();
      archiveEntries.value = [];
      activeEntryName.value = '';
      viewAllModels.value = false;
      useUniformColorInAssembly.value = false;
      modelStats.value = null;
      errorMessage.value = '';
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  cleanupScene();
});
</script>

<style scoped>
.stl-canvas {
  background-color: #f8fafc;
  user-select: none;
  touch-action: none;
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

.archive-item {
  background-color: #ffffff;
  border-color: #e2e8f0 !important;
  transition: background-color 0.12s ease, border-color 0.12s ease;
}

.archive-item:hover {
  background-color: #f8fafc;
}

.archive-item.is-active {
  background-color: #eff6ff;
  border-color: #2563eb !important;
}

.part-color-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1px solid rgba(15, 23, 42, 0.18);
}
</style>
