<template>
  <div class="component-table-templates-tab">
    <v-row>
      <!-- Left Column: Saved Templates List -->
      <v-col cols="12" md="4">
        <v-card variant="outlined" class="rounded-0 border bg-white h-100 d-flex flex-column">
          <v-card-title class="text-subtitle-1 font-weight-bold text-slate-900 pa-4 border-b bg-slate-50 d-flex align-center justify-space-between">
            <span class="d-flex align-center">
              <v-icon color="primary" class="me-2">mdi-table-cog</v-icon>
              {{ t('componentsTable.templatesTitle') }}
            </span>
            <v-btn
              color="primary"
              variant="flat"
              size="small"
              prepend-icon="mdi-plus"
              @click="startNewTemplate"
            >
              {{ t('componentsTable.newTemplate') }}
            </v-btn>
          </v-card-title>

          <v-card-text class="pa-3 flex-grow-1">
            <p class="text-caption text-slate-500 mb-3">
              {{ t('componentsTable.templatesSubtitle') }}
            </p>

            <div v-if="loading" class="d-flex justify-center py-8">
              <v-progress-circular indeterminate color="primary" size="28" />
            </div>

            <div v-else-if="templates.length === 0" class="pa-6 text-center bg-slate-50 border rounded-0">
              <v-icon size="36" color="slate-400" class="mb-2">mdi-table-plus</v-icon>
              <div class="text-body-2 font-weight-medium text-slate-700 mb-1">
                {{ t('componentsTable.noTemplatesTitle') }}
              </div>
              <div class="text-caption text-slate-500 mb-4">
                {{ t('componentsTable.noTemplatesDesc') }}
              </div>
              <v-btn
                color="primary"
                variant="tonal"
                size="small"
                prepend-icon="mdi-plus"
                @click="startNewTemplate"
              >
                {{ t('componentsTable.createFirstTemplate') }}
              </v-btn>
            </div>

            <div v-else class="d-flex flex-column gap-2">
              <v-card
                v-for="tpl in templates"
                :key="tpl.id"
                variant="outlined"
                class="rounded-0 border pa-3 cursor-pointer transition-swing"
                :class="selectedTemplateId === tpl.id ? 'border-primary bg-blue-50/40' : 'bg-white'"
                @click="selectTemplate(tpl)"
              >
                <div class="d-flex align-start justify-space-between gap-2">
                  <div class="overflow-hidden">
                    <div class="d-flex align-center gap-1 flex-wrap">
                      <span class="font-weight-bold text-body-2 text-slate-900 text-truncate">
                        {{ tpl.name }}
                      </span>
                      <v-chip
                        v-if="tpl.isDefault"
                        size="x-small"
                        color="primary"
                        variant="flat"
                        class="font-weight-bold"
                      >
                        {{ t('componentsTable.defaultBadge') }}
                      </v-chip>
                    </div>
                    <div v-if="tpl.description" class="text-caption text-slate-500 text-truncate mt-0-5">
                      {{ tpl.description }}
                    </div>
                    <div class="d-flex align-center gap-1 flex-wrap mt-2">
                      <v-chip size="x-small" variant="tonal" color="slate-700" class="font-mono">
                        {{ visibleCount(tpl) }}/{{ tpl.columns.length }} {{ t('componentsTable.colsShort') }}
                      </v-chip>
                      <v-chip
                        size="x-small"
                        variant="tonal"
                        :color="tpl.actionsMode === 'compact' ? 'indigo' : 'teal-darken-1'"
                      >
                        {{ tpl.actionsMode === 'compact' ? t('componentsTable.actionsCompact') : t('componentsTable.actionsInline') }}
                      </v-chip>
                      <v-chip
                        v-if="tpl.categoryId"
                        size="x-small"
                        variant="tonal"
                        color="info"
                      >
                        {{ getCategoryName(tpl.categoryId) }}
                      </v-chip>
                    </div>
                  </div>

                  <div class="d-flex align-center flex-shrink-0" @click.stop>
                    <v-btn
                      icon
                      size="x-small"
                      variant="text"
                      :color="tpl.isDefault ? 'amber-darken-2' : 'slate-400'"
                      :title="t('componentsTable.setAsDefault')"
                      :disabled="tpl.isDefault"
                      @click="setDefaultTemplate(tpl)"
                    >
                      <v-icon size="16">{{ tpl.isDefault ? 'mdi-star' : 'mdi-star-outline' }}</v-icon>
                    </v-btn>
                    <v-btn
                      icon
                      size="x-small"
                      variant="text"
                      color="slate-600"
                      :title="t('componentsTable.duplicateTemplate')"
                      @click="duplicateTemplate(tpl)"
                    >
                      <v-icon size="16">mdi-content-copy</v-icon>
                    </v-btn>
                    <v-btn
                      icon
                      size="x-small"
                      variant="text"
                      color="error"
                      :title="t('componentsTable.deleteTemplate')"
                      @click="confirmDeleteTemplate(tpl)"
                    >
                      <v-icon size="16">mdi-delete-outline</v-icon>
                    </v-btn>
                  </div>
                </div>
              </v-card>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Right Column: Template Builder / Editor -->
      <v-col cols="12" md="8">
        <v-card variant="outlined" class="rounded-0 border bg-white">
          <v-card-title class="text-subtitle-1 font-weight-bold text-slate-900 pa-4 border-b bg-slate-50 d-flex align-center justify-space-between flex-wrap gap-2">
            <span class="d-flex align-center">
              <v-icon color="primary" class="me-2">
                {{ editingId ? 'mdi-table-edit' : 'mdi-table-plus' }}
              </v-icon>
              {{ editingId ? t('componentsTable.editTemplateTitle') : t('componentsTable.newTemplateTitle') }}
            </span>

            <div class="d-flex align-center gap-2">
              <v-btn
                size="small"
                variant="outlined"
                color="slate-700"
                prepend-icon="mdi-restore"
                @click="resetColumnsToDefault"
              >
                {{ t('componentsTable.resetToDefault') }}
              </v-btn>
              <v-btn
                size="small"
                variant="flat"
                color="primary"
                prepend-icon="mdi-content-save-outline"
                :loading="saving"
                @click="saveTemplate"
              >
                {{ t('componentsTable.saveTemplate') }}
              </v-btn>
            </div>
          </v-card-title>

          <v-card-text class="pa-5">
            <!-- Template Metadata Form -->
            <v-row dense class="mb-4">
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="form.name"
                  :label="t('componentsTable.templateName')"
                  :placeholder="t('componentsTable.templateNamePlaceholder')"
                  variant="outlined"
                  density="compact"
                  hide-details
                  bg-color="white"
                />
              </v-col>
              <v-col cols="12" md="6">
                <CategorySelect
                  v-model="form.categoryId"
                  :categories="categories"
                  :label="t('componentsTable.linkedCategory')"
                  :placeholder="t('componentsTable.linkedCategoryPlaceholder')"
                  density="compact"
                  clearable
                  hide-details
                />
              </v-col>
              <v-col cols="12" md="6" class="mt-2">
                <v-text-field
                  v-model="form.description"
                  :label="t('componentsTable.templateDescription')"
                  :placeholder="t('componentsTable.templateDescriptionPlaceholder')"
                  variant="outlined"
                  density="compact"
                  hide-details
                  bg-color="white"
                />
              </v-col>
              <v-col cols="12" md="6" class="mt-2 d-flex align-center justify-space-between flex-wrap gap-2">
                <div class="d-flex align-center gap-2">
                  <span class="text-caption font-weight-bold text-slate-700">
                    {{ t('componentsTable.actionsColumnMode') }}:
                  </span>
                  <v-btn-toggle
                    v-model="form.actionsMode"
                    mandatory
                    density="compact"
                    variant="outlined"
                    color="primary"
                    rounded="lg"
                    class="bg-white"
                  >
                    <v-btn value="inline" size="small" class="text-none">
                      <v-icon start size="15">mdi-view-sequential-outline</v-icon>
                      {{ t('componentsTable.actionsInline') }}
                    </v-btn>
                    <v-btn value="compact" size="small" class="text-none">
                      <v-icon start size="15">mdi-dots-vertical</v-icon>
                      {{ t('componentsTable.actionsCompact') }}
                    </v-btn>
                  </v-btn-toggle>
                </div>

                <v-switch
                  v-model="form.isDefault"
                  :label="t('componentsTable.defaultSwitchLabel')"
                  color="primary"
                  density="compact"
                  hide-details
                  inset
                />
              </v-col>
            </v-row>

            <v-divider class="mb-4" />

            <!-- Ordered Columns Configuration -->
            <div class="d-flex align-center justify-space-between mb-2 flex-wrap gap-2">
              <div class="d-flex align-center gap-2">
                <span class="text-subtitle-2 font-weight-bold text-slate-900">
                  {{ t('componentsTable.columnsOrderTitle') }}
                </span>
                <v-chip size="x-small" color="primary" variant="tonal" class="font-mono font-weight-bold">
                  {{ form.columns.length }}
                </v-chip>
              </div>
              <span class="text-caption text-slate-500">
                {{ t('componentsTable.dragHint') }}
              </span>
            </div>

            <v-table density="compact" class="border rounded-0 mb-5 columns-config-table">
              <thead>
                <tr class="bg-slate-50">
                  <th style="width: 36px;"></th>
                  <th class="font-weight-bold text-slate-800">{{ t('componentsTable.colHeaderName') }}</th>
                  <th class="font-weight-bold text-slate-800" style="width: 160px;">{{ t('componentsTable.colHeaderType') }}</th>
                  <th class="font-weight-bold text-slate-800 text-center" style="width: 84px;">{{ t('componentsTable.colHeaderVisible') }}</th>
                  <th class="font-weight-bold text-slate-800 text-center" style="width: 90px;">{{ t('componentsTable.colHeaderEditable') }}</th>
                  <th class="font-weight-bold text-slate-800 text-center" style="width: 90px;">{{ t('componentsTable.colHeaderWidth') }}</th>
                  <th class="font-weight-bold text-slate-800 text-end" style="width: 110px;">{{ t('common.actions') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(col, idx) in form.columns"
                  :key="col.key"
                  draggable="true"
                  class="column-drag-row"
                  :class="{
                    'bg-blue-50/40': dragOverIndex === idx,
                    'opacity-60': !col.visible
                  }"
                  @dragstart="onDragStart(idx, $event)"
                  @dragover.prevent="onDragOver(idx)"
                  @dragleave="onDragLeave(idx)"
                  @drop.prevent="onDrop(idx)"
                  @dragend="onDragEnd"
                >
                  <td class="text-center cursor-grab text-slate-400">
                    <v-icon size="18">mdi-drag</v-icon>
                  </td>
                  <td>
                    <div class="font-weight-medium text-body-2 text-slate-900">
                      {{ getColumnDisplayName(col) }}
                    </div>
                    <div v-if="col.type === 'custom'" class="text-caption text-slate-500">
                      {{ getCustomFieldCategoryLabel(col.fieldId) }}
                    </div>
                  </td>
                  <td>
                    <v-chip
                      v-if="col.type === 'standard'"
                      size="x-small"
                      variant="tonal"
                      color="slate-700"
                    >
                      {{ t('componentsTable.typeStandard') }}
                    </v-chip>
                    <v-chip
                      v-else
                      size="x-small"
                      variant="tonal"
                      color="primary"
                    >
                      {{ t('componentsTable.typeCustom') }} · {{ getCustomFieldType(col.fieldId) }}
                    </v-chip>
                  </td>
                  <td class="text-center">
                    <v-switch
                      v-model="col.visible"
                      color="primary"
                      density="compact"
                      hide-details
                      class="d-inline-flex"
                    />
                  </td>
                  <td class="text-center">
                    <v-tooltip
                      v-if="!canColumnBeEditable(col)"
                      location="top"
                      :text="t('componentsTable.readOnlyColumnHint')"
                    >
                      <template #activator="{ props: tipProps }">
                        <div v-bind="tipProps" class="d-inline-flex">
                          <v-switch
                            :model-value="false"
                            disabled
                            density="compact"
                            hide-details
                            class="d-inline-flex"
                          />
                        </div>
                      </template>
                    </v-tooltip>
                    <v-switch
                      v-else
                      v-model="col.editable"
                      color="teal-darken-1"
                      density="compact"
                      hide-details
                      class="d-inline-flex"
                    />
                  </td>
                  <td class="text-center">
                    <v-text-field
                      v-model.number="col.width"
                      type="number"
                      min="40"
                      max="600"
                      placeholder="auto"
                      density="compact"
                      variant="outlined"
                      hide-details
                      bg-color="white"
                      class="font-mono width-input"
                    />
                  </td>
                  <td class="text-end text-no-wrap">
                    <v-btn
                      icon
                      size="x-small"
                      variant="text"
                      color="slate-600"
                      :disabled="idx === 0"
                      @click="moveColumn(idx, -1)"
                    >
                      <v-icon size="16">mdi-arrow-up</v-icon>
                    </v-btn>
                    <v-btn
                      icon
                      size="x-small"
                      variant="text"
                      color="slate-600"
                      :disabled="idx === form.columns.length - 1"
                      @click="moveColumn(idx, 1)"
                    >
                      <v-icon size="16">mdi-arrow-down</v-icon>
                    </v-btn>
                    <v-btn
                      icon
                      size="x-small"
                      variant="text"
                      color="error"
                      :disabled="form.columns.length <= 1"
                      :title="t('componentsTable.removeColumn')"
                      @click="removeColumn(idx)"
                    >
                      <v-icon size="16">mdi-close</v-icon>
                    </v-btn>
                  </td>
                </tr>
              </tbody>
            </v-table>

            <!-- Add Columns Panel -->
            <v-row dense>
              <!-- Add Standard Columns -->
              <v-col cols="12" md="5">
                <div class="pa-3 bg-slate-50 border rounded-0 h-100">
                  <div class="text-caption font-weight-bold text-slate-800 text-uppercase mb-2">
                    {{ t('componentsTable.addStandardColumns') }}
                  </div>
                  <div v-if="availableStandardColumns.length === 0" class="text-caption text-slate-500">
                    {{ t('componentsTable.allStandardAdded') }}
                  </div>
                  <div v-else class="d-flex flex-wrap gap-1">
                    <v-chip
                      v-for="stdCol in availableStandardColumns"
                      :key="stdCol.key"
                      size="small"
                      variant="outlined"
                      color="primary"
                      class="bg-white cursor-pointer"
                      prepend-icon="mdi-plus"
                      @click="addStandardColumn(stdCol)"
                    >
                      {{ t(stdCol.labelKey) }}
                    </v-chip>
                  </div>
                </div>
              </v-col>

              <!-- Add Category Custom Attributes -->
              <v-col cols="12" md="7">
                <div class="pa-3 bg-slate-50 border rounded-0 h-100">
                  <div class="d-flex align-center justify-space-between gap-2 mb-2 flex-wrap">
                    <span class="text-caption font-weight-bold text-slate-800 text-uppercase">
                      {{ t('componentsTable.addCustomAttributes') }}
                    </span>
                    <v-btn
                      v-if="customFieldCategoryFilter && availableCategoryFields.length > 0"
                      size="x-small"
                      variant="tonal"
                      color="primary"
                      prepend-icon="mdi-playlist-plus"
                      @click="addAllFieldsFromCategory"
                    >
                      {{ t('componentsTable.addAllFromCategory') }}
                    </v-btn>
                  </div>

                  <v-row dense class="mb-2">
                    <v-col cols="12" sm="6">
                      <v-select
                        v-model="customFieldCategoryFilter"
                        :items="categoriesWithCustomFields"
                        item-title="category"
                        item-value="ID"
                        :label="t('common.category')"
                        :placeholder="t('components.allCategories')"
                        density="compact"
                        variant="outlined"
                        bg-color="white"
                        hide-details
                        clearable
                      />
                    </v-col>
                    <v-col cols="12" sm="6">
                      <v-text-field
                        v-model="customFieldSearch"
                        :placeholder="t('componentsTable.searchAttributes')"
                        prepend-inner-icon="mdi-magnify"
                        density="compact"
                        variant="outlined"
                        bg-color="white"
                        hide-details
                        clearable
                      />
                    </v-col>
                  </v-row>

                  <div v-if="availableCategoryFields.length === 0" class="text-caption text-slate-500 py-2">
                    {{ t('componentsTable.noAvailableAttributes') }}
                  </div>
                  <div v-else class="d-flex flex-wrap gap-1" style="max-height: 150px; overflow-y: auto;">
                    <v-chip
                      v-for="field in availableCategoryFields"
                      :key="field.id"
                      size="small"
                      variant="tonal"
                      color="primary"
                      class="cursor-pointer"
                      prepend-icon="mdi-plus"
                      @click="addCustomFieldColumn(field)"
                    >
                      <span class="text-slate-600 me-1">{{ field.categoryName }}:</span>
                      <strong>{{ field.fieldLabel }}</strong>
                      <span v-if="field.unit" class="ms-1 text-slate-500">({{ field.unit }})</span>
                    </v-chip>
                  </div>
                </div>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Delete Template Confirmation Dialog -->
    <v-dialog v-model="deleteDialog" max-width="420">
      <v-card class="rounded-0 bg-white">
        <v-card-title class="text-subtitle-1 font-weight-bold text-error border-b bg-slate-50 pa-4">
          <v-icon color="error" class="me-2">mdi-alert-circle-outline</v-icon>
          {{ t('componentsTable.deleteTemplateTitle') }}
        </v-card-title>
        <v-card-text class="pa-5 text-body-2 text-slate-700">
          {{ t('componentsTable.deleteTemplateConfirm', { name: templateToDelete?.name || '' }) }}
        </v-card-text>
        <v-card-actions class="pa-4 border-t bg-slate-50 justify-end">
          <v-btn variant="outlined" color="slate-600" @click="deleteDialog = false">
            {{ t('common.cancel') }}
          </v-btn>
          <v-btn color="error" variant="flat" :loading="deleting" @click="executeDeleteTemplate">
            {{ t('common.delete') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import api from '../services/api';
import CategorySelect from './CategorySelect.vue';
import {
  STANDARD_COLUMNS,
  STANDARD_COLUMNS_MAP,
  getBuiltInDefaultColumns
} from '../utils/componentTableColumns';

const emit = defineEmits(['toast']);
const { t } = useI18n();

const loading = ref(false);
const saving = ref(false);
const deleting = ref(false);
const templates = ref([]);
const categories = ref([]);
const selectedTemplateId = ref(null);
const editingId = ref(null);
const deleteDialog = ref(false);
const templateToDelete = ref(null);

const customFieldCategoryFilter = ref(null);
const customFieldSearch = ref('');

const dragIndex = ref(null);
const dragOverIndex = ref(null);

const form = reactive({
  name: '',
  description: '',
  categoryId: null,
  isDefault: false,
  actionsMode: 'inline',
  columns: getBuiltInDefaultColumns()
});

const allCustomFieldsMap = computed(() => {
  const map = new Map();
  for (const cat of categories.value) {
    const fields = cat.customFields || [];
    for (const f of fields) {
      map.set(Number(f.id), {
        ...f,
        id: Number(f.id),
        categoryId: Number(cat.ID),
        categoryName: cat.category
      });
    }
  }
  return map;
});

const categoriesWithCustomFields = computed(() => {
  return categories.value.filter(c => Array.isArray(c.customFields) && c.customFields.length > 0);
});

const existingColumnKeys = computed(() => new Set(form.columns.map(c => c.key)));

const availableStandardColumns = computed(() => {
  return STANDARD_COLUMNS.filter(c => !existingColumnKeys.value.has(c.key));
});

const availableCategoryFields = computed(() => {
  const q = (customFieldSearch.value || '').trim().toLowerCase();
  const list = [];
  for (const f of allCustomFieldsMap.value.values()) {
    if (existingColumnKeys.value.has(`custom:${f.id}`)) continue;
    if (customFieldCategoryFilter.value && Number(f.categoryId) !== Number(customFieldCategoryFilter.value)) {
      continue;
    }
    if (q) {
      const hay = `${f.fieldLabel} ${f.fieldName} ${f.categoryName} ${f.unit || ''}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }
    list.push(f);
  }
  return list;
});

const getCategoryName = (catId) => {
  const cat = categories.value.find(c => Number(c.ID) === Number(catId));
  return cat ? cat.category : `#${catId}`;
};

const visibleCount = (tpl) => {
  return (tpl.columns || []).filter(c => c.visible !== false).length;
};

const getColumnDisplayName = (col) => {
  if (col.type === 'standard') {
    const def = STANDARD_COLUMNS_MAP[col.key];
    return def ? t(def.labelKey) : col.key;
  }
  const cf = allCustomFieldsMap.value.get(Number(col.fieldId));
  if (!cf) return `${t('componentsTable.unknownField')} #${col.fieldId}`;
  return cf.unit ? `${cf.fieldLabel} (${cf.unit})` : cf.fieldLabel;
};

const getCustomFieldCategoryLabel = (fieldId) => {
  const cf = allCustomFieldsMap.value.get(Number(fieldId));
  return cf ? cf.categoryName : '';
};

const getCustomFieldType = (fieldId) => {
  const cf = allCustomFieldsMap.value.get(Number(fieldId));
  return cf ? cf.fieldType : 'text';
};

const canColumnBeEditable = (col) => {
  if (col.type === 'custom') return true;
  const def = STANDARD_COLUMNS_MAP[col.key];
  return Boolean(def?.supportsInlineEdit);
};

const selectTemplate = (tpl) => {
  selectedTemplateId.value = tpl.id;
  editingId.value = tpl.id;
  form.name = tpl.name || '';
  form.description = tpl.description || '';
  form.categoryId = tpl.categoryId || null;
  form.isDefault = Boolean(tpl.isDefault);
  form.actionsMode = tpl.actionsMode === 'compact' ? 'compact' : 'inline';
  form.columns = (tpl.columns || []).map(c => ({ ...c }));
};

const startNewTemplate = () => {
  selectedTemplateId.value = null;
  editingId.value = null;
  form.name = '';
  form.description = '';
  form.categoryId = null;
  form.isDefault = templates.value.length === 0;
  form.actionsMode = 'inline';
  form.columns = getBuiltInDefaultColumns();
};

const duplicateTemplate = (tpl) => {
  selectedTemplateId.value = null;
  editingId.value = null;
  form.name = `${tpl.name} (${t('componentsTable.copySuffix')})`;
  form.description = tpl.description || '';
  form.categoryId = tpl.categoryId || null;
  form.isDefault = false;
  form.actionsMode = tpl.actionsMode === 'compact' ? 'compact' : 'inline';
  form.columns = (tpl.columns || []).map(c => ({ ...c }));
};

const resetColumnsToDefault = () => {
  form.columns = getBuiltInDefaultColumns();
};

const addStandardColumn = (stdCol) => {
  if (existingColumnKeys.value.has(stdCol.key)) return;
  form.columns.push({
    key: stdCol.key,
    type: 'standard',
    fieldId: null,
    visible: true,
    editable: Boolean(stdCol.defaultEditable),
    width: stdCol.defaultWidth || null
  });
};

const addCustomFieldColumn = (field) => {
  const key = `custom:${field.id}`;
  if (existingColumnKeys.value.has(key)) return;
  form.columns.push({
    key,
    type: 'custom',
    fieldId: Number(field.id),
    visible: true,
    editable: true,
    width: null
  });
};

const addAllFieldsFromCategory = () => {
  for (const field of availableCategoryFields.value) {
    addCustomFieldColumn(field);
  }
};

const removeColumn = (idx) => {
  if (form.columns.length <= 1) return;
  form.columns.splice(idx, 1);
};

const moveColumn = (idx, delta) => {
  const targetIdx = idx + delta;
  if (targetIdx < 0 || targetIdx >= form.columns.length) return;
  const items = [...form.columns];
  const [moved] = items.splice(idx, 1);
  items.splice(targetIdx, 0, moved);
  form.columns = items;
};

const onDragStart = (idx, event) => {
  dragIndex.value = idx;
  if (event?.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(idx));
  }
};

const onDragOver = (idx) => {
  if (dragIndex.value === null || dragIndex.value === idx) return;
  dragOverIndex.value = idx;
};

const onDragLeave = (idx) => {
  if (dragOverIndex.value === idx) {
    dragOverIndex.value = null;
  }
};

const onDrop = (targetIdx) => {
  const fromIdx = dragIndex.value;
  dragOverIndex.value = null;
  dragIndex.value = null;
  if (fromIdx === null || fromIdx === targetIdx) return;
  const items = [...form.columns];
  const [moved] = items.splice(fromIdx, 1);
  items.splice(targetIdx, 0, moved);
  form.columns = items;
};

const onDragEnd = () => {
  dragIndex.value = null;
  dragOverIndex.value = null;
};

const loadData = async () => {
  loading.value = true;
  try {
    const [tpls, cats] = await Promise.all([
      api.getComponentTableTemplates(),
      api.getCategories()
    ]);
    templates.value = tpls || [];
    categories.value = cats || [];

    if (templates.value.length > 0) {
      const existing = templates.value.find(x => x.id === selectedTemplateId.value);
      selectTemplate(existing || templates.value[0]);
    } else {
      startNewTemplate();
    }
  } catch (err) {
    console.error('Failed to load component table templates:', err);
    emit('toast', {
      text: t('componentsTable.loadError') + ': ' + (err.response?.data?.error || err.message),
      color: 'error'
    });
  } finally {
    loading.value = false;
  }
};

const saveTemplate = async () => {
  if (!form.name || !form.name.trim()) {
    emit('toast', { text: t('componentsTable.nameRequired'), color: 'error' });
    return;
  }
  if (!form.columns || form.columns.length === 0) {
    emit('toast', { text: t('componentsTable.columnsRequired'), color: 'error' });
    return;
  }

  saving.value = true;
  try {
    const payload = {
      name: form.name.trim(),
      description: form.description ? form.description.trim() : '',
      categoryId: form.categoryId || null,
      isDefault: Boolean(form.isDefault),
      actionsMode: form.actionsMode === 'compact' ? 'compact' : 'inline',
      columns: form.columns.map(c => ({
        key: c.key,
        type: c.type,
        fieldId: c.type === 'custom' ? Number(c.fieldId) : null,
        visible: c.visible !== false,
        editable: canColumnBeEditable(c) ? Boolean(c.editable) : false,
        width: c.width && Number(c.width) > 0 ? Number(c.width) : null
      }))
    };

    let saved;
    if (editingId.value) {
      saved = await api.updateComponentTableTemplate(editingId.value, payload);
    } else {
      saved = await api.createComponentTableTemplate(payload);
    }

    selectedTemplateId.value = saved.id;
    await loadData();
    emit('toast', { text: t('componentsTable.saveSuccess'), color: 'success' });
  } catch (err) {
    console.error('Failed to save template:', err);
    emit('toast', {
      text: t('componentsTable.saveError') + ': ' + (err.response?.data?.error || err.message),
      color: 'error'
    });
  } finally {
    saving.value = false;
  }
};

const setDefaultTemplate = async (tpl) => {
  try {
    await api.setDefaultComponentTableTemplate(tpl.id);
    await loadData();
    emit('toast', { text: t('componentsTable.defaultSetSuccess', { name: tpl.name }), color: 'success' });
  } catch (err) {
    emit('toast', {
      text: t('componentsTable.saveError') + ': ' + (err.response?.data?.error || err.message),
      color: 'error'
    });
  }
};

const confirmDeleteTemplate = (tpl) => {
  templateToDelete.value = tpl;
  deleteDialog.value = true;
};

const executeDeleteTemplate = async () => {
  if (!templateToDelete.value) return;
  deleting.value = true;
  try {
    const deletedId = templateToDelete.value.id;
    await api.deleteComponentTableTemplate(deletedId);
    if (selectedTemplateId.value === deletedId) {
      selectedTemplateId.value = null;
    }
    deleteDialog.value = false;
    templateToDelete.value = null;
    await loadData();
    emit('toast', { text: t('componentsTable.deleteSuccess'), color: 'success' });
  } catch (err) {
    emit('toast', {
      text: t('componentsTable.deleteError') + ': ' + (err.response?.data?.error || err.message),
      color: 'error'
    });
  } finally {
    deleting.value = false;
  }
};

onMounted(() => {
  loadData();
});
</script>

<style scoped>
.columns-config-table :deep(th) {
  font-size: 0.78rem;
}
.column-drag-row {
  transition: background-color 0.15s ease;
}
.cursor-grab {
  cursor: grab;
}
.width-input :deep(input) {
  text-align: center;
  font-size: 0.8rem;
  padding-top: 2px;
  padding-bottom: 2px;
}
</style>
