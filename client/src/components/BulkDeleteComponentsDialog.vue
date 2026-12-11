<template>
  <v-dialog
    :model-value="modelValue"
    max-width="760px"
    scrollable
    persistent
    @update:model-value="val => emit('update:modelValue', val)"
  >
    <v-card class="rounded-0 border bg-white overflow-hidden">
      <!-- Modal Header -->
      <v-card-title class="bg-slate-50 py-3 px-4 border-b d-flex align-center justify-space-between flex-shrink-0">
        <div class="d-flex align-center gap-2">
          <v-icon color="error" size="22">mdi-delete-alert-outline</v-icon>
          <div>
            <div class="text-subtitle-1 font-weight-bold text-slate-900 lh-tight">
              {{ t('components.bulkDeleteTitle') }}
            </div>
            <div class="text-caption text-slate-500">
              {{ t('components.bulkDeleteSubtitle', { count: components.length }) }}
            </div>
          </div>
        </div>
        <v-btn icon="mdi-close" variant="text" size="small" :disabled="deleting" @click="close" />
      </v-card-title>

      <!-- Main Body -->
      <v-card-text class="pa-4 overflow-y-auto" style="max-height: 65vh;">
        <!-- Loading State -->
        <div v-if="loadingUsage" class="py-8 text-center">
          <v-progress-circular indeterminate color="primary" size="32" class="mb-2" />
          <div class="text-caption text-disabled">{{ t('components.bulkDeleteCheckingUsage') }}</div>
        </div>

        <!-- Used in Projects Alert & List -->
        <div v-else-if="usedComponents.length > 0">
          <div class="pa-3 mb-4 rounded border border-amber-300 bg-amber-50 text-amber-900">
            <div class="d-flex align-start gap-3">
              <v-icon color="amber-darken-3" size="24" class="flex-shrink-0 mt-0.5">mdi-alert</v-icon>
              <div class="flex-grow-1">
                <div class="font-weight-bold text-subtitle-2 text-amber-950">
                  {{ t('components.bulkDeleteUsedAlertTitle', { usedCount: usedComponents.length, totalCount: components.length }) }}
                </div>
                <div class="text-caption text-amber-900 mt-1">
                  {{ t('components.bulkDeleteUsedAlertBody') }}
                </div>
                <div class="mt-3">
                  <v-btn
                    color="amber-darken-3"
                    variant="flat"
                    size="small"
                    prepend-icon="mdi-checkbox-blank-off-outline"
                    class="text-none font-weight-bold text-white"
                    :disabled="deleting"
                    @click="handleUnselectUsed"
                  >
                    {{ t('components.unselectUsedBtn', { count: usedComponents.length }) }}
                  </v-btn>
                </div>
              </div>
            </div>
          </div>

          <div
            v-if="unusedCount > 0"
            class="pa-2 px-3 mb-3 rounded border border-slate-200 bg-slate-50 text-caption text-slate-700 d-flex align-center gap-2"
          >
            <v-icon size="16" color="slate-500">mdi-information-outline</v-icon>
            <span>{{ t('components.unusedComponentsSummary', { count: unusedCount }) }}</span>
          </div>

          <!-- Used Components & Their Projects -->
          <div class="text-caption font-weight-bold text-slate-700 text-uppercase tracking-wider mb-2">
            {{ t('components.usedComponentsListTitle', { count: usedComponents.length }) }}
          </div>

          <div class="d-flex flex-column gap-3">
            <div
              v-for="item in usedComponents"
              :key="item.componentId"
              class="border rounded bg-white overflow-hidden"
            >
              <!-- Component Header Row -->
              <div class="pa-2 px-3 bg-slate-50 border-b d-flex align-center justify-space-between gap-2">
                <div class="d-flex align-center gap-2 overflow-hidden">
                  <v-avatar rounded size="28" class="border bg-white flex-shrink-0">
                    <MediaImage
                      type="component"
                      :src="item.photoURL"
                      height="28px"
                      width="28px"
                    />
                  </v-avatar>
                  <span class="font-mono font-weight-bold text-body-2 text-primary text-truncate">
                    {{ item.component }}
                  </span>
                  <span v-if="item.marking" class="font-mono text-caption text-slate-500 text-truncate">
                    ({{ item.marking }})
                  </span>
                  <span v-if="item.shortDescription" class="text-caption text-slate-500 text-truncate">
                    • {{ item.shortDescription }}
                  </span>
                </div>
                <v-chip size="x-small" color="warning" variant="tonal" class="font-weight-bold flex-shrink-0">
                  {{ t('components.usedInProjectsCount', { count: item.projects.length }) }}
                </v-chip>
              </div>

              <!-- Projects List for This Component -->
              <v-table density="compact" class="bg-white projects-table">
                <tbody>
                  <tr v-for="p in item.projects" :key="`${item.componentId}-${p.id}`">
                    <td class="py-1-5" style="width: 40px;">
                      <v-avatar rounded size="26" class="border bg-slate-50">
                        <MediaImage
                          type="project"
                          :src="p.photoUrl"
                          height="26px"
                          width="26px"
                        />
                      </v-avatar>
                    </td>
                    <td class="py-1-5 font-weight-medium text-body-2 text-slate-900">
                      {{ p.projectName }}
                    </td>
                    <td class="py-1-5 text-center font-mono font-weight-bold text-caption text-slate-800" style="width: 90px;">
                      {{ t('components.requiredQtyPcs', { qty: p.requiredQuantity }) }}
                    </td>
                    <td class="py-1-5 text-caption font-mono text-slate-600">
                      {{ p.designators || '—' }}
                    </td>
                  </tr>
                </tbody>
              </v-table>
            </div>
          </div>
        </div>

        <!-- No Components Used in Projects: Clean Confirmation -->
        <div v-else class="py-4 text-center">
          <v-icon size="48" color="slate-400" class="mb-3">mdi-trash-can-outline</v-icon>
          <div class="text-subtitle-1 font-weight-bold text-slate-800">
            {{ t('components.bulkDeleteConfirmTitle') }}
          </div>
          <div class="text-body-2 text-slate-600 mt-2" style="max-width: 500px; margin: 0 auto;">
            {{ t('components.bulkDeleteConfirmBody', { count: components.length }) }}
          </div>

          <div
            v-if="components.length > 0"
            class="mt-4 pa-3 rounded border bg-slate-50 d-flex flex-wrap justify-center gap-1-5"
            style="max-height: 150px; overflow-y: auto;"
          >
            <v-chip
              v-for="c in components"
              :key="c.ID || c.id"
              size="small"
              variant="outlined"
              class="font-mono bg-white text-slate-800"
            >
              {{ c.component }}
            </v-chip>
          </div>
        </div>

        <!-- Error Message Banner -->
        <div v-if="errorMessage" class="mt-4 pa-3 rounded border border-red-300 bg-red-50 text-red-800 text-caption">
          {{ errorMessage }}
        </div>
      </v-card-text>

      <v-divider />

      <!-- Modal Footer -->
      <v-card-actions class="pa-3 px-4 bg-slate-50 d-flex align-center justify-space-between flex-shrink-0">
        <v-btn
          variant="text"
          color="slate-600"
          size="small"
          :disabled="deleting"
          @click="close"
        >
          {{ t('common.cancel') }}
        </v-btn>

        <v-btn
          color="error"
          variant="flat"
          size="small"
          class="font-weight-bold px-4"
          prepend-icon="mdi-delete"
          :loading="deleting"
          :disabled="loadingUsage || components.length === 0"
          @click="performBulkDelete"
        >
          {{
            usedComponents.length > 0
              ? t('components.bulkDeleteForceBtn', { count: components.length })
              : t('components.bulkDeleteBtn', { count: components.length })
          }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import api from '../services/api';
import MediaImage from './MediaImage.vue';

const { t } = useI18n();

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  components: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['update:modelValue', 'deleted', 'unselect-used']);

