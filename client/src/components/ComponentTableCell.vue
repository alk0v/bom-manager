<template>
  <!-- ========================================== -->
  <!-- STANDARD COLUMNS                           -->
  <!-- ========================================== -->
  <template v-if="column.type === 'standard'">
    <!-- PHOTO -->
    <template v-if="column.key === 'photo'">
      <v-avatar
        rounded="lg"
        size="38"
        class="border bg-slate-50"
        :class="{ 'cursor-pointer hover-zoom': !!component.photoURL }"
        :title="component.photoURL ? t('dialogs.viewFullSize') : ''"
        @click.stop="component.photoURL ? emit('open-photo', component) : emit('view-details', component)"
      >
        <MediaImage
          type="component"
          :src="component.photoURL"
          height="38px"
          width="38px"
        />
      </v-avatar>
    </template>

    <!-- COMPONENT (PART NAME) -->
    <template v-else-if="column.key === 'component'">
      <div v-if="column.editable" class="d-flex align-center gap-1">
        <v-text-field
          v-model="draftValue"
          density="compact"
          variant="outlined"
          bg-color="white"
          hide-details
          :loading="saving"
          class="font-mono font-weight-bold inline-cell-input"
          style="min-width: 150px;"
          @blur="commitText('component', component.component, false)"
          @keydown.escape="revertDraft(component.component, $event)"
        />
        <v-btn
          icon="mdi-open-in-new"
          size="x-small"
          variant="text"
          color="primary"
          :title="t('componentsTable.openDetails')"
          @click.stop="emit('view-details', component)"
        />
      </div>
      <template v-else>
        <div class="d-flex align-center gap-1 flex-wrap">
          <span
            class="font-mono font-weight-bold text-body-2 text-primary cursor-pointer hover-underline"
            @click="emit('view-details', component)"
          >
            {{ component.component }}
          </span>
          <v-chip
            v-if="component.vendorName && !visibleKeys.has('vendor')"
            size="x-small"
            variant="outlined"
            color="amber-darken-3"
            class="font-weight-medium"
          >
            {{ component.vendorName }}
          </v-chip>
          <v-chip
            v-if="component.compatibleCount > 0"
            size="x-small"
            variant="tonal"
            color="teal-darken-2"
            class="font-mono font-weight-medium cursor-pointer"
            :title="t('componentDetailsModal.compatibleVariants')"
            @click="emit('view-details', component)"
          >
            +{{ component.compatibleCount }}
          </v-chip>
        </div>
        <div
          v-if="(component.marking && !visibleKeys.has('marking')) || (component.datasheetURL && !visibleKeys.has('datasheetURL'))"
          class="d-flex align-center gap-1 text-caption font-mono"
        >
          <span v-if="component.marking && !visibleKeys.has('marking')" class="text-disabled">
            Marking: {{ component.marking }}
          </span>
          <v-btn
            v-if="component.datasheetURL && !visibleKeys.has('datasheetURL')"
            icon="mdi-file-pdf-box"
            size="x-small"
            density="compact"
            color="red-darken-1"
            variant="text"
            :title="t('componentsTable.viewDatasheet')"
            :href="resolveDatasheet(component.datasheetURL)"
            target="_blank"
            class="ms-0"
            style="width: 22px; height: 22px;"
            @click.stop
          />
        </div>
      </template>
    </template>

    <!-- MARKING -->
    <template v-else-if="column.key === 'marking'">
      <v-text-field
        v-if="column.editable"
        v-model="draftValue"
        density="compact"
        variant="outlined"
        bg-color="white"
        hide-details
        :loading="saving"
        class="font-mono inline-cell-input"
        style="min-width: 110px;"
        @blur="commitText('marking', component.marking || '', true)"
        @keydown.escape="revertDraft(component.marking || '', $event)"
      />
      <span v-else-if="component.marking" class="font-mono text-caption text-slate-700">
        {{ component.marking }}
      </span>
      <span v-else class="text-disabled text-caption">—</span>
    </template>

    <!-- CATEGORY -->
    <template v-else-if="column.key === 'category'">
      <div v-if="column.editable" style="min-width: 165px;">
        <CategorySelect
          :model-value="component.category_id"
          :categories="categories"
          density="compact"
          hide-details
          clearable
          :disabled="saving"
          @update:model-value="commitImmediate('category_id', $event, component.category_id)"
        />
      </div>
      <template v-else>
        <v-chip
          v-if="component.category"
          size="x-small"
          variant="tonal"
          color="info"
          class="cursor-pointer font-weight-medium"
          :title="t('components.filterByCategory', { category: component.category })"
          @click.stop="emit('filter-category', component.category_id)"
        >
          {{ component.category }}
        </v-chip>
        <span v-else class="text-disabled text-caption">—</span>
      </template>
    </template>

    <!-- PACKAGE -->
    <template v-else-if="column.key === 'package'">
      <v-autocomplete
        v-if="column.editable"
        :model-value="component.package_id"
        :items="packages"
        item-title="package"
        item-value="ID"
        density="compact"
        variant="outlined"
        bg-color="white"
        hide-details
        :loading="saving"
        class="font-mono inline-cell-input"
        style="min-width: 140px;"
        @update:model-value="commitImmediate('package_id', $event, component.package_id)"
      />
      <template v-else>
        <div v-if="component.package" class="d-inline-flex align-center gap-1">
          <v-btn
            icon
            size="x-small"
            variant="text"
            color="primary"
            class="package-preview-btn me-1"
            style="width: 22px; height: 22px;"
            :title="t('components.previewPackage', { package: component.package })"
            @click.stop="emit('preview-package', component)"
          >
            <v-icon size="15">mdi-eye-outline</v-icon>
          </v-btn>
          <v-chip
            size="x-small"
            variant="tonal"
            color="secondary"
            class="font-mono cursor-pointer font-weight-medium"
            :title="t('components.filterByPackage', { package: component.package })"
            @click.stop="emit('filter-package', component.package_id)"
          >
            {{ component.package }}
          </v-chip>
        </div>
        <span v-else class="text-disabled text-caption">—</span>
      </template>
    </template>

    <!-- VENDOR -->
    <template v-else-if="column.key === 'vendor'">
      <v-autocomplete
        v-if="column.editable"
        :model-value="component.vendor_id"
        :items="vendors"
        item-title="name"
        item-value="id"
        density="compact"
        variant="outlined"
        bg-color="white"
        hide-details
        clearable
        :loading="saving"
        class="inline-cell-input"
        style="min-width: 140px;"
        @update:model-value="commitImmediate('vendor_id', $event, component.vendor_id)"
      />
      <v-chip
        v-else-if="component.vendorName"
        size="x-small"
        variant="outlined"
        color="amber-darken-3"
        class="font-weight-medium"
      >
        {{ component.vendorName }}
      </v-chip>
      <span v-else class="text-disabled text-caption">—</span>
    </template>

    <!-- COMPATIBILITY GROUP -->
    <template v-else-if="column.key === 'compatibilityGroup'">
      <v-autocomplete
        v-if="column.editable"
        :model-value="component.group_id"
        :items="componentGroups"
        item-title="name"
        item-value="id"
        density="compact"
        variant="outlined"
        bg-color="white"
        hide-details
        clearable
        :loading="saving"
        class="inline-cell-input"
        style="min-width: 150px;"
        @update:model-value="commitImmediate('group_id', $event, component.group_id)"
      />
      <v-chip
        v-else-if="component.compatibilityGroupName"
        size="x-small"
        variant="tonal"
        color="teal-darken-2"
        class="font-weight-medium"
      >
        {{ component.compatibilityGroupName }}
      </v-chip>
      <span v-else class="text-disabled text-caption">—</span>
    </template>

    <!-- SHORT DESCRIPTION -->
    <template v-else-if="column.key === 'shortDescription'">
      <v-text-field
        v-if="column.editable"
        v-model="draftValue"
        density="compact"
        variant="outlined"
        bg-color="white"
        hide-details
        :loading="saving"
        class="inline-cell-input"
        style="min-width: 180px;"
        @blur="commitText('shortDescription', component.shortDescription || '', true)"
        @keydown.escape="revertDraft(component.shortDescription || '', $event)"
      />
      <template v-else>
        <div
          class="text-body-2 text-truncate text-slate-700"
          style="max-width: 320px;"
          :title="component.description || component.shortDescription"
        >
          {{ component.shortDescription?.trim() || '—' }}
        </div>
        <div v-if="remainingCustomFields.length > 0" class="d-flex align-center gap-1 flex-wrap mt-1">
          <v-chip
            v-for="spec in remainingCustomFields.slice(0, 3)"
            :key="spec.fieldId"
            size="x-small"
            variant="tonal"
            color="primary"
            class="font-mono text-caption font-weight-bold px-1-5"
            style="height: 20px; font-size: 11px;"
            :title="`${spec.fieldLabel}: ${spec.fieldValue}${spec.unit ? ' ' + spec.unit : ''}`"
          >
            <span class="text-slate-600 me-0-5">{{ spec.fieldLabel }}:</span>
            {{ spec.fieldValue }}<span v-if="spec.unit" class="text-slate-500 ms-0-5">{{ spec.unit }}</span>
          </v-chip>
          <span v-if="remainingCustomFields.length > 3" class="text-caption text-disabled font-mono" style="font-size: 10px;">
            +{{ remainingCustomFields.length - 3 }}
          </span>
        </div>
      </template>
    </template>

    <!-- FULL DESCRIPTION -->
    <template v-else-if="column.key === 'description'">
      <v-text-field
        v-if="column.editable"
        v-model="draftValue"
        density="compact"
        variant="outlined"
        bg-color="white"
        hide-details
        :loading="saving"
        class="inline-cell-input"
        style="min-width: 210px;"
        @blur="commitText('description', component.description || '', true)"
        @keydown.escape="revertDraft(component.description || '', $event)"
      />
      <div
        v-else
        class="text-caption text-truncate text-slate-600"
        style="max-width: 280px;"
        :title="component.description"
      >
        {{ component.description?.trim() || '—' }}
      </div>
    </template>

    <!-- DATASHEET URL -->
    <template v-else-if="column.key === 'datasheetURL'">
      <v-text-field
        v-if="column.editable"
        v-model="draftValue"
        density="compact"
        variant="outlined"
        bg-color="white"
        hide-details
        :loading="saving"
        class="font-mono inline-cell-input"
        style="min-width: 160px;"
        @blur="commitText('datasheetURL', component.datasheetURL || '', true)"
        @keydown.escape="revertDraft(component.datasheetURL || '', $event)"
      />
      <template v-else>
        <v-btn
          v-if="component.datasheetURL"
          size="x-small"
          variant="tonal"
          color="red-darken-1"
          prepend-icon="mdi-file-pdf-box"
          :href="resolveDatasheet(component.datasheetURL)"
          target="_blank"
          @click.stop
        >
          PDF
        </v-btn>
        <span v-else class="text-disabled text-caption">—</span>
      </template>
    </template>

    <!-- PINS (READ-ONLY) -->
    <template v-else-if="column.key === 'pins'">
      <span v-if="component.pinQuantity" class="font-mono text-body-2 text-slate-800">
        {{ component.pinQuantity }}
      </span>
      <span v-else class="text-disabled text-caption">—</span>
    </template>

    <!-- MOUNT TYPE (READ-ONLY) -->
    <template v-else-if="column.key === 'mountType'">
      <v-chip
        v-if="component.package"
        size="x-small"
        :color="Number(component.isSmd) === 1 ? 'teal-darken-1' : (Number(component.isSmd) === 2 ? 'blue-grey-darken-1' : 'indigo-darken-1')"
        variant="flat"
        class="font-weight-bold"
      >
        {{ Number(component.isSmd) === 1 ? 'SMD' : (Number(component.isSmd) === 2 ? 'MECH' : 'THT') }}
      </v-chip>
      <span v-else class="text-disabled text-caption">—</span>
    </template>

    <!-- STOCK QTY -->
    <template v-else-if="column.key === 'qty'">
      <div v-if="column.editable" class="d-inline-flex align-center justify-center">
        <v-text-field
          :model-value="component.qty ?? 0"
          type="number"
          min="0"
          density="compact"
          variant="outlined"
          hide-details
          :loading="saving"
          :class="[
            'stock-qty-input font-mono font-weight-bold',
            (!component.qty || component.qty <= 0) ? 'stock-absent' : (component.minQty > 0 && component.qty <= component.minQty ? 'stock-low' : 'stock-ok')
          ]"
          style="width: 72px;"
          :title="t('componentsTable.stockEditTitle')"
          @change="commitNumber('qty', $event.target.value, component.qty ?? 0)"
        />
      </div>
      <span
        v-else
        class="font-mono font-weight-bold text-body-2"
        :class="(!component.qty || component.qty <= 0) ? 'text-error' : (component.minQty > 0 && component.qty <= component.minQty ? 'text-low-stock' : 'text-slate-900')"
      >
        {{ component.qty ?? 0 }}
      </span>
    </template>

    <!-- MIN QTY -->
    <template v-else-if="column.key === 'minQty'">
      <div v-if="column.editable" class="d-inline-flex align-center justify-center">
        <v-text-field
          :model-value="component.minQty ?? 0"
          type="number"
          min="0"
          density="compact"
          variant="outlined"
          hide-details
          :loading="saving"
          class="min-qty-input font-mono"
          style="width: 72px;"
          :title="t('componentsTable.minQtyEditTitle')"
          @change="commitNumber('minQty', $event.target.value, component.minQty ?? 0)"
        />
      </div>
      <span v-else class="font-mono text-body-2 text-slate-700">
        {{ component.minQty ?? 0 }}
      </span>
    </template>
  </template>

  <!-- ========================================== -->
  <!-- CUSTOM CATEGORY ATTRIBUTE COLUMNS          -->
  <!-- ========================================== -->
  <template v-else>
    <!-- Not applicable to this row's category -->
    <template v-if="!isCustomFieldApplicable">
      <v-tooltip
        location="top"
        :text="t('componentsTable.appliesToCategory', { category: customFieldDef?.categoryName || '' })"
      >
        <template #activator="{ props: tipProps }">
          <span v-bind="tipProps" class="text-disabled text-caption font-mono">—</span>
        </template>
      </v-tooltip>
    </template>

    <!-- Editable custom attribute -->
    <template v-else-if="column.editable && customFieldDef">
      <!-- Select -->
      <v-select
        v-if="customFieldDef.fieldType === 'select'"
        :model-value="currentCustomValue || null"
        :items="parsedCustomOptions"
        density="compact"
        variant="outlined"
        bg-color="white"
        hide-details
        clearable
        :loading="saving"
        class="inline-cell-input"
        style="min-width: 120px;"
        @update:model-value="commitCustomSelect($event)"
      />

      <!-- Number -->
      <v-text-field
        v-else-if="customFieldDef.fieldType === 'number'"
        v-model="draftValue"
        type="number"
        step="any"
        :suffix="customFieldDef.unit || undefined"
        density="compact"
        variant="outlined"
        bg-color="white"
        hide-details
        :loading="saving"
        class="font-mono inline-cell-input"
        style="min-width: 110px;"
        @blur="commitCustomText()"
        @keydown.escape="revertDraft(currentCustomValue, $event)"
      />

      <!-- Text -->
      <v-text-field
        v-else
        v-model="draftValue"
        :suffix="customFieldDef.unit || undefined"
        density="compact"
        variant="outlined"
        bg-color="white"
        hide-details
        :loading="saving"
        class="inline-cell-input"
        style="min-width: 120px;"
        @blur="commitCustomText()"
        @keydown.escape="revertDraft(currentCustomValue, $event)"
      />
    </template>

    <!-- Read-only custom attribute -->
    <template v-else>
      <span v-if="currentCustomValue !== ''" class="font-mono text-body-2 text-slate-900">
        {{ currentCustomValue }}<span v-if="customFieldDef?.unit" class="text-slate-500 text-caption ms-1">{{ customFieldDef.unit }}</span>
      </span>
      <span v-else class="text-disabled text-caption">—</span>
    </template>
  </template>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import MediaImage from './MediaImage.vue';
