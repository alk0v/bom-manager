<template>
  <v-dialog v-model="internalModel" max-width="1060" scrollable>
    <v-card class="rounded-0 border bg-white d-flex flex-column">
      <!-- Header -->
      <v-card-title class="d-flex align-center justify-space-between px-4 py-3 bg-slate-50 border-b flex-shrink-0">
        <div class="d-flex align-center gap-2">
          <v-icon color="primary" size="22">mdi-printer-pos-outline</v-icon>
          <span class="text-subtitle-1 font-weight-bold text-slate-900">
            {{ dialogTitle || t('printLabels.dialogTitle') }}
          </span>
          <v-chip size="x-small" color="primary" variant="tonal" class="font-weight-bold font-mono">
            {{ totalLabelsToPrint }} {{ totalLabelsToPrint === 1 ? t('printLabels.labelSingular') : t('printLabels.labelPlural') }}
          </v-chip>
        </div>
        <v-btn icon="mdi-close" variant="text" size="small" :title="t('common.close')" @click="internalModel = false" />
      </v-card-title>

      <v-card-text class="pa-4 overflow-y-auto">
        <v-row>
          <!-- Left Column: Printer, Media & Template Editor -->
          <v-col cols="12" md="7">
            <!-- Label Size Row -->
            <div class="text-caption font-weight-bold text-uppercase text-slate-500 mb-2">
              {{ t('printLabels.labelSizeSection') }}
            </div>
            <div class="d-flex align-center gap-2 mb-3">
              <v-select
                v-model="prefs.sizeId"
                :items="labelSizes"
                item-title="name"
                item-value="id"
                :label="t('printLabels.labelSize')"
                prepend-inner-icon="mdi-aspect-ratio"
                density="compact"
                variant="outlined"
                bg-color="white"
                hide-details
                class="flex-grow-1"
              />
              <v-btn
                size="small"
                color="primary"
                variant="tonal"
                icon="mdi-plus"
                :title="t('printLabels.addSize')"
                @click="openAddSizeBar"
              />
              <v-btn
                v-if="!activeSize.builtIn && labelSizes.length > 1"
                size="small"
                color="error"
                variant="text"
                icon="mdi-delete-outline"
                :title="t('printLabels.deleteSize')"
                @click="deleteCurrentSize"
              />
            </div>

            <!-- Inline Add New Label Size Bar -->
            <v-expand-transition>
              <div v-if="showAddSizeBar" class="border rounded-lg bg-blue-50 pa-2 mb-3 d-flex align-center gap-2 flex-wrap">
                <v-text-field
                  v-model.number="newSizeForm.widthMm"
                  type="number"
                  min="5"
                  max="300"
                  step="0.5"
                  :label="t('printLabels.newSizeWidth')"
                  density="compact"
                  variant="outlined"
                  bg-color="white"
                  hide-details
                  style="max-width: 110px;"
                  @keyup.enter="confirmAddSize"
                />
                <v-text-field
                  v-model.number="newSizeForm.heightMm"
                  type="number"
                  min="5"
                  max="300"
                  step="0.5"
                  :label="t('printLabels.newSizeHeight')"
                  density="compact"
                  variant="outlined"
                  bg-color="white"
                  hide-details
                  style="max-width: 110px;"
                  @keyup.enter="confirmAddSize"
                />
                <v-text-field
                  v-model="newSizeForm.name"
                  :label="t('printLabels.newSizeName')"
                  :placeholder="`${newSizeForm.widthMm || 24} × ${newSizeForm.heightMm || 14} mm`"
                  density="compact"
                  variant="outlined"
                  bg-color="white"
                  hide-details
                  class="flex-grow-1"
                  style="min-width: 140px;"
                  @keyup.enter="confirmAddSize"
                />
                <v-btn
                  size="small"
                  color="primary"
                  variant="flat"
                  class="text-none font-weight-bold"
                  :disabled="!isNewSizeValid"
                  @click="confirmAddSize"
                >
                  {{ t('common.create') }}
                </v-btn>
                <v-btn
                  size="small"
                  variant="text"
                  color="slate-600"
                  class="text-none"
                  @click="showAddSizeBar = false"
                >
                  {{ t('common.cancel') }}
                </v-btn>
              </div>
            </v-expand-transition>

            <!-- Template Selector & Actions Bar -->
            <div class="text-caption font-weight-bold text-uppercase text-slate-500 mb-2">
              {{ t('printLabels.templateSection') }}
            </div>
            <div class="d-flex align-center gap-2 flex-wrap mb-2">
              <v-select
                v-model="prefs.templateId"
                :items="templateSelectItems"
                item-title="title"
                item-value="id"
                :label="t('printLabels.selectTemplate')"
                prepend-inner-icon="mdi-card-text-outline"
                density="compact"
                variant="outlined"
                bg-color="white"
                hide-details
                class="flex-grow-1"
                style="min-width: 190px;"
              />
              <v-btn
                size="small"
                :color="isTemplateDirty ? 'primary' : 'slate-700'"
                :variant="isTemplateDirty ? 'flat' : 'outlined'"
                prepend-icon="mdi-content-save-outline"
                class="text-none font-weight-bold"
                @click="saveCurrentTemplate"
              >
                {{ t('common.save') }}
              </v-btn>
              <v-btn
                size="small"
                color="primary"
                variant="tonal"
                icon="mdi-content-save-plus-outline"
                :title="t('printLabels.saveAsNew')"
                @click="openSaveAsNew"
              />
              <v-btn
                v-if="!workingTemplate.builtIn && templates.length > 1"
                size="small"
                color="error"
                variant="text"
                icon="mdi-delete-outline"
                :title="t('printLabels.deleteTemplate')"
                @click="deleteCurrentTemplate"
              />
              <v-btn
                size="small"
                color="slate-600"
                variant="text"
                icon="mdi-restore"
                :title="t('printLabels.resetDefaults')"
                @click="handleResetDefaults"
              />
            </div>

            <!-- Inline Save As New Template Bar -->
            <v-expand-transition>
              <div v-if="showSaveAsNewBar" class="border rounded-lg bg-blue-50 pa-2 mb-3 d-flex align-center gap-2">
                <v-text-field
                  v-model="newTemplateName"
                  :label="t('printLabels.newTemplateName')"
                  :placeholder="t('printLabels.newTemplatePlaceholder')"
                  density="compact"
                  variant="outlined"
                  bg-color="white"
                  hide-details
                  autofocus
                  class="flex-grow-1"
                  @keyup.enter="confirmSaveAsNew"
                />
                <v-btn
                  size="small"
                  color="primary"
                  variant="flat"
                  class="text-none font-weight-bold"
                  :disabled="!newTemplateName.trim()"
                  @click="confirmSaveAsNew"
                >
                  {{ t('common.create') }}
                </v-btn>
                <v-btn
                  size="small"
                  variant="text"
                  color="slate-600"
                  class="text-none"
                  @click="showSaveAsNewBar = false"
                >
                  {{ t('common.cancel') }}
                </v-btn>
              </div>
            </v-expand-transition>

            <!-- Template Name -->
            <v-text-field
              v-model="workingTemplateName"
              :label="t('printLabels.templateName')"
              density="compact"
              variant="outlined"
              bg-color="white"
              hide-details
              class="mb-3"
            />

            <!-- Simple Template Editor Card -->
            <div class="border rounded-lg bg-slate-50 pa-3">
              <!-- Layout Picker & Visual Options -->
              <div class="d-flex align-center justify-space-between flex-wrap gap-2 mb-3">
                <div class="d-flex align-center gap-2 flex-wrap">
                  <span class="text-caption font-weight-bold text-slate-700">
                    {{ t('printLabels.layout') }}:
                  </span>
                  <v-btn-toggle
                    :model-value="workingTemplate.layoutId"
                    mandatory
                    density="compact"
                    color="primary"
                    variant="outlined"
                    rounded="lg"
                    class="bg-white"
                    @update:model-value="onLayoutChange"
                  >
                    <v-btn
                      v-for="layout in LABEL_LAYOUTS"
                      :key="layout.id"
                      :value="layout.id"
                      size="small"
                      class="px-2 text-none font-mono font-weight-bold"
                    >
                      <span
                        class="layout-mini-grid me-1"
                        :style="{
                          gridTemplateRows: `repeat(${layout.rows}, 1fr)`,
                          gridTemplateColumns: `repeat(${layout.cols}, 1fr)`
                        }"
                      >
                        <span
                          v-for="n in layout.cellCount"
                          :key="n"
                          class="layout-mini-cell"
                          :style="(layout.id === '1plus2' && n === 1) || (layout.id === '2plus1' && n === 3) ? { gridColumn: '1 / -1' } : undefined"
                        />
                      </span>
                      {{ layout.label }}
                    </v-btn>
                  </v-btn-toggle>
                </div>

                <div class="d-flex align-center gap-3">
                  <v-checkbox
                    v-model="workingTemplate.showDividers"
                    :label="t('printLabels.showDividers')"
                    color="primary"
                    density="compact"
                    hide-details
                  />
                  <v-checkbox
                    v-model="workingTemplate.showBorder"
                    :label="t('printLabels.showBorder')"
                    color="primary"
                    density="compact"
                    hide-details
                  />
                </div>
              </div>

              <!-- Interactive Cell Map -->
              <div class="text-caption text-slate-500 mb-1">
                {{ t('printLabels.clickCellHint') }}
              </div>
              <div
                class="cell-map-grid mb-3"
                :style="{
                  gridTemplateRows: `repeat(${activeLayout.rows}, minmax(52px, auto))`,
                  gridTemplateColumns: `repeat(${activeLayout.cols}, minmax(0, 1fr))`
                }"
              >
                <button
                  v-for="(cell, idx) in workingTemplate.cells"
                  :key="idx"
                  type="button"
                  class="cell-map-item rounded border pa-2 text-left"
                  :class="selectedCellIndex === idx ? 'border-primary bg-blue-50 cell-map-item--active' : 'border-slate-200 bg-white'"
                  :style="(workingTemplate.layoutId === '1plus2' && idx === 0) || (workingTemplate.layoutId === '2plus1' && idx === 2) ? { gridColumn: '1 / -1' } : undefined"
                  @click="selectedCellIndex = idx"
                >
                  <div class="d-flex align-center justify-space-between gap-1 mb-1">
                    <span class="text-caption font-weight-bold text-primary font-mono">
                      {{ getCellPositionLabel(idx) }}
                    </span>
                    <span class="text-caption font-mono text-slate-500">
                      {{ cell.fontSize }}pt
                    </span>
                  </div>
                  <div class="text-caption font-weight-medium text-slate-900 text-truncate">
                    {{ getFieldLabel(cell.field) }}
                  </div>
                </button>
              </div>

              <!-- Selected Cell Inspector -->
              <div v-if="activeCell" class="border rounded bg-white pa-3">
                <div class="d-flex align-center justify-space-between mb-2">
                  <span class="text-caption font-weight-bold text-slate-800 text-uppercase">
                    {{ t('printLabels.cellSettings', { cell: getCellPositionLabel(selectedCellIndex) }) }}
                  </span>
                  <div class="d-flex align-center gap-1">
                    <v-btn
                      size="x-small"
                      :color="activeCell.bold ? 'primary' : 'slate-600'"
                      :variant="activeCell.bold ? 'flat' : 'outlined'"
                      icon="mdi-format-bold"
                      :title="t('printLabels.bold')"
                      @click="activeCell.bold = !activeCell.bold"
                    />
                    <v-btn
                      size="x-small"
                      :color="activeCell.mono ? 'primary' : 'slate-600'"
                      :variant="activeCell.mono ? 'flat' : 'outlined'"
                      icon="mdi-code-tags"
                      :title="t('printLabels.monospace')"
                      @click="activeCell.mono = !activeCell.mono"
                    />
                    <v-btn-toggle
                      v-model="activeCell.align"
                      mandatory
                      density="compact"
                      color="primary"
                      variant="outlined"
                      class="ms-1"
                    >
                      <v-btn value="left" size="x-small" icon="mdi-format-align-left" :title="t('printLabels.alignLeft')" />
                      <v-btn value="center" size="x-small" icon="mdi-format-align-center" :title="t('printLabels.alignCenter')" />
                      <v-btn value="right" size="x-small" icon="mdi-format-align-right" :title="t('printLabels.alignRight')" />
                    </v-btn-toggle>
                  </div>
                </div>

                <v-row dense>
                  <v-col cols="12" sm="7">
                    <v-select
                      v-model="activeCell.field"
                      :items="fieldSelectItems"
                      item-title="title"
                      item-value="id"
                      :label="t('printLabels.field')"
                      density="compact"
                      variant="outlined"
                      bg-color="white"
                      hide-details
                    />
                  </v-col>
                  <v-col cols="12" sm="5">
                    <v-select
                      v-model.number="activeCell.fontSize"
                      :items="FONT_SIZE_OPTIONS"
                      :label="t('printLabels.fontSize')"
                      suffix="pt"
                      density="compact"
                      variant="outlined"
                      bg-color="white"
                      hide-details
                    />
                  </v-col>
                  <v-col v-if="activeCell.field === 'custom'" cols="12" class="mt-1">
                    <v-text-field
                      v-model="activeCell.customText"
                      :label="t('printLabels.customText')"
                      :placeholder="t('printLabels.customTextPlaceholder')"
                      density="compact"
                      variant="outlined"
                      bg-color="white"
                      hide-details
                      clearable
                    />
                  </v-col>
                  <v-col v-if="showShortNumberOption" cols="12" class="mt-1">
                    <v-checkbox
                      v-model="activeCell.shortNumber"
                      :label="t('printLabels.shortNumber')"
                      :hint="t('printLabels.shortNumberHint')"
                      persistent-hint
                      color="primary"
                      density="compact"
                    />
                  </v-col>
                </v-row>
              </div>
            </div>
          </v-col>

          <!-- Right Column: Live Thermal Label Preview -->
          <v-col cols="12" md="5" class="d-flex flex-column">
            <div class="w-100 d-flex align-center justify-space-between mb-2">
              <span class="text-caption font-weight-bold text-uppercase text-slate-500">
                {{ t('printLabels.livePreview', { width: activeSize.widthMm, height: activeSize.heightMm }) }}
              </span>
              <div v-if="selectedItems.length > 1" class="d-flex align-center gap-1">
                <v-btn
                  icon="mdi-chevron-left"
                  size="x-small"
                  variant="text"
                  :disabled="previewIndex <= 0"
                  @click="previewIndex--"
                />
                <span class="text-caption font-weight-bold font-mono text-slate-700">
                  {{ previewIndex + 1 }} / {{ selectedItems.length }}
                </span>
                <v-btn
                  icon="mdi-chevron-right"
                  size="x-small"
                  variant="text"
                  :disabled="previewIndex >= selectedItems.length - 1"
                  @click="previewIndex++"
                />
              </div>
            </div>

            <div class="preview-stage rounded-lg border bg-slate-100 pa-5 w-100 flex-grow-1 d-flex flex-column align-center justify-center">
              <div
                v-if="currentPreviewItem"
                class="preview-scale-box d-flex align-center justify-center"
                :style="previewWrapperStyle"
              >
                <div
                  class="thermal-preview-frame elevation-2 border"
                  :style="previewFrameStyle"
                  v-html="previewHtml"
                />
              </div>
              <div v-else class="text-caption text-slate-500 py-8 text-center">
                {{ t('printLabels.emptyPreview') }}
              </div>
            </div>

            <div class="d-flex align-center justify-center mt-2">
              <v-chip size="x-small" variant="tonal" color="primary" class="font-mono font-weight-bold">
                {{ activeSize.widthMm }} × {{ activeSize.heightMm }} mm
              </v-chip>
            </div>
            <div class="text-caption text-slate-500 mt-2 text-center">
              {{ t('printLabels.printerTip', { width: activeSize.widthMm, height: activeSize.heightMm }) }}
            </div>
          </v-col>
        </v-row>

        <!-- Labels Queue Table -->
        <div class="mt-4">
          <div class="d-flex align-center justify-space-between mb-2">
            <div class="text-subtitle-2 font-weight-bold text-slate-800">
              {{ t('printLabels.queueTitle', { selected: selectedItems.length, total: localItems.length }) }}
            </div>
            <div class="d-flex gap-2">
              <v-btn size="x-small" variant="text" color="primary" class="text-none font-weight-bold" @click="toggleAll(true)">
                {{ t('printLabels.selectAll') }}
              </v-btn>
              <v-btn size="x-small" variant="text" color="slate-600" class="text-none font-weight-bold" @click="toggleAll(false)">
                {{ t('printLabels.deselectAll') }}
              </v-btn>
            </div>
          </div>

          <div class="border rounded-lg overflow-hidden">
            <v-table density="compact" class="bg-white" style="max-height: 220px; overflow-y: auto;">
              <thead>
                <tr class="bg-slate-50 text-caption font-weight-bold">
                  <th style="width: 48px;" class="text-center">{{ t('printLabels.colPrint') }}</th>
                  <th>{{ t('printLabels.colPart') }}</th>
                  <th style="width: 140px;">{{ t('printLabels.colCategory') }}</th>
                  <th style="width: 120px;">{{ t('printLabels.colPackage') }}</th>
                  <th>{{ t('printLabels.colDescription') }}</th>
                  <th style="width: 90px;" class="text-center">{{ t('printLabels.colCopies') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(entry, idx) in localItems"
                  :key="entry.uid || idx"
                  :class="{ 'bg-blue-50': currentPreviewItem?.uid === entry.uid }"
                  class="cursor-pointer"
                  @click="selectPreviewItem(entry)"
                >
                  <td class="text-center" @click.stop>
                    <v-checkbox-btn
                      v-model="entry.selected"
                      color="primary"
                      density="compact"
                      class="d-inline-flex"
                    />
                  </td>
                  <td>
                    <div class="font-mono font-weight-bold text-body-2 text-slate-900 text-truncate" style="max-width: 220px;">
                      {{ entry.component }}
                    </div>
                    <div v-if="entry.marking" class="text-caption font-mono text-slate-500 text-truncate" style="max-width: 220px;">
                      {{ entry.marking }}
                    </div>
                  </td>
                  <td class="text-caption text-slate-700 text-truncate" style="max-width: 140px;">
                    {{ entry.category || '—' }}
                  </td>
                  <td class="font-mono text-caption text-slate-700 text-truncate" style="max-width: 120px;">
                    {{ entry.package || '—' }}
                  </td>
                  <td class="text-caption text-slate-600 text-truncate" style="max-width: 220px;">
                    {{ entry.shortDescription || entry.description || '—' }}
                  </td>
                  <td class="text-center" @click.stop>
                    <v-text-field
                      v-model.number="entry.copies"
                      type="number"
                      min="1"
                      max="99"
                      density="compact"
                      variant="outlined"
                      bg-color="white"
                      hide-details
                      style="width: 70px;"
                      class="mx-auto font-mono"
                    />
                  </td>
                </tr>
              </tbody>
            </v-table>
          </div>
        </div>
      </v-card-text>

      <v-divider />

      <!-- Footer -->
      <v-card-actions class="px-4 py-3 bg-slate-50 justify-space-between flex-shrink-0">
        <span class="text-caption text-slate-500">
          {{ t('printLabels.footerSummary', { size: activeSize.name, width: activeSize.widthMm, height: activeSize.heightMm }) }}
        </span>
        <div class="d-flex gap-2">
          <v-btn variant="text" color="slate-700" @click="internalModel = false">
            {{ t('common.cancel') }}
          </v-btn>
          <v-btn
            color="primary"
            variant="flat"
            prepend-icon="mdi-printer"
            class="font-weight-bold"
            :disabled="totalLabelsToPrint === 0"
            :loading="printing"
            @click="handlePrint"
          >
            {{ t('printLabels.printBtn', {
              count: totalLabelsToPrint,
              labelWord: totalLabelsToPrint === 1 ? t('printLabels.labelSingular') : t('printLabels.labelPlural')
            }) }}
          </v-btn>
        </div>
      </v-card-actions>
    </v-card>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" timeout="2500">
      {{ snackbar.text }}
    </v-snackbar>
  </v-dialog>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import api from '../services/api';
import {
  DEFAULT_LABEL_SIZES,
  LABEL_LAYOUTS,
  COMPONENT_LABEL_FIELDS,
  FONT_SIZE_OPTIONS,
  loadLabelSizes,
  saveLabelSizes,
  loadLabelPreferences,
  saveLabelPreferences,
  loadLabelTemplates,
  saveLabelTemplates,
  resetDefaultTemplates,
  normalizeTemplateCells,
  normalizeComponentLabel,
  getLabelStylesheet,
  renderSingleLabelHtml,
  executeBrowserLabelPrint
} from '../services/labelPrinting';

const { t, locale } = useI18n();

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  items: {
    type: Array,
    default: () => []
  },
  dialogTitle: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['update:modelValue']);

const internalModel = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
});