const loadingUsage = ref(false);
const deleting = ref(false);
const usedComponents = ref([]);
const usedComponentIds = ref([]);
const errorMessage = ref('');

const unusedCount = computed(() => {
  return Math.max(0, props.components.length - usedComponents.value.length);
});

const checkBulkUsage = async () => {
  const ids = props.components.map(c => c.ID || c.id).filter(Boolean);
  if (ids.length === 0) return;

  loadingUsage.value = true;
  errorMessage.value = '';
  usedComponents.value = [];
  usedComponentIds.value = [];

  try {
    const res = await api.bulkCheckComponentsUsage(ids);
    usedComponents.value = res.usedComponents || [];
    usedComponentIds.value = res.usedComponentIds || [];
  } catch (err) {
    console.error('Failed to check bulk component usage:', err);
    errorMessage.value = err.response?.data?.error || err.message;
  } finally {
    loadingUsage.value = false;
  }
};

watch(() => props.modelValue, (isOpen) => {
  if (isOpen && props.components.length > 0) {
    checkBulkUsage();
  } else {
    usedComponents.value = [];
    usedComponentIds.value = [];
    errorMessage.value = '';
    deleting.value = false;
  }
});

const close = () => {
  if (!deleting.value) {
    emit('update:modelValue', false);
  }
};

const handleUnselectUsed = () => {
  if (usedComponentIds.value.length === 0) return;
  const idsToUnselect = [...usedComponentIds.value];
  const remaining = unusedCount.value;

  emit('unselect-used', idsToUnselect);
  usedComponents.value = [];
  usedComponentIds.value = [];

  if (remaining === 0) {
    emit('update:modelValue', false);
  }
};

const performBulkDelete = async () => {
  const ids = props.components.map(c => c.ID || c.id).filter(Boolean);
  if (ids.length === 0) return;

  deleting.value = true;
  errorMessage.value = '';

  try {
    const isForced = usedComponents.value.length > 0;
    const res = await api.bulkDeleteComponents(ids, isForced);
    emit('deleted', {
      deletedIds: res.deletedIds || ids,
      deletedCount: res.deletedCount ?? ids.length
    });
    emit('update:modelValue', false);
  } catch (err) {
    console.error('Failed to bulk delete components:', err);
    errorMessage.value = err.response?.data?.message || err.response?.data?.error || err.message;
  } finally {
    deleting.value = false;
  }
};
</script>

<style scoped>
.lh-tight {
  line-height: 1.25;
}
.projects-table :deep(td) {
  vertical-align: middle;
}
</style>