import CategorySelect from './CategorySelect.vue';
import { resolveMediaUrl } from '../services/api';

const props = defineProps({
  component: {
    type: Object,
    required: true
  },
  column: {
    type: Object,
    required: true
  },
  customFieldDef: {
    type: Object,
    default: null
  },
  visibleKeys: {
    type: Object,
    default: () => new Set()
  },
  categories: {
    type: Array,
    default: () => []
  },
  packages: {
    type: Array,
    default: () => []
  },
  vendors: {
    type: Array,
    default: () => []
  },
  componentGroups: {
    type: Array,
    default: () => []
  },
  saving: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits([
  'save-standard',
  'save-custom',
  'view-details',
  'open-photo',
  'filter-category',
  'filter-package',
  'preview-package'
]);

const { t } = useI18n();

const currentCustomValue = computed(() => {
  if (props.column.type !== 'custom') return '';
  const list = props.component.customFields || [];
  const found = list.find(f => Number(f.fieldId) === Number(props.column.fieldId));
  return found && found.fieldValue !== null && found.fieldValue !== undefined ? String(found.fieldValue) : '';
});

const isCustomFieldApplicable = computed(() => {
  if (props.column.type !== 'custom') return true;
  if (!props.customFieldDef?.categoryId) return true;
  return Number(props.component.category_id) === Number(props.customFieldDef.categoryId);
});

const parsedCustomOptions = computed(() => {
  const opts = props.customFieldDef?.options;
  if (!opts) return [];
  if (Array.isArray(opts)) return opts;
  return String(opts).split(',').map(s => s.trim()).filter(Boolean);
});

const remainingCustomFields = computed(() => {
  const list = props.component.customFields || [];
  return list.filter(f => !props.visibleKeys.has(`custom:${f.fieldId}`));
});

const getUnderlyingDraftSource = () => {
  if (props.column.type === 'custom') {
    return currentCustomValue.value;
  }
  switch (props.column.key) {
    case 'component':
      return props.component.component || '';
    case 'marking':
      return props.component.marking || '';
    case 'shortDescription':
      return props.component.shortDescription || '';
    case 'description':
      return props.component.description || '';
    case 'datasheetURL':
      return props.component.datasheetURL || '';
    default:
      return '';
  }
};

const draftValue = ref(getUnderlyingDraftSource());

watch(
  () => [props.component, props.column.key, props.column.editable, currentCustomValue.value],
  () => {
    draftValue.value = getUnderlyingDraftSource();
  },
  { deep: true }
);

const resolveDatasheet = (url) => resolveMediaUrl('datasheet', url);

const revertDraft = (originalVal, event) => {
  draftValue.value = originalVal ?? '';
  if (event?.target?.blur) {
    event.target.blur();
  }
};

const commitText = (dbField, originalVal, allowEmpty) => {
  const trimmed = String(draftValue.value ?? '').trim();
  const origTrimmed = String(originalVal ?? '').trim();
  if (!allowEmpty && trimmed === '') {
    draftValue.value = origTrimmed;
    return;
  }
  if (trimmed === origTrimmed) return;
  emit('save-standard', {
    component: props.component,
    dbField,
    value: trimmed,
    columnKey: props.column.key
  });
};

const commitNumber = (dbField, rawVal, originalVal) => {
  const parsed = parseInt(rawVal, 10);
  const targetVal = isNaN(parsed) || parsed < 0 ? 0 : parsed;
  if (targetVal === (originalVal ?? 0)) return;
  emit('save-standard', {
    component: props.component,
    dbField,
    value: targetVal,
    columnKey: props.column.key
  });
};

const commitImmediate = (dbField, newVal, originalVal) => {
  const normNew = newVal === undefined || newVal === '' ? null : newVal;
  const normOrig = originalVal === undefined || originalVal === '' ? null : originalVal;
  if (Number(normNew) === Number(normOrig) && (normNew === null) === (normOrig === null)) return;
  emit('save-standard', {
    component: props.component,
    dbField,
    value: normNew,
    columnKey: props.column.key
  });
};

const commitCustomText = () => {
  const trimmed = String(draftValue.value ?? '').trim();
  if (trimmed === currentCustomValue.value.trim()) return;
  emit('save-custom', {
    component: props.component,
    fieldId: Number(props.column.fieldId),
    value: trimmed,
    columnKey: props.column.key
  });
};

const commitCustomSelect = (val) => {
  const strVal = val === null || val === undefined ? '' : String(val).trim();
  if (strVal === currentCustomValue.value.trim()) return;
  emit('save-custom', {
    component: props.component,
    fieldId: Number(props.column.fieldId),
    value: strVal,
    columnKey: props.column.key
  });
};
</script>

<style scoped>
.inline-cell-input :deep(.v-field) {
  font-size: 0.82rem;
}
.inline-cell-input :deep(input) {
  padding-top: 4px;
  padding-bottom: 4px;
  min-height: 30px;
}
.stock-qty-input :deep(input),
.min-qty-input :deep(input) {
  text-align: center;
  padding-top: 4px;
  padding-bottom: 4px;
  font-size: 0.85rem;
}
.stock-absent :deep(input) {
  color: #DC2626 !important;
  font-weight: 700;
}
.stock-low :deep(input) {
  color: #EA580C !important;
  font-weight: 700;
}
.stock-ok :deep(input) {
  color: #1E293B !important;
  font-weight: 700;
}
.hover-underline:hover {
  text-decoration: underline;
}
.hover-zoom {
  transition: transform 0.15s ease;
}
.hover-zoom:hover {
  transform: scale(1.1);
}
.package-preview-btn {
  opacity: 0.8;
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.package-preview-btn:hover {
  opacity: 1;
  transform: scale(1.15);
}
</style>