const labelSizes = ref(loadLabelSizes());
const prefs = reactive(loadLabelPreferences(labelSizes.value));
const templates = ref(loadLabelTemplates());

// Ensure selected templateId exists in loaded templates
if (!templates.value.some(tpl => tpl.id === prefs.templateId)) {
  prefs.templateId = templates.value[0]?.id || 'tpl_2x1_default';
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function findTemplateById(id) {
  return templates.value.find(tpl => tpl.id === id) || templates.value[0];
}

const workingTemplate = ref(deepClone(findTemplateById(prefs.templateId)));
const selectedCellIndex = ref(0);
const localItems = ref([]);
const previewIndex = ref(0);
const printing = ref(false);
const showSaveAsNewBar = ref(false);
const newTemplateName = ref('');
const showAddSizeBar = ref(false);
const newSizeForm = reactive({
  widthMm: 30,
  heightMm: 20,
  name: ''
});
const snackbar = ref({ show: false, text: '', color: 'success' });
const categories = ref([]);
const categoriesLoaded = ref(false);

async function ensureCategoriesLoaded() {
  if (categoriesLoaded.value) return;
  try {
    const data = await api.getCategories();
    categories.value = Array.isArray(data) ? data : [];
    categoriesLoaded.value = true;
  } catch {
    // Non-fatal: fallback to customFields present on items
  }
}

function notify(text, color = 'success') {
  snackbar.value = { show: true, text, color };
}

function getTemplateDisplayName(tpl) {
  if (!tpl) return '';
  return tpl.nameKey ? t(tpl.nameKey) : tpl.name;
}

const workingTemplateName = computed({
  get: () => workingTemplate.value.nameKey ? t(workingTemplate.value.nameKey) : workingTemplate.value.name,
  set: (val) => {
    workingTemplate.value.name = val;
    delete workingTemplate.value.nameKey;
  }
});

const templateSelectItems = computed(() => {
  return templates.value.map(tpl => ({
    id: tpl.id,
    title: getTemplateDisplayName(tpl)
  }));
});

const allCustomFieldsMap = computed(() => {
  const map = new Map();
  for (const cat of categories.value) {
    for (const f of cat.customFields || []) {
      const fId = Number(f.id);
      if (!Number.isFinite(fId)) continue;
      map.set(fId, {
        id: fId,
        fieldName: f.fieldName,
        fieldLabel: f.fieldLabel || f.fieldName,
        fieldType: f.fieldType || 'text',
        unit: f.unit || '',
        categoryId: Number(cat.ID),
        categoryName: cat.category || ''
      });
    }
  }
  for (const item of localItems.value) {
    for (const f of item.customFields || []) {
      const fId = Number(f.fieldId ?? f.id);
      if (!Number.isFinite(fId) || map.has(fId)) continue;
      map.set(fId, {
        id: fId,
        fieldName: f.fieldName,
        fieldLabel: f.fieldLabel || f.fieldName || `#${fId}`,
        fieldType: f.fieldType || 'text',
        unit: f.unit || '',
        categoryId: item.category_id ? Number(item.category_id) : null,
        categoryName: item.category || ''
      });
    }
  }
  return map;
});

const activeCategoryIds = computed(() => {
  const ids = new Set();
  for (const item of localItems.value) {
    if (item.category_id !== null && item.category_id !== undefined && item.category_id !== '') {
      ids.add(Number(item.category_id));
    }
  }
  return ids;
});

const customFieldSelectItems = computed(() => {
  const referencedIds = new Set(
    (workingTemplate.value?.cells || [])
      .map(c => c.field)
      .filter(f => typeof f === 'string' && f.startsWith('cf:'))
      .map(f => Number(f.slice(3)))
      .filter(Number.isFinite)
  );
  const itemFieldIds = new Set();
  for (const item of localItems.value) {
    for (const f of item.customFields || []) {
      const fId = Number(f.fieldId ?? f.id);
      if (Number.isFinite(fId)) itemFieldIds.add(fId);
    }
  }

  const hasActiveCats = activeCategoryIds.value.size > 0;
  const multipleCats = activeCategoryIds.value.size > 1 || (!hasActiveCats && categories.value.length > 1);
  const result = [];

  for (const cf of allCustomFieldsMap.value.values()) {
    const inActiveCat = !hasActiveCats || (cf.categoryId !== null && activeCategoryIds.value.has(cf.categoryId));
    if (!inActiveCat && !itemFieldIds.has(cf.id) && !referencedIds.has(cf.id)) {
      continue;
    }
    const baseLabel = cf.unit ? `${cf.fieldLabel} (${cf.unit})` : cf.fieldLabel;
    const title = multipleCats && cf.categoryName ? `${baseLabel} — ${cf.categoryName}` : baseLabel;
    result.push({
      id: `cf:${cf.id}`,
      title
    });
  }

  return result;
});

const fieldSelectItems = computed(() => {
  const items = [];
  for (const f of COMPONENT_LABEL_FIELDS) {
    items.push({ id: f.id, title: t(f.labelKey) });
    if (f.id === 'specs') {
      items.push(...customFieldSelectItems.value);
    }
  }
  // Preserve legacy spec_1 / spec_2 in dropdown only if currently used by a cell in the active template
  const usedFields = new Set((workingTemplate.value?.cells || []).map(c => c.field));
  if (usedFields.has('spec_1')) {
    items.push({ id: 'spec_1', title: getFieldLabel('spec_1') });
  }
  if (usedFields.has('spec_2')) {
    items.push({ id: 'spec_2', title: getFieldLabel('spec_2') });
  }
  return items;
});

const isTemplateDirty = computed(() => {
  const saved = findTemplateById(workingTemplate.value?.id);
  if (!saved) return true;
  return JSON.stringify(workingTemplate.value) !== JSON.stringify(saved);
});

const activeSize = computed(() => {
  return labelSizes.value.find(s => s.id === prefs.sizeId) || labelSizes.value[0] || DEFAULT_LABEL_SIZES[0];
});

const isNewSizeValid = computed(() => {
  const w = Number(newSizeForm.widthMm);
  const h = Number(newSizeForm.heightMm);
  return Number.isFinite(w) && w >= 5 && w <= 300 && Number.isFinite(h) && h >= 5 && h <= 300;
});

const activeLayout = computed(() => {
  return LABEL_LAYOUTS.find(l => l.id === workingTemplate.value?.layoutId) || LABEL_LAYOUTS[2];
});

const activeCell = computed(() => {
  const cells = workingTemplate.value?.cells || [];
  return cells[selectedCellIndex.value] || cells[0] || null;
});

const showShortNumberOption = computed(() => {
  const field = activeCell.value?.field;
  if (!field) return false;
  return field.startsWith('cf:') || ['specs', 'spec_1', 'spec_2', 'qty'].includes(field);
});

const selectedItems = computed(() => {
  return localItems.value.filter(i => i.selected);
});

const totalLabelsToPrint = computed(() => {
  return selectedItems.value.reduce((acc, item) => acc + Math.max(1, Number(item.copies) || 1), 0);
});

const currentPreviewItem = computed(() => {
  if (selectedItems.value.length === 0) return null;
  const idx = Math.min(Math.max(0, previewIndex.value), selectedItems.value.length - 1);
  return selectedItems.value[idx];
});

const previewScale = computed(() => {
  return Math.min(4.2, Math.max(2.0, 82 / activeSize.value.widthMm));
});

const previewWrapperStyle = computed(() => {
  const size = activeSize.value;
  const s = previewScale.value;
  return {
    width: `calc(${size.widthMm}mm * ${s})`,
    height: `calc(${size.heightMm}mm * ${s})`,
    flexShrink: 0
  };
});

const previewFrameStyle = computed(() => {
  const size = activeSize.value;
  return {
    width: `${size.widthMm}mm`,
    height: `${size.heightMm}mm`,
    transform: `scale(${previewScale.value})`,
    transformOrigin: 'center center',
    backgroundColor: '#ffffff',
    color: '#000000',
    borderRadius: '3px',
    overflow: 'hidden',
    flexShrink: 0
  };
});

const previewHtml = computed(() => {
  const item = currentPreviewItem.value;
  if (!item) return '';
  const css = getLabelStylesheet(activeSize.value, false);
  const body = renderSingleLabelHtml(item, workingTemplate.value, activeSize.value, { locale: locale.value });
  return `<style>${css}</style><div class="bom-label-page" style="page-break-after:auto;">${body}</div>`;
});

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      ensureCategoriesLoaded();
    }
  },
  { immediate: true }
);

