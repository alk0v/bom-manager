<template>
  <v-card elevation="1" class="rounded-0 border bg-white overflow-hidden project-files-card">
    <!-- Header -->
    <v-card-item class="bg-slate-50 py-3 px-5 border-b">
      <div class="d-flex flex-wrap align-center justify-space-between gap-3">
        <div class="d-flex align-center">
          <v-icon color="primary" class="me-2">mdi-paperclip</v-icon>
          <div>
            <div class="text-subtitle-1 font-weight-bold text-slate-900 d-flex align-center">
              <span>{{ t('projectFiles.title') }}</span>
              <v-chip size="x-small" color="secondary" variant="tonal" class="ms-2 font-weight-bold">
                {{ files.length }} {{ files.length === 1 ? t('projectFiles.fileOne') : t('projectFiles.fileMany') }}
              </v-chip>
            </div>
            <div class="text-caption text-disabled">
              {{ t('projectFiles.subtitle') }}
            </div>
          </div>
        </div>

        <div class="d-flex align-center gap-2">
          <v-btn
            color="primary"
            prepend-icon="mdi-upload"
            size="small"
            class="font-weight-bold"
            @click="openUploadDialog"
          >
            {{ t('projectFiles.uploadFile') }}
          </v-btn>
          <v-btn
            icon="mdi-refresh"
            size="small"
            variant="outlined"
            :loading="loading"
            :title="t('dialogs.refreshFiles')"
            @click="loadFiles"
          />
        </div>
      </div>
    </v-card-item>

    <!-- Empty State -->
    <div v-if="!loading && files.length === 0" class="pa-8 text-center bg-white">
      <v-avatar size="56" color="slate-100" class="mb-3 text-slate-400">
        <v-icon size="28">mdi-folder-upload-outline</v-icon>
      </v-avatar>
      <div class="text-subtitle-1 font-weight-medium text-slate-800 mb-1">
        {{ t('projectFiles.emptyTitle') }}
      </div>
      <div class="text-caption text-slate-500 mb-4" style="max-width: 480px; margin: 0 auto;">
        {{ t('projectFiles.emptySubtitle') }}
      </div>
      <v-btn
        color="primary"
        variant="flat"
        size="small"
        prepend-icon="mdi-upload"
        class="font-weight-bold"
        @click="openUploadDialog"
      >
        {{ t('projectFiles.uploadFirstFile') }}
      </v-btn>
    </div>

    <!-- Loading skeleton -->
    <div v-else-if="loading && files.length === 0" class="pa-4">
      <v-skeleton-loader type="table-row-divider@3" />
    </div>

    <!-- Files Table -->
    <v-table v-else density="comfortable" hover class="files-table">
      <thead>
        <tr class="bg-slate-50">
          <th class="text-left font-weight-bold">{{ t('projectFiles.colFileName') }}</th>
          <th class="text-left font-weight-bold" style="width: 140px;">{{ t('projectFiles.colType') }}</th>
          <th class="text-left font-weight-bold">{{ t('projectFiles.colDescription') }}</th>
          <th class="text-center font-weight-bold" style="width: 110px;">{{ t('projectFiles.colSize') }}</th>
          <th class="text-center font-weight-bold" style="width: 140px;">{{ t('projectFiles.colUploaded') }}</th>
          <th class="text-left font-weight-bold text-no-wrap" :style="{ width: actionsColumnWidth, minWidth: actionsColumnWidth }">{{ t('projectFiles.colActions') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="file in files" :key="file.id" class="file-row">
          <!-- File Name with Thumbnail -->
          <td>
              <span
                class="font-weight-medium file-name-text"
                :class="{ 'cursor-pointer text-primary text-decoration-underline-hover': isPreviewableFile(file), 'text-slate-900': !isPreviewableFile(file) }"
                :title="file.originalName"
                @click="isPreviewableFile(file) ? openFilePreview(file) : null"
              >
                {{ file.originalName }}
              </span>
          </td>

          <!-- File Type Badge -->
          <td>
            <v-chip
              size="small"
              :color="getTypeMeta(file.fileType).color"
              variant="tonal"
              class="font-weight-medium"
            >
              <v-icon start size="14">{{ getTypeMeta(file.fileType).icon }}</v-icon>
              {{ getTypeMeta(file.fileType).label }}
            </v-chip>
          </td>

          <!-- Description -->
          <td>
            <span v-if="file.description" class="text-body-2 text-slate-600">
              {{ file.description }}
            </span>
            <span v-else class="text-disabled text-caption">—</span>
          </td>

          <!-- Size -->
          <td class="text-center font-mono text-caption text-slate-700">
            {{ formatFileSize(file.fileSize) }}
          </td>

          <!-- Uploaded Date -->
          <td class="text-center text-caption text-slate-500">
            {{ formatDate(file.uploadedAt) }}
          </td>

          <!-- Actions -->
          <td class="text-left text-no-wrap" :style="{ width: actionsColumnWidth, minWidth: actionsColumnWidth }">
            <div class="d-inline-flex align-center" style="gap: 2px;">
              <!-- Slot 1: Preview / Open (rendered ONLY when at least one file is previewable or iBOM with URL) -->
              <template v-if="hasAnyPreviewAction">
                <v-btn
                  v-if="isPreviewableFile(file)"
                  icon="mdi-eye-outline"
                  size="small"
                  variant="text"
                  color="primary"
                  :title="getPreviewTooltip(file)"
                  @click="openFilePreview(file)"
                />
                <v-btn
                  v-else-if="file.fileType === 'ibom' && file.url"
                  :href="file.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  icon="mdi-open-in-new"
                  size="small"
                  variant="text"
                  color="success"
                  :title="t('dialogs.viewIbomTooltip')"
                />
                <v-btn
                  v-else
                  icon="mdi-eye-outline"
                  size="small"
                  variant="text"
                  disabled
                  color="slate-300"
                  class="opacity-25"
                  tabindex="-1"
                  aria-hidden="true"
                  style="pointer-events: none;"
                />
              </template>

              <!-- Slot 2: Import iBOM (rendered ONLY when at least one iBOM file exists) -->
              <template v-if="hasAnyIbomAction">
                <v-btn
                  v-if="file.fileType === 'ibom'"
                  icon="mdi-database-import-outline"
                  size="small"
                  variant="text"
                  color="primary"
                  :title="t('dialogs.importIbomTooltip')"
                  @click="$emit('import-ibom', file)"
                />
                <v-btn
                  v-else
                  icon="mdi-database-import-outline"
                  size="small"
                  variant="text"
                  disabled
                  color="slate-300"
                  class="opacity-25"
                  tabindex="-1"
                  aria-hidden="true"
                  style="pointer-events: none;"
                />
              </template>

              <!-- Slot 3: Download Button -->
              <v-btn
                :href="`/api/projects/${projectId}/files/${file.id}/download`"
                download
                icon="mdi-download"
                size="small"
                variant="text"
                color="primary"
                :title="t('dialogs.downloadFile')"
              />

              <!-- Slot 4: Edit Metadata Button -->
              <v-btn
                icon="mdi-pencil-outline"
                size="small"
                variant="text"
                color="slate-600"
                :title="t('projectFiles.editFile')"
                @click="openEditDialog(file)"
              />

              <!-- Slot 5: Delete Button -->
              <v-btn
                icon="mdi-delete-outline"
                size="small"
                variant="text"
                color="error"
                :title="t('dialogs.deleteAttachment')"
                @click="confirmDelete(file)"
              />
            </div>
          </td>
        </tr>
      </tbody>
    </v-table>

    <!-- Upload Dialog -->
    <v-dialog v-model="uploadDialog" max-width="520" persistent>
      <v-card class="rounded-0 border bg-white">
        <v-card-item class="bg-slate-50 py-3 px-5 border-b">
          <div class="d-flex align-center justify-space-between">
            <div class="d-flex align-center">
              <v-icon color="primary" class="me-2">mdi-upload</v-icon>
              <span class="text-subtitle-1 font-weight-bold text-slate-900">{{ t('projectFiles.attachModalTitle') }}</span>
            </div>
            <v-btn icon="mdi-close" variant="text" size="small" @click="closeUploadDialog" />
          </div>
        </v-card-item>

        <v-card-text class="pa-5">
          <!-- File Input -->
          <v-file-input
            v-model="uploadFile"
            :label="t('projectFiles.selectFile')"
            variant="outlined"
            density="comfortable"
            prepend-icon="mdi-paperclip"
            show-size
            class="mb-3"
            :rules="[v => !!v || t('projectFiles.pleaseSelectFile')]"
            @update:model-value="onFileSelected"
          />

          <!-- Image Upload Preview Thumbnail -->
          <div v-if="uploadFilePreviewUrl && selectedFileType === 'image'" class="mb-3 pa-3 border rounded bg-slate-50 d-flex align-center gap-3">
            <img
              :src="uploadFilePreviewUrl"
              alt="Upload preview"
              style="width: 56px; height: 56px; object-fit: cover;"
              class="border rounded bg-white shadow-sm flex-shrink-0"
            />
            <div class="overflow-hidden">
              <div class="text-caption font-weight-bold text-slate-800">{{ t('projectFiles.imagePreview') }}</div>
              <div class="text-caption text-slate-500 text-truncate font-mono">{{ uploadFileName }}</div>
            </div>
          </div>

          <!-- STL 3D Upload Preview Banner -->
          <div v-else-if="uploadFilePreviewUrl && selectedFileType === 'stl'" class="mb-3 pa-3 border rounded bg-slate-50 d-flex align-center justify-space-between gap-3">
            <div class="d-flex align-center gap-3 overflow-hidden">
              <v-avatar size="44" color="deep-orange-lighten-5" class="border flex-shrink-0">
                <v-icon color="deep-orange-darken-1" size="24">mdi-cube-outline</v-icon>
              </v-avatar>
              <div class="overflow-hidden">
                <div class="text-caption font-weight-bold text-slate-800">{{ t('projectFiles.stlPreviewReady') }}</div>
                <div class="text-caption text-slate-500 text-truncate font-mono">{{ uploadFileName }}</div>
              </div>
            </div>
            <v-btn
              size="small"
              variant="tonal"
              color="primary"
              prepend-icon="mdi-cube-scan"
              class="font-weight-bold flex-shrink-0"
              @click="openUploadStlPreview"
            >
              {{ t('projectFiles.previewBeforeUpload') }}
            </v-btn>
          </div>

          <!-- STL ZIP Archive Detected Banner -->
          <div v-else-if="uploadZipStlFiles.length > 0 && selectedFileType === 'stl'" class="mb-3 pa-3 border rounded bg-slate-50 d-flex align-center gap-3">
            <v-avatar size="44" color="deep-orange-lighten-5" class="border flex-shrink-0">
              <v-icon color="deep-orange-darken-1" size="24">mdi-folder-zip-outline</v-icon>
            </v-avatar>
            <div class="overflow-hidden">
              <div class="text-caption font-weight-bold text-slate-800">
                {{ t('projectFiles.stlZipDetected', { count: uploadZipStlFiles.length }) }}
              </div>
              <div
                class="text-caption text-slate-500 text-truncate font-mono"
                :title="uploadZipStlFiles.join(', ')"
              >
                {{ uploadZipStlFiles.join(', ') }}
              </div>
            </div>
          </div>

          <!-- Detected or Chosen File Type -->
          <v-select
            v-model="selectedFileType"
            :items="fileTypeOptions"
            item-title="label"
            item-value="value"
            :label="t('projectFiles.fileTypeCategory')"
            variant="outlined"
            density="comfortable"
            class="mb-3"
          >
            <template #item="{ props, item }">
              <v-list-item v-bind="props" :prepend-icon="item.raw.icon" />
            </template>
            <template #prepend-inner>
              <v-icon size="20" color="primary">{{ currentTypeIcon }}</v-icon>
            </template>
          </v-select>

          <!-- Description -->
          <v-text-field
            v-model="uploadDescription"
            :label="t('projectFiles.descriptionNotesOptional')"
            :placeholder="t('projectFiles.descriptionPlaceholder')"
            variant="outlined"
            density="comfortable"
            counter="500"
          />

          <!-- Helpful note -->
          <v-alert
            v-if="selectedFileType === 'ibom'"
            type="info"
            variant="tonal"
            density="compact"
            class="mt-2 text-caption"
            icon="mdi-information-outline"
          >
            {{ t('projectFiles.ibomHint') }}
          </v-alert>
          <v-alert
            v-else-if="selectedFileType === 'stl'"
            type="info"
            variant="tonal"
            density="compact"
            class="mt-2 text-caption"
            icon="mdi-cube-outline"
          >
            {{ t('projectFiles.stlHint') }}
          </v-alert>
        </v-card-text>

        <v-card-actions class="px-5 py-3 border-t bg-slate-50 d-flex justify-end gap-2">
          <v-btn variant="outlined" size="small" @click="closeUploadDialog">
            {{ t('common.cancel') }}
          </v-btn>
          <v-btn
            color="primary"
            variant="flat"
            size="small"
            class="font-weight-bold"
            prepend-icon="mdi-upload"
            :loading="uploading"
            :disabled="!uploadFile"
            @click="submitUpload"
          >
            {{ t('projectFiles.uploadFile') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Edit File Details Dialog -->
    <v-dialog v-model="editDialog" max-width="500" persistent>
      <v-card class="rounded-0 border bg-white">
        <v-card-item class="bg-slate-50 py-3 px-5 border-b">
          <div class="d-flex align-center justify-space-between">
            <div class="d-flex align-center">
              <v-icon color="primary" class="me-2">mdi-pencil-outline</v-icon>
              <span class="text-subtitle-1 font-weight-bold text-slate-900">{{ t('projectFiles.editModalTitle') }}</span>
            </div>
            <v-btn icon="mdi-close" variant="text" size="small" @click="closeEditDialog" />
          </div>
        </v-card-item>

        <v-card-text class="pa-5">
          <v-text-field
            v-model="editForm.originalName"
            :label="t('projectFiles.fileNameLabel')"
            variant="outlined"
            density="comfortable"
            counter="255"
            maxlength="255"
            class="mb-3"
            :rules="[v => !!(v && v.trim()) || t('projectFiles.fileNameRequired')]"
          />

          <v-select
            v-model="editForm.fileType"
            :items="fileTypeOptions"
            item-title="label"
            item-value="value"
            :label="t('projectFiles.fileTypeCategory')"
            variant="outlined"
            density="comfortable"
            class="mb-3"
          >
            <template #item="{ props, item }">
              <v-list-item v-bind="props" :prepend-icon="item.raw.icon" />
            </template>
            <template #prepend-inner>
              <v-icon size="20" color="primary">{{ editTypeIcon }}</v-icon>
            </template>
          </v-select>

          <v-textarea
            v-model="editForm.description"
            :label="t('projectFiles.descriptionNotesOptional')"
            :placeholder="t('projectFiles.descriptionPlaceholder')"
            variant="outlined"
            density="comfortable"
            rows="2"
            auto-grow
            counter="500"
            maxlength="500"
          />
        </v-card-text>

        <v-card-actions class="px-5 py-3 border-t bg-slate-50 d-flex justify-end gap-2">
          <v-btn variant="outlined" size="small" @click="closeEditDialog">
            {{ t('common.cancel') }}
          </v-btn>
          <v-btn
            color="primary"
            variant="flat"
            size="small"
            class="font-weight-bold"
            prepend-icon="mdi-content-save-outline"
            :loading="savingEdit"
            :disabled="!editForm.originalName || !editForm.originalName.trim()"
            @click="submitEdit"
          >
            {{ t('common.save') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Delete Confirmation Dialog -->
    <v-dialog v-model="deleteDialog" max-width="400">
      <v-card class="rounded-0 border bg-white">
        <v-card-item class="bg-slate-50 py-3 px-5 border-b">
          <div class="d-flex align-center">
            <v-icon color="error" class="me-2">mdi-alert-circle-outline</v-icon>
            <span class="text-subtitle-1 font-weight-bold text-slate-900">{{ t('projectFiles.deleteConfirmTitle') }}</span>
          </div>
        </v-card-item>
        <v-card-text class="pa-5 text-body-2 text-slate-700">
          {{ t('projectFiles.deleteConfirmMessage', { name: fileToDelete?.originalName }) }}
        </v-card-text>
        <v-card-actions class="px-5 py-3 border-t bg-slate-50 d-flex justify-end gap-2">
          <v-btn variant="outlined" size="small" @click="deleteDialog = false">{{ t('common.cancel') }}</v-btn>
          <v-btn color="error" variant="flat" size="small" class="font-weight-bold" :loading="deleting" @click="executeDelete">
            {{ t('common.delete') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Media Lightbox for Image & PDF Preview -->
    <MediaLightboxDialog
      v-model="lightbox.show"
      :src="lightbox.src"
      :title="lightbox.title"
      :type="lightbox.type"
    />

    <!-- Gerber ZIP Archive Viewer -->
    <GerberViewerDialog
      v-model="gerberViewer.show"
      :project-id="projectId"
      :file="gerberViewer.file"
    />

    <!-- 3D STL Model Viewer -->
    <StlViewerDialog
      v-model="stlViewer.show"
      :project-id="projectId"
      :file="stlViewer.file"
    />
  </v-card>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import { api } from '../services/api';
import MediaLightboxDialog from './MediaLightboxDialog.vue';
import GerberViewerDialog from './GerberViewerDialog.vue';
import StlViewerDialog from './StlViewerDialog.vue';

const { t } = useI18n();

const props = defineProps({
  projectId: {
    type: Number,
    required: true
  },
  projectName: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['import-ibom', 'files-updated']);

const files = ref([]);
const loading = ref(false);

// Lightbox state for image preview
const lightbox = reactive({
  show: false,
  src: '',
  title: '',
  type: 'attachment'
});

// Gerber viewer dialog state
const gerberViewer = reactive({
  show: false,
  file: null
});

// 3D STL viewer dialog state
const stlViewer = reactive({
  show: false,
  file: null
});

// Upload state
const uploadDialog = ref(false);
const uploadFile = ref(null);
const uploadFilePreviewUrl = ref(null);
const uploadZipStlFiles = ref([]);
const selectedFileType = ref('other');
const uploadDescription = ref('');
const uploading = ref(false);
let fileInspectToken = 0;

// Edit state
const editDialog = ref(false);
const savingEdit = ref(false);
const editForm = reactive({
  id: null,
  originalName: '',
  fileType: 'other',
  description: ''
});

// Delete state
const deleteDialog = ref(false);
const fileToDelete = ref(null);
const deleting = ref(false);

const fileTypeOptions = computed(() => [
  { value: 'image', label: t('projectFiles.typeImage'), icon: 'mdi-file-image-outline', color: 'blue-darken-2' },
  { value: 'ibom', label: t('projectFiles.typeIbom'), icon: 'mdi-chip', color: 'success' },
  { value: 'archive', label: t('projectFiles.typeArchive'), icon: 'mdi-folder-zip-outline', color: 'amber-darken-3' },
  { value: 'firmware', label: t('projectFiles.typeFirmware'), icon: 'mdi-memory', color: 'purple-darken-2' },
  { value: 'document', label: t('projectFiles.typeDocument'), icon: 'mdi-file-document-outline', color: 'info' },
  { value: 'schematic', label: t('projectFiles.typeSchematic'), icon: 'mdi-drawing-box', color: 'teal-darken-2' },
  { value: 'stl', label: t('projectFiles.typeStl'), icon: 'mdi-cube-outline', color: 'deep-orange-darken-1' },
  { value: 'other', label: t('projectFiles.typeOther'), icon: 'mdi-file-outline', color: 'slate-600' }
]);

const currentTypeIcon = computed(() => {
  const opt = fileTypeOptions.value.find(o => o.value === selectedFileType.value);
  return opt ? opt.icon : 'mdi-file-outline';
});

const editTypeIcon = computed(() => {
  const opt = fileTypeOptions.value.find(o => o.value === editForm.fileType);
  return opt ? opt.icon : 'mdi-file-outline';
});

const hasAnyPreviewAction = computed(() => {
  return files.value.some(f => isPreviewableFile(f) || (f.fileType === 'ibom' && Boolean(f.url)));
});

const hasAnyIbomAction = computed(() => {
  return files.value.some(f => f.fileType === 'ibom');
});

const actionsColumnWidth = computed(() => {
  const slots = 3 + (hasAnyPreviewAction.value ? 1 : 0) + (hasAnyIbomAction.value ? 1 : 0);
  return `${slots * 34 + 16}px`;
});

const uploadFileName = computed(() => {
  if (!uploadFile.value) return '';
  const f = Array.isArray(uploadFile.value) ? uploadFile.value[0] : uploadFile.value;
  return f?.name || '';
});

function isImageFile(file) {
  if (!file) return false;
  if (file.fileType === 'image') return true;
  const name = (file.originalName || file.fileName || '').toLowerCase();
  return ['.png', '.jpg', '.jpeg', '.svg', '.webp', '.gif', '.bmp'].some(ext => name.endsWith(ext));
}

function isPdfFile(file) {
  if (!file) return false;
  if (file.mimeType === 'application/pdf') return true;
  const name = (file.originalName || file.fileName || '').toLowerCase();
  return name.endsWith('.pdf');
}

function isGerberFile(file) {
  return Boolean(file?.isGerberZip);
}

function isStlFile(file) {
  if (!file) return false;
  if (file.isStlZip) return true;
  const name = (file.originalName || file.fileName || '').toLowerCase();
  if (name.endsWith('.stl')) return true;
  if (file.fileType === 'stl' && !name.endsWith('.zip')) return true;
  return false;
}

function isPreviewableFile(file) {
  return isImageFile(file) || isPdfFile(file) || isGerberFile(file) || isStlFile(file);
}

function getPreviewTooltip(file) {
  if (isStlFile(file)) return t('projectFiles.viewStl');
  if (isGerberFile(file)) return t('projectFiles.viewGerber');
  if (isPdfFile(file)) return t('projectFiles.viewPdf');
  return t('projectFiles.viewImage');
}

function getImageExt(filename) {
  if (!filename) return '';
  const match = filename.match(/\.([a-zA-Z0-9]+)$/);
  return match ? match[1].toUpperCase() : '';
}

function openPreviewLightbox(file) {
  if (!file) return;
  lightbox.src = file.url;
  lightbox.title = file.originalName || file.fileName;
  lightbox.type = isPdfFile(file) ? 'pdf' : 'attachment';
  lightbox.show = true;
}

function openGerberViewer(file) {
  if (!file) return;
  gerberViewer.file = file;
  gerberViewer.show = true;
}

function openStlViewer(file) {
  if (!file) return;
  stlViewer.file = file;
  stlViewer.show = true;
}

function openUploadStlPreview() {
  if (!uploadFilePreviewUrl.value) return;
  const fileObj = Array.isArray(uploadFile.value) ? uploadFile.value[0] : uploadFile.value;
  openStlViewer({
    originalName: fileObj?.name || 'model.stl',
    fileSize: fileObj?.size || 0,
    url: uploadFilePreviewUrl.value
  });
}

function openFilePreview(file) {
  if (!file) return;
  if (isStlFile(file)) {
    openStlViewer(file);
  } else if (isGerberFile(file)) {
    openGerberViewer(file);
  } else {
    openPreviewLightbox(file);
  }
}

function getTypeMeta(type) {
  const opt = fileTypeOptions.value.find(o => o.value === type);
  if (opt) return opt;
  return { label: type || t('common.other'), icon: 'mdi-file-outline', color: 'slate-600' };
}

function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function formatDate(isoString) {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch (_) {
    return isoString;
  }
}

async function loadFiles() {
  if (!props.projectId) return;
  loading.value = true;
  try {
    const data = await api.getProjectFiles(props.projectId);
    files.value = data || [];
    emit('files-updated', files.value);
  } catch (error) {
    console.error('Failed to load project files:', error);
  } finally {
    loading.value = false;
  }
}

function openUploadDialog() {
  fileInspectToken += 1;
  uploadFile.value = null;
  uploadZipStlFiles.value = [];
  if (uploadFilePreviewUrl.value) {
    URL.revokeObjectURL(uploadFilePreviewUrl.value);
    uploadFilePreviewUrl.value = null;
  }
  selectedFileType.value = 'other';
  uploadDescription.value = '';
  uploadDialog.value = true;
}

function closeUploadDialog() {
  fileInspectToken += 1;
  if (stlViewer.show && stlViewer.file?.url === uploadFilePreviewUrl.value) {
    stlViewer.show = false;
    stlViewer.file = null;
  }
  uploadDialog.value = false;
  uploadFile.value = null;
  uploadZipStlFiles.value = [];
  if (uploadFilePreviewUrl.value) {
    URL.revokeObjectURL(uploadFilePreviewUrl.value);
    uploadFilePreviewUrl.value = null;
  }
}

async function inspectLocalZipForStl(fileObj) {
  try {
    if (!fileObj || fileObj.size < 22) return [];
    const tailLen = Math.min(fileObj.size, 65557);
    const tailOffset = fileObj.size - tailLen;
    const tailBuf = await fileObj.slice(tailOffset, fileObj.size).arrayBuffer();
    const tailView = new DataView(tailBuf);

    let eocdOffset = -1;
    for (let i = tailBuf.byteLength - 22; i >= 0; i -= 1) {
      if (tailView.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset < 0) return [];

    const cdSize = tailView.getUint32(eocdOffset + 12, true);
    const cdOffset = tailView.getUint32(eocdOffset + 16, true);
    if (cdOffset === 0xffffffff || cdSize === 0xffffffff) return [];
    if (cdOffset + cdSize > fileObj.size) return [];

    const cdBuf = await fileObj.slice(cdOffset, cdOffset + cdSize).arrayBuffer();
    const cdView = new DataView(cdBuf);
    const decoder = new TextDecoder('utf-8', { fatal: false });
    const stlNames = [];
    let pos = 0;

    while (pos + 46 <= cdBuf.byteLength) {
      if (cdView.getUint32(pos, true) !== 0x02014b50) break;
      const nameLen = cdView.getUint16(pos + 28, true);
      const extraLen = cdView.getUint16(pos + 30, true);
      const commentLen = cdView.getUint16(pos + 32, true);
      const entryEnd = pos + 46 + nameLen + extraLen + commentLen;
      if (entryEnd > cdBuf.byteLength) break;

      const rawName = decoder.decode(new Uint8Array(cdBuf, pos + 46, nameLen)).replace(/\\/g, '/');
      pos = entryEnd;

      if (!rawName || rawName.endsWith('/')) continue;
      const lower = rawName.toLowerCase();
      if (lower.startsWith('__macosx/') || lower.includes('/__macosx/')) continue;

      const base = rawName.split('/').pop() || '';
      if (!base || base.startsWith('.')) continue;
      if (base.toLowerCase().endsWith('.stl')) {
        stlNames.push(base);
      }
    }

    return stlNames.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  } catch (_) {
    return [];
  }
}

async function onFileSelected(val) {
  const token = ++fileInspectToken;
  uploadZipStlFiles.value = [];

  if (!val) {
    if (uploadFilePreviewUrl.value) {
      URL.revokeObjectURL(uploadFilePreviewUrl.value);
      uploadFilePreviewUrl.value = null;
    }
    return;
  }
  const fileObj = Array.isArray(val) ? val[0] : val;
  if (!fileObj || !fileObj.name) return;

  const name = fileObj.name.toLowerCase();
  const imgExts = ['.png', '.jpg', '.jpeg', '.svg', '.webp', '.gif', '.bmp'];

  if (imgExts.some(ext => name.endsWith(ext))) {
    selectedFileType.value = 'image';
    if (uploadFilePreviewUrl.value) {
      URL.revokeObjectURL(uploadFilePreviewUrl.value);
    }
    uploadFilePreviewUrl.value = URL.createObjectURL(fileObj);
  } else if (name.endsWith('.stl')) {
    selectedFileType.value = 'stl';
    if (uploadFilePreviewUrl.value) {
      URL.revokeObjectURL(uploadFilePreviewUrl.value);
    }
    uploadFilePreviewUrl.value = URL.createObjectURL(fileObj);
  } else if (name.includes('ibom') || (name.endsWith('.html') && name.includes('bom'))) {
    selectedFileType.value = 'ibom';
    if (uploadFilePreviewUrl.value) {
      URL.revokeObjectURL(uploadFilePreviewUrl.value);
      uploadFilePreviewUrl.value = null;
    }
  } else if (name.endsWith('.zip')) {
    selectedFileType.value = 'archive';
    if (uploadFilePreviewUrl.value) {
      URL.revokeObjectURL(uploadFilePreviewUrl.value);
      uploadFilePreviewUrl.value = null;
    }
    const detectedStls = await inspectLocalZipForStl(fileObj);
    if (token !== fileInspectToken) return;
    if (detectedStls.length > 0) {
      selectedFileType.value = 'stl';
      uploadZipStlFiles.value = detectedStls;
    }
  } else if (name.endsWith('.7z') || name.endsWith('.tar') || name.endsWith('.gz')) {
    selectedFileType.value = 'archive';
    if (uploadFilePreviewUrl.value) {
      URL.revokeObjectURL(uploadFilePreviewUrl.value);
      uploadFilePreviewUrl.value = null;
    }
  } else if (name.endsWith('.bin') || name.endsWith('.hex') || name.endsWith('.rom') || name.endsWith('.elf')) {
    selectedFileType.value = 'firmware';
    if (uploadFilePreviewUrl.value) {
      URL.revokeObjectURL(uploadFilePreviewUrl.value);
      uploadFilePreviewUrl.value = null;
    }
  } else if (name.endsWith('.pdf')) {
    selectedFileType.value = 'document';
    if (uploadFilePreviewUrl.value) {
      URL.revokeObjectURL(uploadFilePreviewUrl.value);
      uploadFilePreviewUrl.value = null;
    }
  } else if (name.endsWith('.kicad_pcb') || name.endsWith('.kicad_sch') || name.endsWith('.sch') || name.endsWith('.brd')) {
    selectedFileType.value = 'schematic';
    if (uploadFilePreviewUrl.value) {
      URL.revokeObjectURL(uploadFilePreviewUrl.value);
      uploadFilePreviewUrl.value = null;
    }
  } else if (name.endsWith('.html') || name.endsWith('.htm')) {
    selectedFileType.value = 'ibom';
    if (uploadFilePreviewUrl.value) {
      URL.revokeObjectURL(uploadFilePreviewUrl.value);
      uploadFilePreviewUrl.value = null;
    }
  } else {
    selectedFileType.value = 'other';
    if (uploadFilePreviewUrl.value) {
      URL.revokeObjectURL(uploadFilePreviewUrl.value);
      uploadFilePreviewUrl.value = null;
    }
  }
}

async function submitUpload() {
  if (!uploadFile.value || !props.projectId) return;

  const fileObj = Array.isArray(uploadFile.value) ? uploadFile.value[0] : uploadFile.value;
  if (!fileObj) return;

  uploading.value = true;
  try {
    const formData = new FormData();
    formData.append('file', fileObj);
    formData.append('fileType', selectedFileType.value);
    formData.append('description', uploadDescription.value);

    await api.uploadProjectFile(props.projectId, formData);
    closeUploadDialog();
    await loadFiles();
  } catch (error) {
    console.error('File upload failed:', error);
    alert(error.response?.data?.error || error.message || 'File upload failed');
  } finally {
    uploading.value = false;
  }
}

function openEditDialog(file) {
  if (!file) return;
  editForm.id = file.id;
  editForm.originalName = file.originalName || file.fileName || '';
  editForm.fileType = file.fileType || 'other';
  editForm.description = file.description || '';
  editDialog.value = true;
}

function closeEditDialog() {
  editDialog.value = false;
  editForm.id = null;
  editForm.originalName = '';
  editForm.fileType = 'other';
  editForm.description = '';
}

async function submitEdit() {
  if (!editForm.id || !props.projectId) return;
  const trimmedName = (editForm.originalName || '').trim();
  if (!trimmedName) return;

  savingEdit.value = true;
  try {
    await api.updateProjectFile(props.projectId, editForm.id, {
      originalName: trimmedName,
      fileType: editForm.fileType,
      description: (editForm.description || '').trim()
    });
    closeEditDialog();
    await loadFiles();
  } catch (error) {
    console.error('Failed to update file:', error);
    alert(error.response?.data?.error || error.message || 'Failed to update file');
  } finally {
    savingEdit.value = false;
  }
}

function confirmDelete(file) {
  fileToDelete.value = file;
  deleteDialog.value = true;
}

async function executeDelete() {
  if (!fileToDelete.value || !props.projectId) return;
  deleting.value = true;
  try {
    await api.deleteProjectFile(props.projectId, fileToDelete.value.id);
    deleteDialog.value = false;
    fileToDelete.value = null;
    await loadFiles();
  } catch (error) {
    console.error('Failed to delete file:', error);
    alert(error.response?.data?.error || error.message || 'Failed to delete file');
  } finally {
    deleting.value = false;
  }
}

defineExpose({
  loadFiles,
  files
});

onMounted(() => {
  loadFiles();
});

onBeforeUnmount(() => {
  if (uploadFilePreviewUrl.value) {
    URL.revokeObjectURL(uploadFilePreviewUrl.value);
    uploadFilePreviewUrl.value = null;
  }
});
</script>

<style scoped>
.file-name-text {
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.text-decoration-underline-hover:hover {
  text-decoration: underline;
}

.image-thumb-hover {
  transition: transform 0.15s ease-in-out, box-shadow 0.15s ease-in-out;
}

.image-thumb-hover:hover {
  transform: scale(1.08);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.files-table :deep(tr:hover) {
  background-color: #f8fafc !important;
}
</style>

