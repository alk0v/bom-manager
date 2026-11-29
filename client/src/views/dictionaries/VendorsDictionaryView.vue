<template>
  <div class="vendors-dictionary-view">
    <v-card elevation="1" class="rounded-0 border bg-white">
      <!-- Toolbar -->
      <div class="pa-4 border-b d-flex flex-wrap align-center justify-space-between gap-3 bg-slate-50">
        <div class="d-flex flex-wrap align-center gap-3 flex-grow-1 flex-sm-grow-0">
          <v-text-field
            v-model="search"
            density="compact"
            variant="outlined"
            :placeholder="t('dictionaries.searchVendors')"
            prepend-inner-icon="mdi-magnify"
            hide-details
            clearable
            rounded="lg"
            class="bg-white"
            style="min-width: 240px; max-width: 360px;"
          />
        </div>

        <div class="d-flex align-center gap-2">
          <v-chip size="small" variant="tonal" color="primary" class="font-weight-bold font-mono">
            {{ filteredVendors.length }} {{ t('dictionaries.vendorsCount', { count: filteredVendors.length }) }}
          </v-chip>

          <v-btn
            icon="mdi-refresh"
            size="small"
            variant="outlined"
            :loading="loading"
            @click="loadVendors"
            :title="t('common.refresh')"
          />

          <v-btn
            color="primary"
            variant="flat"
            size="small"
            prepend-icon="mdi-plus"
            class="font-weight-bold"
            @click="openForm()"
          >
            {{ t('dictionaries.addVendor') }}
          </v-btn>
        </div>
      </div>

      <!-- Vendors Table -->
      <v-table density="comfortable" hover class="data-table">
        <thead>
          <tr class="bg-slate-50 text-caption font-weight-bold">
            <th style="width: 70px;" class="text-center font-weight-bold">ID</th>
            <th class="text-left font-weight-bold">{{ t('dictionaries.vendorName') }}</th>
            <th class="text-left font-weight-bold">{{ t('dictionaries.vendorWebsite') }}</th>
            <th class="text-left font-weight-bold">{{ t('common.notes') }}</th>
            <th class="text-center font-weight-bold" style="width: 150px;">{{ t('dictionaries.assignedComponents') }}</th>
            <th class="text-right font-weight-bold" style="width: 120px;">{{ t('common.actions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="vendor in filteredVendors" :key="vendor.id">
            <td class="text-center font-mono text-caption text-slate-500">{{ vendor.id }}</td>
            <td>
              <div class="d-flex align-center gap-2 cursor-pointer hover-underline" @click="openForm(vendor)">
                <span class="font-weight-bold text-body-2 text-slate-900">{{ vendor.name }}</span>
              </div>
            </td>
            <td class="text-body-2 text-slate-600">
              <a
                v-if="vendor.website"
                :href="vendor.website.startsWith('http') ? vendor.website : `https://${vendor.website}`"
                target="_blank"
                rel="noopener noreferrer"
                class="text-primary text-decoration-none hover-underline"
              >
                {{ vendor.website }}
              </a>
              <span v-else>—</span>
            </td>
            <td class="text-body-2 text-slate-600">
              {{ vendor.notes || '—' }}
            </td>
            <td class="text-center font-mono text-body-2">
              <v-chip
                size="x-small"
                variant="flat"
                :color="vendor.componentCount > 0 ? 'blue-grey-50' : 'slate-100'"
                :class="vendor.componentCount > 0 ? 'text-primary font-weight-bold' : 'text-slate-600'"
              >
                {{ vendor.componentCount || 0 }}
              </v-chip>
            </td>
            <td class="text-right">
              <v-btn
                icon="mdi-pencil-outline"
                size="small"
                variant="text"
                color="slate-600"
                @click="openForm(vendor)"
                :title="t('dictionaries.editVendor')"
              />
              <v-btn
                icon="mdi-delete-outline"
                size="small"
                variant="text"
                color="error"
                @click="confirmDelete(vendor)"
                :title="t('common.delete')"
              />
            </td>
          </tr>
          <tr v-if="filteredVendors.length === 0 && !loading">
            <td colspan="6" class="text-center py-8 text-slate-500">
              <v-icon size="36" class="mb-2 text-disabled">mdi-factory</v-icon>
              <div>{{ t('dictionaries.noVendorsFound') }}</div>
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <!-- Create / Edit Vendor Dialog -->
    <v-dialog v-model="formDialog" max-width="500" persistent>
      <v-card class="rounded-lg border bg-white">
        <v-card-title class="bg-slate-50 border-b px-5 py-3 d-flex align-center justify-space-between">
          <span class="text-subtitle-1 font-weight-bold text-slate-900">
            {{ editingVendor ? t('dictionaries.editVendor') : t('dictionaries.addVendor') }}
          </span>
          <v-btn icon="mdi-close" variant="text" size="small" @click="formDialog = false" />
        </v-card-title>
        <v-card-text class="pa-5">
          <v-alert v-if="formError" type="error" variant="tonal" density="compact" class="mb-4">
            {{ formError }}
          </v-alert>
          <v-text-field
            v-model="form.name"
            :label="t('dictionaries.vendorName') + ' *'"
            variant="outlined"
            density="compact"
            rounded="lg"
            class="mb-3"
            autofocus
          />
          <v-text-field
            v-model="form.website"
            :label="t('dictionaries.vendorWebsite')"
            placeholder="https://..."
            variant="outlined"
            density="compact"
            rounded="lg"
            class="mb-3"
          />
          <v-textarea
            v-model="form.notes"
            :label="t('common.notes')"
            variant="outlined"
            density="compact"
            rounded="lg"
            rows="2"
            hide-details
          />
        </v-card-text>
        <v-card-actions class="px-5 py-3 bg-slate-50 border-t justify-end gap-2">
          <v-btn variant="text" color="slate-600" @click="formDialog = false">{{ t('common.cancel') }}</v-btn>
          <v-btn color="primary" variant="flat" :loading="saving" @click="saveVendor">
            {{ t('common.save') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Delete Confirmation Dialog -->
    <v-dialog v-model="deleteDialog" max-width="440">
      <v-card class="rounded-lg border bg-white">
        <v-card-title class="bg-slate-50 border-b px-5 py-3 text-subtitle-1 font-weight-bold text-slate-900">
          {{ t('dictionaries.deleteVendorTitle') }}
        </v-card-title>
        <v-card-text class="pa-5 text-body-2 text-slate-700">
          {{ t('dictionaries.deleteVendorConfirm', { name: deletingVendor?.name, count: deletingVendor?.componentCount || 0 }) }}
        </v-card-text>
        <v-card-actions class="px-5 py-3 bg-slate-50 border-t justify-end gap-2">
          <v-btn variant="text" color="slate-600" @click="deleteDialog = false">{{ t('common.cancel') }}</v-btn>
          <v-btn color="error" variant="flat" :loading="deleting" @click="executeDelete">
            {{ t('common.delete') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import api from '../../services/api';

const { t } = useI18n();

const vendors = ref([]);
const loading = ref(false);
const search = ref('');

const formDialog = ref(false);
const editingVendor = ref(null);
const saving = ref(false);
const formError = ref('');
const form = ref({ name: '', website: '', notes: '' });

const deleteDialog = ref(false);
const deletingVendor = ref(null);
const deleting = ref(false);

const filteredVendors = computed(() => {
  const q = (search.value || '').trim().toLowerCase();
  if (!q) return vendors.value;
  return vendors.value.filter(v =>
    (v.name || '').toLowerCase().includes(q) ||
    (v.notes || '').toLowerCase().includes(q) ||
    (v.website || '').toLowerCase().includes(q)
  );
});

const loadVendors = async () => {
  loading.value = true;
  try {
    vendors.value = await api.getVendors();
  } catch (err) {
    console.error('Failed to load vendors:', err);
  } finally {
    loading.value = false;
  }
};

const openForm = (vendor = null) => {
  editingVendor.value = vendor;
  formError.value = '';
  form.value = vendor
    ? { name: vendor.name || '', website: vendor.website || '', notes: vendor.notes || '' }
    : { name: '', website: '', notes: '' };
  formDialog.value = true;
};

const saveVendor = async () => {
  if (!form.value.name || !form.value.name.trim()) {
    formError.value = t('dictionaries.vendorNameRequired');
    return;
  }
  saving.value = true;
  formError.value = '';
  try {
    if (editingVendor.value) {
      await api.updateVendor(editingVendor.value.id, form.value);
    } else {
      await api.createVendor(form.value);
    }
    formDialog.value = false;
    await loadVendors();
  } catch (err) {
    formError.value = err.response?.data?.error || err.message;
  } finally {
    saving.value = false;
  }
};

const confirmDelete = (vendor) => {
  deletingVendor.value = vendor;
  deleteDialog.value = true;
};

const executeDelete = async () => {
  if (!deletingVendor.value) return;
  deleting.value = true;
  try {
    await api.deleteVendor(deletingVendor.value.id, true);
    deleteDialog.value = false;
    await loadVendors();
  } catch (err) {
    console.error('Failed to delete vendor:', err);
  } finally {
    deleting.value = false;
  }
};

onMounted(loadVendors);
</script>