watch(
  () => props.items,
  (newItems) => {
    localItems.value = (newItems || [])
      .filter(Boolean)
      .map(item => normalizeComponentLabel(item))
      .filter(Boolean);
    previewIndex.value = 0;
  },
  { immediate: true, deep: true }
);

watch(
  () => prefs.templateId,
  (newId) => {
    const found = findTemplateById(newId);
    if (found) {
      workingTemplate.value = deepClone(found);
      selectedCellIndex.value = 0;
      showSaveAsNewBar.value = false;
    }
  }
);

watch(
  prefs,
  (newPrefs) => {
    saveLabelPreferences(newPrefs);
  },
  { deep: true }
);

watch(
  () => selectedItems.value.length,
  (len) => {
    if (len > 0 && previewIndex.value >= len) {
      previewIndex.value = len - 1;
    }
  }
);

function onLayoutChange(newLayoutId) {
  if (!newLayoutId) return;
  workingTemplate.value.layoutId = newLayoutId;
  workingTemplate.value.cells = normalizeTemplateCells(newLayoutId, workingTemplate.value.cells);
  const maxIdx = workingTemplate.value.cells.length - 1;
  if (selectedCellIndex.value > maxIdx) {
    selectedCellIndex.value = Math.max(0, maxIdx);
  }
}

