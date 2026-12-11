<template>
  <div class="components-catalog-header">
    <!-- Tier 1: Primary Command & View Bar -->
    <div class="px-4 py-2 bg-white border-b">
      <div class="d-flex align-center justify-space-between flex-wrap gap-2 toolbar-row">
        <!-- Left Cluster: Search, Filters Toggle, Reset -->
        <div class="d-flex align-center gap-2 flex-grow-1 flex-wrap left-cluster">
          <v-text-field
            :model-value="search"
            prepend-inner-icon="mdi-magnify"
            :placeholder="t('components.searchPlaceholder')"
            density="compact"
            variant="outlined"
            bg-color="white"
            hide-details
            clearable
            rounded="lg"
            class="catalog-field search-field"
            @update:model-value="onSearchInput"
          />

          <v-btn
            variant="outlined"
            rounded="lg"
            height="36"
            class="filters-toggle-btn text-none px-3"
            :class="{
              'filters-toggle-btn--active': filtersExpanded || panelFilterCount > 0
            }"
            @click="toggleFiltersExpanded"
          >
            <v-icon size="17" class="me-1-5" :color="panelFilterCount > 0 ? 'primary' : 'slate-600'">
              mdi-filter-variant
            </v-icon>
            <span class="text-body-2 font-weight-medium">{{ t('components.filters') }}</span>
            <v-chip
              v-if="panelFilterCount > 0"
              size="x-small"
              color="primary"
              variant="flat"
              class="ms-2 font-weight-bold px-1-5"
            >
              {{ panelFilterCount }}
            </v-chip>
            <v-icon size="16" class="ms-1 text-slate-500">
              {{ filtersExpanded ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
            </v-icon>
          </v-btn>

          <v-btn
            v-if="activeFilterCount > 0"
            size="small"
            variant="text"
            color="error"
            height="36"
            prepend-icon="mdi-filter-off-outline"
            class="text-none font-weight-medium px-2"
            @click="emit('reset-filters')"
          >
            {{ t('common.reset') }}
          </v-btn>
        </div>

        <!-- Right Cluster: Selection Pill, View Controls, Context Menu, New Component -->
        <div class="d-flex align-center gap-2 flex-shrink-0 flex-wrap right-cluster">
          <v-chip
            v-if="selectedCount > 0"
            color="primary"
            variant="tonal"
            size="small"
            closable
            class="font-weight-bold"
            @click:close="emit('clear-selection')"
          >
            {{ t('components.selectedCount', { count: selectedCount }) }}
          </v-chip>

          <!-- Template Switcher (Table Mode) -->
          <template v-if="viewMode === 'table'">
            <v-select
              :model-value="selectedTemplateId"
              :items="templateSelectItems"
              item-title="title"
              item-value="value"
              :title="t('componentsTable.templateLabel')"
              prepend-inner-icon="mdi-table-eye"
              density="compact"
              variant="outlined"
              bg-color="white"
              hide-details
              rounded="lg"
              class="catalog-field template-select"
              @update:model-value="onTemplateSelect"
            >
              <template #append-item>
                <v-divider class="my-1" />
                <v-list-item
                  prepend-icon="mdi-table-cog"
                  :title="t('componentsTable.manageTemplates')"
                  density="compact"
                  class="text-primary font-weight-medium"
                  @click="emit('manage-templates')"
                />
              </template>
            </v-select>

            <!-- Row Actions Mode Toggle -->
            <v-btn-toggle
              :model-value="actionsMode"
              mandatory
              density="compact"
              variant="outlined"
              color="primary"
              rounded="lg"
              class="catalog-toggle bg-white"
              @update:model-value="emit('update:actionsMode', $event)"
            >
              <v-btn value="inline" size="small" :title="t('componentsTable.actionsInlineTooltip')">
                <v-icon size="16">mdi-view-sequential-outline</v-icon>
              </v-btn>
              <v-btn value="compact" size="small" :title="t('componentsTable.actionsCompactTooltip')">
                <v-icon size="16">mdi-dots-vertical-circle-outline</v-icon>
              </v-btn>
            </v-btn-toggle>
          </template>

          <!-- View Mode Toggle: Table or Gallery -->
          <v-btn-toggle
            :model-value="viewMode"
            mandatory
            density="compact"
            variant="outlined"
            color="primary"
            rounded="lg"
            class="catalog-toggle bg-white"
            @update:model-value="emit('update:viewMode', $event)"
          >
            <v-btn value="table" size="small" :title="t('components.tableView')">
              <v-icon size="16">mdi-table</v-icon>
            </v-btn>
            <v-btn value="gallery" size="small" :title="t('components.galleryView')">
              <v-icon size="16">mdi-view-grid</v-icon>
            </v-btn>
          </v-btn-toggle>

          <v-divider vertical class="my-1 mx-0-5 d-none d-sm-block toolbar-divider" />

          <!-- Refresh -->
          <v-btn
            variant="outlined"
            rounded="lg"
            class="toolbar-icon-btn"
            :loading="loading"
            :title="t('components.refreshTooltip')"
            @click="emit('refresh')"
          >
            <v-icon size="18">mdi-refresh</v-icon>
          </v-btn>

          <!-- Context Menu: Import, Import CSV, Print Labels, Export, Bulk Edit -->
          <v-menu location="bottom end" offset="6">
            <template #activator="{ props: menuProps }">
              <v-btn
                v-bind="menuProps"
                variant="outlined"
                rounded="lg"
                class="toolbar-icon-btn"
                :class="{ 'toolbar-icon-btn--active': selectedCount > 0 }"
                :title="t('components.moreActions')"
              >
                <v-badge
                  v-if="selectedCount > 0"
                  dot
                  color="primary"
                  offset-x="-2"
                  offset-y="-2"
                >
                  <v-icon size="18" color="primary">mdi-dots-vertical</v-icon>
                </v-badge>
                <v-icon v-else size="18">mdi-dots-vertical</v-icon>
              </v-btn>
            </template>

            <v-list density="compact" min-width="240" class="py-1 border rounded-lg elevation-3 bg-white">
              <template v-if="selectedCount > 0">
                <v-list-subheader class="text-caption font-weight-bold text-primary text-uppercase">
                  {{ t('components.selectedActionsHeader', { count: selectedCount }) }}
                </v-list-subheader>

                <v-list-item
                  @click="emit('bulk-edit')"
                >
                  <template #prepend>
                    <v-icon size="18" color="primary" class="me-3">mdi-table-edit</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2 font-weight-medium text-slate-900">
                    {{ t('components.bulkEdit') }}
                  </v-list-item-title>
                  <template #append>
                    <v-chip size="x-small" color="primary" variant="tonal" class="font-weight-bold">
                      {{ selectedCount }}
                    </v-chip>
                  </template>
                </v-list-item>

                <v-list-item
                  :disabled="exporting"
                  @click="emit('export')"
                >
                  <template #prepend>
                    <v-icon size="18" color="slate-700" class="me-3">mdi-export</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2 font-weight-medium text-slate-800">
                    {{ t('components.exportSelected', { count: selectedCount }) }}
                  </v-list-item-title>
                </v-list-item>

                <v-list-item @click="emit('print-labels')">
                  <template #prepend>
                    <v-icon size="18" color="slate-700" class="me-3">mdi-printer-outline</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2 font-weight-medium text-slate-800">
                    {{ t('components.printSelectedLabels', { count: selectedCount }) }}
                  </v-list-item-title>
                </v-list-item>

                <v-list-item @click="emit('bulk-delete')">
                  <template #prepend>
                    <v-icon size="18" color="error" class="me-3">mdi-delete-outline</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2 font-weight-medium text-error">
                    {{ t('components.bulkDelete') }}
                  </v-list-item-title>
                  <template #append>
                    <v-chip size="x-small" color="error" variant="tonal" class="font-weight-bold">
                      {{ selectedCount }}
                    </v-chip>
                  </template>
                </v-list-item>

                <v-list-item @click="emit('clear-selection')">
                  <template #prepend>
                    <v-icon size="18" color="slate-500" class="me-3">mdi-close-circle-outline</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2 text-slate-700">
                    {{ t('components.deselectAll') }}
                  </v-list-item-title>
                </v-list-item>

                <v-divider class="my-1" />

                <v-list-subheader class="text-caption font-weight-bold text-slate-500 text-uppercase">
                  {{ t('components.catalogActionsHeader') }}
                </v-list-subheader>

                <v-list-item @click="emit('import-package')">
                  <template #prepend>
                    <v-icon size="18" color="slate-700" class="me-3">mdi-import</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2 font-weight-medium text-slate-800">
                    {{ t('components.importPackage') }}
                  </v-list-item-title>
                </v-list-item>

                <v-list-item @click="emit('import-csv')">
                  <template #prepend>
                    <v-icon size="18" color="slate-700" class="me-3">mdi-file-delimited-outline</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2 font-weight-medium text-slate-800">
                    {{ t('components.importCsv') }}
                  </v-list-item-title>
                </v-list-item>
              </template>

              <template v-else>
                <v-list-item @click="emit('import-package')">
                  <template #prepend>
                    <v-icon size="18" color="slate-700" class="me-3">mdi-import</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2 font-weight-medium text-slate-800">
                    {{ t('components.importPackage') }}
                  </v-list-item-title>
                </v-list-item>

                <v-list-item @click="emit('import-csv')">
                  <template #prepend>
                    <v-icon size="18" color="slate-700" class="me-3">mdi-file-delimited-outline</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2 font-weight-medium text-slate-800">
                    {{ t('components.importCsv') }}
                  </v-list-item-title>
                </v-list-item>

                <v-divider class="my-1" />

                <v-list-item
                  :disabled="componentsCount === 0 || exporting"
                  @click="emit('export')"
                >
                  <template #prepend>
                    <v-icon size="18" color="slate-700" class="me-3">mdi-export</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2 font-weight-medium text-slate-800">
                    {{ t('components.exportAll') }}
                  </v-list-item-title>
                </v-list-item>

                <v-list-item
                  :disabled="componentsCount === 0"
                  @click="emit('print-labels')"
                >
                  <template #prepend>
                    <v-icon size="18" color="slate-700" class="me-3">mdi-printer-outline</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2 font-weight-medium text-slate-800">
                    {{ t('components.printLabels') }}
                  </v-list-item-title>
                </v-list-item>

                <v-divider class="my-1" />

                <v-list-item disabled>
                  <template #prepend>
                    <v-icon size="18" color="slate-400" class="me-3">mdi-table-edit</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2 text-slate-500">
                    {{ t('components.bulkEdit') }}
                  </v-list-item-title>
                  <v-list-item-subtitle class="text-caption text-slate-400">
                    {{ t('components.selectRowsHint') }}
                  </v-list-item-subtitle>
                </v-list-item>
              </template>
            </v-list>
          </v-menu>

          <!-- Primary CTA -->
          <v-btn
            color="primary"
            variant="flat"
            rounded="lg"
            height="36"
            prepend-icon="mdi-plus"
            class="font-weight-bold px-3 text-none"
            @click="emit('create-component')"
          >
            {{ t('components.newComponent') }}
          </v-btn>
        </div>
      </div>
    </div>

    <!-- Collapsed Active Filter Summary Strip -->
    <div
      v-if="!filtersExpanded && panelFilterCount > 0"
      class="px-4 py-2 bg-slate-50 border-b d-flex align-center flex-wrap gap-1-5"
    >
      <v-chip
        v-for="cat in selectedCategoryChips"
        :key="`cat-${cat.id}`"
        size="small"
        variant="tonal"
        color="primary"
        closable
        class="font-weight-medium"
        @click:close="removeCategoryChip(cat.id)"
      >
        {{ t('common.category') }}: {{ cat.label }}
      </v-chip>

      <v-chip
        v-for="pkg in selectedPackageChips"
        :key="`pkg-${pkg.id}`"
        size="small"
        variant="tonal"
        color="primary"
        closable
        class="font-weight-medium"
        @click:close="removePackageChip(pkg.id)"
      >
        {{ t('common.package') }}: {{ pkg.label }}
      </v-chip>

      <v-chip
        v-if="packageMountType !== 'all'"
        size="small"
        variant="tonal"
        color="primary"
        closable
        class="font-weight-medium"
        @click:close="clearMountTypeChip"
      >
        {{ t('components.mountTypeLabel') }}: {{ packageMountType.toUpperCase() }}
      </v-chip>

      <v-chip
        v-if="selectedProjectLabel"
        size="small"
        variant="tonal"
        color="primary"
        closable
        class="font-weight-medium"
        @click:close="clearProjectChip"
      >
        {{ t('nav.projects') }}: {{ selectedProjectLabel }}
      </v-chip>

      <v-chip
        v-if="stockStatusLabel"
        size="small"
        variant="tonal"
        color="primary"
        closable
        class="font-weight-medium"
        @click:close="clearStockChip"
      >
        {{ t('components.stockFilter') }}: {{ stockStatusLabel }}
      </v-chip>

      <v-chip
        v-if="pinsSummaryLabel"
        size="small"
        variant="tonal"
        color="primary"
        closable
        class="font-weight-medium"
        @click:close="clearPinsRange"
      >
        {{ t('componentsTable.colPins') }}: {{ pinsSummaryLabel }}
      </v-chip>

      <v-chip
        v-if="activeSpecFilterCount > 0"
        size="small"
        variant="tonal"
        color="primary"
        closable
        class="font-weight-medium"
        @click:close="emit('reset-spec-filters')"
      >
        {{ t('components.advancedSpecsFilter') }}: {{ t('components.specsActiveBadge', { count: activeSpecFilterCount }) }}
      </v-chip>

      <v-btn
        size="x-small"
        variant="text"
        color="error"
        class="text-none font-weight-bold ms-1"
        @click="emit('reset-filters')"
      >
        {{ t('components.clearAllFilters') }}
      </v-btn>
    </div>

    <!-- Tier 2: Collapsible Structured Filter Strip -->
    <v-expand-transition>
      <div v-show="filtersExpanded" class="px-4 py-3 bg-slate-50 border-b">
        <div class="filters-grid">
          <!-- Category -->
          <div class="filter-col">
            <div class="filter-field-label">{{ t('common.category') }}</div>
            <CategorySelect
              :model-value="selectedCategories"
              :categories="categories"
              multiple
              :placeholder="t('components.allCategories')"
              density="compact"
              variant="outlined"
              hide-details
              clearable
              rounded="lg"
              class="catalog-category-select"
              @update:model-value="onCategoriesChange"
            />
          </div>

          <!-- Package + Mount Type -->
          <div class="filter-col filter-col-package">
            <div class="filter-field-label">{{ t('common.package') }}</div>
            <div class="d-flex align-center gap-2">
              <v-autocomplete
                :model-value="selectedPackages"
                :items="filteredPackages"
                item-title="package"
                item-value="ID"
                :placeholder="t('components.allPackages')"
                density="compact"
                variant="outlined"
                bg-color="white"
                hide-details
                clearable
                multiple
                chips
                closable-chips
                rounded="lg"
                class="catalog-field flex-grow-1"
                @update:model-value="onPackagesChange"
              >
                <template #chip="{ props: chipProps, item }">
                  <v-chip
                    v-bind="chipProps"
                    size="x-small"
                    variant="tonal"
                    color="primary"
                    class="font-weight-medium"
                  >
                    {{ item.title }}
                  </v-chip>
                </template>
                <template #item="{ props: itemProps, item }">
                  <v-list-item v-bind="itemProps" :title="item.raw.package">
                    <template #append>
                      <v-chip
                        size="x-small"
                        :color="item.raw.isSmd === 1 ? 'teal-darken-1' : (item.raw.isSmd === 2 ? 'blue-grey-darken-1' : 'indigo-darken-1')"
                        variant="flat"
                        class="ms-2 font-weight-bold"
                      >
                        {{ item.raw.isSmd === 1 ? 'SMD' : (item.raw.isSmd === 2 ? 'MECH' : 'THT') }}
                      </v-chip>
                    </template>
                  </v-list-item>
                </template>
              </v-autocomplete>

              <v-btn-toggle
                :model-value="packageMountType"
                mandatory
                density="compact"
                variant="outlined"
                rounded="lg"
                color="primary"
                class="catalog-toggle bg-white flex-shrink-0"
                @update:model-value="onMountChange"
              >
                <v-btn value="all" size="small" class="px-2 text-caption">{{ t('components.mountAll') }}</v-btn>
                <v-btn value="smd" size="small" class="px-2 text-caption">SMD</v-btn>
                <v-btn value="tht" size="small" class="px-2 text-caption">THT</v-btn>
                <v-btn value="mech" size="small" class="px-2 text-caption">MECH</v-btn>
              </v-btn-toggle>
            </div>
          </div>

          <!-- Project -->
          <div class="filter-col">
            <div class="filter-field-label">{{ t('nav.projects') }}</div>
            <v-autocomplete
              :model-value="selectedProject"
              :items="projects"
              item-title="projectName"
              item-value="id"
              :placeholder="t('common.all')"
              density="compact"
              variant="outlined"
              bg-color="white"
              hide-details
              clearable
              rounded="lg"
              class="catalog-field"
              @update:model-value="onProjectChange"
            />
          </div>

          <!-- Stock -->
          <div class="filter-col">
            <div class="filter-field-label">{{ t('components.stockFilter') }}</div>
            <v-select
              :model-value="stockStatus"
              :items="stockStatusOptions"
              item-title="title"
              item-value="value"
              :placeholder="t('common.all')"
              density="compact"
              variant="outlined"
              bg-color="white"
              hide-details
              clearable
              rounded="lg"
              class="catalog-field"
              @update:model-value="onStockChange"
            >
              <template #selection="{ item }">
                <div v-if="item?.raw" class="d-flex align-center gap-1 text-truncate">
                  <v-icon size="14" :color="item.raw.color" class="me-1">{{ item.raw.icon }}</v-icon>
                  <span class="text-body-2 text-truncate">{{ item.raw.title }}</span>
                </div>
              </template>
              <template #item="{ props: itemProps, item }">
                <v-list-item v-bind="itemProps" :title="item.raw.title">
                  <template #prepend>
                    <v-icon size="16" :color="item.raw.color" class="me-2">{{ item.raw.icon }}</v-icon>
                  </template>
                </v-list-item>
              </template>
            </v-select>
          </div>

          <!-- Pins Range -->
          <div class="filter-col">
            <div class="filter-field-label">{{ t('componentsTable.colPins') }}</div>
            <div class="range-input-group">
              <input
                :value="minPins ?? ''"
                type="number"
                min="0"
                :placeholder="t('components.specMin')"
                class="range-input font-mono"
                @input="onPinInput('min', $event.target.value)"
              />
              <span class="range-separator">–</span>
              <input
                :value="maxPins ?? ''"
                type="number"
                min="0"
                :placeholder="t('components.specMax')"
                class="range-input font-mono"
                @input="onPinInput('max', $event.target.value)"
              />
              <button
                v-if="hasPinsValue"
                type="button"
                class="range-clear-btn"
                :title="t('common.reset')"
                @click="clearPinsRange"
              >
                <v-icon size="14">mdi-close</v-icon>
              </button>
            </div>
          </div>
        </div>

        <!-- Tier 3: Contextual Category Specifications Strip -->
        <v-expand-transition>
          <div v-if="activeCategoryFields.length > 0" class="specs-section mt-3 pt-3 border-t border-slate-200">
            <div class="d-flex align-center justify-space-between flex-wrap gap-2 mb-2">
              <div class="d-flex align-center gap-2">
                <v-icon size="15" color="primary">mdi-tune-vertical</v-icon>
                <span class="text-caption font-weight-bold text-slate-800 text-uppercase tracking-wider">
                  {{ t('components.advancedSpecsFilter') }}
                </span>
                <v-chip size="x-small" color="primary" variant="tonal" class="font-weight-bold">
                  {{ activeCategoryName }}
                </v-chip>
                <v-chip
                  v-if="activeSpecFilterCount > 0"
                  size="x-small"
                  color="primary"
                  variant="flat"
                  class="font-weight-bold"
                >
                  {{ t('components.specsActiveBadge', { count: activeSpecFilterCount }) }}
                </v-chip>
              </div>

              <v-btn
                v-if="hasActiveSpecFilters"
                size="x-small"
                variant="text"
                color="error"
                prepend-icon="mdi-filter-off-outline"
                class="text-none font-weight-bold"
                @click="emit('reset-spec-filters')"
              >
                {{ t('common.reset') }}
              </v-btn>
            </div>

            <div class="specs-grid">
              <div
                v-for="field in activeCategoryFields"
                :key="field.id"
                class="spec-field-col"
              >
                <div class="filter-field-label">
                  {{ field.fieldLabel }}
                  <span v-if="field.unit" class="text-slate-400 font-weight-medium">({{ field.unit }})</span>
                </div>

                <!-- Number Range -->
                <div v-if="field.fieldType === 'number'" class="range-input-group font-mono">
                  <input
                    :value="getCustomFilterVal(field.id, 'min')"
                    type="number"
                    step="any"
                    :placeholder="t('components.specMin')"
                    class="range-input font-mono"
                    @input="onCustomNumberInput(field.id, 'min', $event.target.value)"
                  />
                  <span class="range-separator">–</span>
                  <input
                    :value="getCustomFilterVal(field.id, 'max')"
                    type="number"
                    step="any"
                    :placeholder="t('components.specMax')"
                    class="range-input font-mono"
                    @input="onCustomNumberInput(field.id, 'max', $event.target.value)"
                  />
                  <button
                    v-if="hasCustomNumberValue(field.id)"
                    type="button"
                    class="range-clear-btn"
                    :title="t('common.reset')"
                    @click="clearCustomNumberRange(field.id)"
                  >
                    <v-icon size="14">mdi-close</v-icon>
                  </button>
                </div>

                <!-- Select -->
                <v-select
                  v-else-if="field.fieldType === 'select'"
                  :model-value="getCustomFilterVal(field.id, 'value') || null"
                  :items="parseFieldOptions(field.options)"
                  :placeholder="t('common.all')"
                  density="compact"
                  variant="outlined"
                  bg-color="white"
                  hide-details
                  clearable
                  rounded="lg"
                  class="catalog-field"
                  @update:model-value="onCustomSelectChange(field.id, $event)"
                />

                <!-- Text -->
                <v-text-field
                  v-else
                  :model-value="getCustomFilterVal(field.id, 'value')"
                  :placeholder="t('components.specExact')"
                  density="compact"
                  variant="outlined"
                  bg-color="white"
                  hide-details
                  clearable
                  rounded="lg"
                  class="catalog-field"
                  @update:model-value="onCustomTextInput(field.id, $event)"
                />
              </div>
            </div>
          </div>
        </v-expand-transition>
      </div>
    </v-expand-transition>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CategorySelect from './CategorySelect.vue';

const STORAGE_KEY_FILTERS_EXPANDED = 'bom_components_filters_expanded';

const props = defineProps({
  search: { type: String, default: '' },
  selectedCategories: { type: Array, default: () => [] },
  selectedPackages: { type: Array, default: () => [] },
  packageMountType: { type: String, default: 'all' },
  selectedProject: { type: [Number, String, null], default: null },
  stockStatus: { type: String, default: '' },
  minPins: { type: [Number, String, null], default: null },
  maxPins: { type: [Number, String, null], default: null },
  customFilters: { type: Object, default: () => ({}) },
  activeCategoryFields: { type: Array, default: () => [] },
  activeCategoryName: { type: String, default: '' },
  hasActiveSpecFilters: { type: Boolean, default: false },
  activeSpecFilterCount: { type: Number, default: 0 },
  activeFilterCount: { type: Number, default: 0 },
  categories: { type: Array, default: () => [] },
  filteredPackages: { type: Array, default: () => [] },
  allPackages: { type: Array, default: () => [] },
  projects: { type: Array, default: () => [] },
  stockStatusOptions: { type: Array, default: () => [] },
  viewMode: { type: String, default: 'table' },
  selectedTemplateId: { type: [Number, String], default: '__builtin__' },
  templateSelectItems: { type: Array, default: () => [] },
  actionsMode: { type: String, default: 'inline' },
  loading: { type: Boolean, default: false },
  exporting: { type: Boolean, default: false },
  selectedCount: { type: Number, default: 0 },
  componentsCount: { type: Number, default: 0 }
});

const emit = defineEmits([
  'update:search',
  'update:selectedCategories',
  'update:selectedPackages',
  'update:packageMountType',
  'update:selectedProject',
  'update:stockStatus',
  'update:minPins',
  'update:maxPins',
  'update:viewMode',
  'update:selectedTemplateId',
  'update:actionsMode',
  'update-custom-filter',
  'debounce-fetch',
  'filter-change',
  'mount-type-change',
  'reset-filters',
  'reset-spec-filters',
  'manual-template-change',
  'manage-templates',
  'refresh',
  'import-package',
  'import-csv',
  'export',
  'print-labels',
  'bulk-edit',
  'bulk-delete',
  'clear-selection',
  'create-component'
]);

const { t } = useI18n();

const filtersExpanded = ref(localStorage.getItem(STORAGE_KEY_FILTERS_EXPANDED) !== 'false');

const toggleFiltersExpanded = () => {
  filtersExpanded.value = !filtersExpanded.value;
  localStorage.setItem(STORAGE_KEY_FILTERS_EXPANDED, String(filtersExpanded.value));
};

const isNumberPresent = (val) => val !== null && val !== undefined && val !== '';

const hasPinsValue = computed(() => isNumberPresent(props.minPins) || isNumberPresent(props.maxPins));

const panelFilterCount = computed(() => {
  let count = 0;
  if (props.selectedCategories && props.selectedCategories.length > 0) count++;
  if (props.selectedPackages && props.selectedPackages.length > 0) count++;
  if (props.packageMountType !== 'all') count++;
  if (props.selectedProject !== null && props.selectedProject !== undefined && props.selectedProject !== '') count++;
  if (props.stockStatus) count++;
  if (isNumberPresent(props.minPins)) count++;
  if (isNumberPresent(props.maxPins)) count++;
  if (props.hasActiveSpecFilters) count++;
  return count;
});

const selectedCategoryChips = computed(() => {
  return (props.selectedCategories || []).map((id) => {
    const found = props.categories.find(c => Number(c.ID) === Number(id));
    return { id, label: found ? found.category : `#${id}` };
  });
});

const selectedPackageChips = computed(() => {
  const pkgSource = props.allPackages.length > 0 ? props.allPackages : props.filteredPackages;
  return (props.selectedPackages || []).map((id) => {
    const found = pkgSource.find(p => Number(p.ID) === Number(id));
    return { id, label: found ? found.package : `#${id}` };
  });
});

const selectedProjectLabel = computed(() => {
  if (props.selectedProject === null || props.selectedProject === undefined || props.selectedProject === '') {
    return '';
  }
  const found = props.projects.find(p => Number(p.id) === Number(props.selectedProject));
  return found ? found.projectName : `#${props.selectedProject}`;
});

const stockStatusLabel = computed(() => {
  if (!props.stockStatus) return '';
  const found = props.stockStatusOptions.find(o => o.value === props.stockStatus);
  return found ? found.title : props.stockStatus;
});

const pinsSummaryLabel = computed(() => {
  const hasMin = isNumberPresent(props.minPins);
  const hasMax = isNumberPresent(props.maxPins);
  if (!hasMin && !hasMax) return '';
  if (hasMin && hasMax) return `${props.minPins} – ${props.maxPins}`;
  if (hasMin) return `≥ ${props.minPins}`;
  return `≤ ${props.maxPins}`;
});

const onSearchInput = (val) => {
  emit('update:search', val ?? '');
  emit('debounce-fetch');
};

const onTemplateSelect = (val) => {
  emit('update:selectedTemplateId', val);
  emit('manual-template-change', val);
};

const onCategoriesChange = (val) => {
  emit('update:selectedCategories', val || []);
  emit('filter-change');
};

const onPackagesChange = (val) => {
  emit('update:selectedPackages', val || []);
  emit('filter-change');
};

const onMountChange = (val) => {
  emit('update:packageMountType', val);
  emit('mount-type-change');
};

const onProjectChange = (val) => {
  emit('update:selectedProject', val ?? null);
  emit('filter-change');
};

const onStockChange = (val) => {
  emit('update:stockStatus', val ?? '');
  emit('filter-change');
};

const onPinInput = (bound, rawValue) => {
  const normalized = rawValue === '' || rawValue === null || rawValue === undefined
    ? null
    : Number(rawValue);
  const val = Number.isNaN(normalized) ? null : normalized;
  emit(bound === 'min' ? 'update:minPins' : 'update:maxPins', val);
  emit('debounce-fetch');
};

const clearPinsRange = () => {
  emit('update:minPins', null);
  emit('update:maxPins', null);
  emit('filter-change');
};

const removeCategoryChip = (catId) => {
  const next = (props.selectedCategories || []).filter(id => Number(id) !== Number(catId));
  emit('update:selectedCategories', next);
  emit('filter-change');
};

const removePackageChip = (pkgId) => {
  const next = (props.selectedPackages || []).filter(id => Number(id) !== Number(pkgId));
  emit('update:selectedPackages', next);
  emit('filter-change');
};

const clearMountTypeChip = () => {
  emit('update:packageMountType', 'all');
  emit('mount-type-change');
};

const clearProjectChip = () => {
  emit('update:selectedProject', null);
  emit('filter-change');
};

const clearStockChip = () => {
  emit('update:stockStatus', '');
  emit('filter-change');
};

const parseFieldOptions = (optionsStr) => {
  if (!optionsStr) return [];
  return String(optionsStr).split(',').map(s => s.trim()).filter(Boolean);
};

const getCustomFilterVal = (fieldId, key) => {
  return props.customFilters?.[fieldId]?.[key] ?? '';
};

const hasCustomNumberValue = (fieldId) => {
  const entry = props.customFilters?.[fieldId];
  if (!entry) return false;
  return isNumberPresent(entry.min) || isNumberPresent(entry.max);
};

const onCustomNumberInput = (fieldId, key, value) => {
  emit('update-custom-filter', { fieldId, key, value: value ?? '' });
  emit('debounce-fetch');
};

const clearCustomNumberRange = (fieldId) => {
  emit('update-custom-filter', { fieldId, key: 'min', value: '' });
  emit('update-custom-filter', { fieldId, key: 'max', value: '' });
  emit('filter-change');
};

const onCustomSelectChange = (fieldId, value) => {
  emit('update-custom-filter', { fieldId, key: 'value', value: value ?? '' });
  emit('filter-change');
};

const onCustomTextInput = (fieldId, value) => {
  emit('update-custom-filter', { fieldId, key: 'value', value: value ?? '' });
  emit('debounce-fetch');
};
</script>

<style scoped>
.left-cluster {
  min-width: 260px;
}

.search-field {
  flex: 1 1 240px;
  max-width: 380px;
}

.template-select {
  min-width: 175px;
  max-width: 220px;
}

/* Uniform 36px control height across all inputs and selects */
.catalog-field :deep(.v-field) {
  min-height: 36px !important;
  font-size: 0.875rem;
}

.catalog-field :deep(.v-field__input) {
  min-height: 36px !important;
  padding-top: 4px !important;
  padding-bottom: 4px !important;
}

.catalog-field :deep(.v-field__prepend-inner),
.catalog-field :deep(.v-field__append-inner),
.catalog-field :deep(.v-field__clearable) {
  padding-top: 0 !important;
  align-items: center;
}

.catalog-field :deep(.v-field__outline) {
  --v-field-border-opacity: 1;
  color: #cbd5e1;
}

.catalog-field :deep(.v-field--focused .v-field__outline) {
  color: #2563eb;
}

.catalog-category-select :deep(.category-select-field) {
  min-height: 36px !important;
  padding: 2px 10px !important;
}

.catalog-toggle {
  height: 36px !important;
  border-color: #cbd5e1 !important;
}

.catalog-toggle :deep(.v-btn) {
  height: 34px !important;
  min-width: 36px;
}

.filters-toggle-btn {
  border-color: #cbd5e1 !important;
  color: #334155 !important;
  background-color: #ffffff !important;
}

.filters-toggle-btn--active {
  border-color: #bfdbfe !important;
  background-color: #eff6ff !important;
  color: #1e40af !important;
}

.toolbar-icon-btn {
  width: 36px !important;
  min-width: 36px !important;
  height: 36px !important;
  padding: 0 !important;
  border-color: #cbd5e1 !important;
  color: #475569 !important;
  background-color: #ffffff !important;
}

.toolbar-icon-btn--active {
  border-color: #93c5fd !important;
  background-color: #eff6ff !important;
}

.toolbar-divider {
  height: 22px;
  align-self: center;
}

/* Tier 2 Responsive Grid */
.filters-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  align-items: start;
}

@media (min-width: 768px) {
  .filters-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .filter-col-package {
    grid-column: span 2;
  }
}

@media (min-width: 1200px) {
  .filters-grid {
    grid-template-columns:
      minmax(185px, 1.1fr)
      minmax(310px, 1.9fr)
      minmax(165px, 1fr)
      minmax(155px, 0.9fr)
      minmax(140px, 0.75fr);
  }

  .filter-col-package {
    grid-column: auto;
  }
}

.filter-field-label {
  font-size: 11px;
  line-height: 1.2;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: #64748b;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Unified Min-Max Range Input Group */
.range-input-group {
  display: flex;
  align-items: center;
  height: 36px;
  background-color: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 0 8px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.range-input-group:hover {
  border-color: #94a3b8;
}

.range-input-group:focus-within {
  border-color: #2563eb;
  box-shadow: 0 0 0 1px #2563eb;
}

.range-input {
  width: 100%;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font-size: 0.85rem;
  color: #0f172a;
  text-align: center;
  padding: 0 2px;
}

.range-input::placeholder {
  color: #94a3b8;
  font-weight: 400;
}

.range-separator {
  color: #94a3b8;
  font-weight: 600;
  font-size: 0.8rem;
  padding: 0 4px;
  user-select: none;
}

.range-clear-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  padding: 2px;
  margin-left: 2px;
  border-radius: 4px;
  flex-shrink: 0;
}

.range-clear-btn:hover {
  color: #475569;
  background-color: #f1f5f9;
}

/* Tier 3 Specs Strip */
.specs-section {
  border-left: 3px solid #2563eb;
  padding-left: 12px;
}

.specs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 10px 12px;
  align-items: end;
}

/* Local micro spacing helpers */
.gap-1-5 { gap: 6px; }
.me-1-5 { margin-inline-end: 6px; }
.mx-0-5 { margin-inline: 2px; }
.px-1-5 { padding-inline: 6px; }
</style>