function getFieldLabel(fieldId) {
  if (typeof fieldId === 'string' && fieldId.startsWith('cf:')) {
    const fId = Number(fieldId.slice(3));
    const cf = allCustomFieldsMap.value.get(fId);
    if (cf) {
      return cf.unit ? `${cf.fieldLabel} (${cf.unit})` : cf.fieldLabel;
    }
    return fieldId;
  }
  if (fieldId === 'spec_1' || fieldId === 'spec_2') {
    const idx = fieldId === 'spec_1' ? 0 : 1;
    const spec = currentPreviewItem.value?.customFields?.[idx];
    if (spec?.fieldLabel) {
      return spec.unit ? `${spec.fieldLabel} (${spec.unit})` : spec.fieldLabel;
    }
  }
  const found = COMPONENT_LABEL_FIELDS.find(f => f.id === fieldId);
  return found ? t(found.labelKey) : fieldId;
}

function getCellPositionLabel(idx) {
  const layoutId = workingTemplate.value?.layoutId;
  if (layoutId === '1x1') return t('printLabels.posFull');
  if (layoutId === '2x1') return idx === 0 ? t('printLabels.posTop') : t('printLabels.posBottom');
  if (layoutId === '1plus2') {
    const keys = [
      'printLabels.posTop',
      'printLabels.posBottomLeft',
      'printLabels.posBottomRight'
    ];
    return t(keys[idx] || 'printLabels.posCell', { n: idx + 1 });
  }
  if (layoutId === '2plus1') {
    const keys = [
      'printLabels.posTopLeft',
      'printLabels.posTopRight',
      'printLabels.posBottom'
    ];
    return t(keys[idx] || 'printLabels.posCell', { n: idx + 1 });
  }
  if (layoutId === '2x2') {
    const keys = [
      'printLabels.posTopLeft',
      'printLabels.posTopRight',
      'printLabels.posBottomLeft',
      'printLabels.posBottomRight'
    ];
    return t(keys[idx] || 'printLabels.posCell', { n: idx + 1 });
  }
  return t('printLabels.posCell', { n: idx + 1 });
}

function saveCurrentTemplate() {
  const idx = templates.value.findIndex(tpl => tpl.id === workingTemplate.value.id);
  const updated = deepClone(workingTemplate.value);
  if (!updated.nameKey && (!updated.name || !updated.name.trim())) {
    updated.name = t('printLabels.untitledTemplate');
  }
  if (idx !== -1) {
    templates.value.splice(idx, 1, updated);
  } else {
    templates.value.push(updated);
  }
  saveLabelTemplates(templates.value);
  notify(t('printLabels.templateSaved'));
}

function openSaveAsNew() {
  const baseName = getTemplateDisplayName(workingTemplate.value);
  newTemplateName.value = `${baseName} (${t('printLabels.copySuffix')})`;
  showSaveAsNewBar.value = true;
}

function confirmSaveAsNew() {
  const name = newTemplateName.value.trim();
  if (!name) return;
  const newId = `tpl_custom_${Date.now()}`;
  const created = {
    ...deepClone(workingTemplate.value),
    id: newId,
    name,
    builtIn: false
  };
  delete created.nameKey;
  templates.value.push(created);
  saveLabelTemplates(templates.value);
  prefs.templateId = newId;
  workingTemplate.value = deepClone(created);
  showSaveAsNewBar.value = false;
  notify(t('printLabels.templateCreated'));
}

function deleteCurrentTemplate() {
  if (workingTemplate.value.builtIn || templates.value.length <= 1) return;
  const targetId = workingTemplate.value.id;
  templates.value = templates.value.filter(tpl => tpl.id !== targetId);
  saveLabelTemplates(templates.value);
  prefs.templateId = templates.value[0].id;
  workingTemplate.value = deepClone(templates.value[0]);
  notify(t('printLabels.templateDeleted'));
}

function handleResetDefaults() {
  const customTemplates = templates.value.filter(tpl => !tpl.builtIn);
  const restoredBuiltIns = resetDefaultTemplates();
  templates.value = [...restoredBuiltIns, ...customTemplates];
  saveLabelTemplates(templates.value);
  if (!templates.value.some(tpl => tpl.id === prefs.templateId)) {
    prefs.templateId = templates.value[0].id;
  }
  const active = findTemplateById(prefs.templateId);
  workingTemplate.value = deepClone(active);
  selectedCellIndex.value = 0;
  notify(t('printLabels.defaultsRestored'));
}

function toggleAll(state) {
  localItems.value.forEach(item => {
    item.selected = state;
  });
}

function selectPreviewItem(entry) {
  const idx = selectedItems.value.findIndex(i => i.uid === entry.uid);
  if (idx !== -1) {
    previewIndex.value = idx;
  }
}

function openAddSizeBar() {
  newSizeForm.widthMm = activeSize.value?.widthMm || 30;
  newSizeForm.heightMm = activeSize.value?.heightMm || 20;
  newSizeForm.name = '';
  showAddSizeBar.value = !showAddSizeBar.value;
}

function confirmAddSize() {
  if (!isNewSizeValid.value) return;
  const widthMm = Math.round(Number(newSizeForm.widthMm) * 10) / 10;
  const heightMm = Math.round(Number(newSizeForm.heightMm) * 10) / 10;
  const name = newSizeForm.name.trim() || `${widthMm} × ${heightMm} mm`;
  const id = `size_custom_${Date.now()}`;
  const created = {
    id,
    name,
    widthMm,
    heightMm,
    builtIn: false
  };
  labelSizes.value.push(created);
  saveLabelSizes(labelSizes.value);
  prefs.sizeId = id;
  showAddSizeBar.value = false;
  notify(t('printLabels.sizeCreated'));
}

function deleteCurrentSize() {
  if (activeSize.value.builtIn || labelSizes.value.length <= 1) return;
  const targetId = activeSize.value.id;
  labelSizes.value = labelSizes.value.filter(s => s.id !== targetId);
  saveLabelSizes(labelSizes.value);
  prefs.sizeId = labelSizes.value[0].id;
  notify(t('printLabels.sizeDeleted'));
}

function handlePrint() {
  if (totalLabelsToPrint.value === 0) return;
  printing.value = true;
  try {
    executeBrowserLabelPrint(localItems.value, workingTemplate.value, {
      size: activeSize.value,
      sizeId: prefs.sizeId,
      locale: locale.value
    });
  } finally {
    printing.value = false;
  }
}
</script>

<style scoped>
.preview-stage {
  min-height: 220px;
  overflow: hidden;
}

.layout-mini-grid {
  display: inline-grid;
  width: 16px;
  height: 11px;
  gap: 1.5px;
  vertical-align: middle;
}

.layout-mini-cell {
  border: 1px solid currentColor;
  border-radius: 1px;
  opacity: 0.85;
}

.cell-map-grid {
  display: grid;
  gap: 8px;
}

.cell-map-item {
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
  min-width: 0;
  width: 100%;
}

.cell-map-item:hover {
  border-color: rgb(var(--v-theme-primary)) !important;
}

.cell-map-item--active {
  box-shadow: 0 0 0 1px rgb(var(--v-theme-primary));
}
</style>
