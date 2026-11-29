<template>
  <div class="components-view">
    <v-card elevation="1" class="rounded-0 border overflow-hidden">
      <!-- Search & Filters -->
      <div class="pa-4 bg-surface border-b">
        <!-- Row 1: Search, Categories (multi-choice), Packages (multi-choice) -->
        <v-row dense class="mb-1">
          <v-col cols="12" md="4">
            <v-text-field
              v-model="search"
              prepend-inner-icon="mdi-magnify"
              :placeholder="t('components.searchPlaceholder')"
              density="compact"
              variant="outlined"
              hide-details
              clearable
              rounded="lg"
              @update:model-value="debounceFetch"
            />
          </v-col>

          <v-col cols="12" sm="6" md="4">
            <CategorySelect
              v-model="selectedCategories"
              :categories="categories"
              multiple
              :label="t('common.category')"
              :placeholder="t('components.allCategories')"
              density="compact"
              variant="outlined"
              hide-details
              clearable
              rounded="lg"
              @update:model-value="onFilterChange"
            />
          </v-col>

          <v-col cols="12" sm="6" md="4">
            <div class="d-flex align-center" style="gap: 12px;">
              <v-autocomplete
                v-model="selectedPackages"
                :items="filteredPackagesList"
                item-title="package"
                item-value="ID"
                :label="t('common.package')"
                :placeholder="t('components.allPackages')"
                density="compact"
                variant="outlined"
                hide-details
                clearable
                multiple
                chips
                closable-chips
                rounded="lg"
                class="flex-grow-1"
                @update:model-value="onFilterChange"
              >
                <template #item="{ props, item }">
                  <v-list-item v-bind="props" :title="item.raw.package">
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
                v-model="packageMountType"
                mandatory
                density="compact"
                variant="outlined"
                rounded="lg"
                color="primary"
                class="flex-shrink-0"
                style="height: 40px;"
                @update:model-value="onMountTypeChange"
              >
                <v-btn value="all" size="small" class="px-2 text-caption">All</v-btn>
                <v-btn value="smd" size="small" class="px-2 text-caption">SMD</v-btn>
                <v-btn value="tht" size="small" class="px-2 text-caption">THT</v-btn>
                <v-btn value="mech" size="small" class="px-2 text-caption">MECH</v-btn>
              </v-btn-toggle>
            </div>
          </v-col>
        </v-row>

        <!-- Row 2: Project, Stock Status, Pin Range, and Filter Summary/Reset -->
        <v-row dense align="center" class="mt-1">
          <v-col cols="12" sm="6" md="3">
            <v-autocomplete
              v-model="selectedProject"
              :items="projects"
              item-title="projectName"
              item-value="id"
              :label="t('nav.projects')"
              :placeholder="t('common.all')"
              density="compact"
              variant="outlined"
              hide-details
              clearable
              rounded="lg"
              @update:model-value="onFilterChange"
            />
          </v-col>

          <v-col cols="12" sm="6" md="3">
            <v-select
              v-model="stockStatus"
              :items="stockStatusOptions"
              item-title="title"
              item-value="value"
              :label="t('components.stockFilter')"
              :placeholder="t('common.all')"
              density="compact"
              variant="outlined"
              hide-details
              clearable
              rounded="lg"
              @update:model-value="onFilterChange"
            >
              <template #selection="{ item }">
                <div class="d-flex align-center gap-1" v-if="item?.raw">
                  <v-icon size="14" :color="item.raw.color" class="me-1">{{ item.raw.icon }}</v-icon>
                  <span class="text-body-2">{{ item.raw.title }}</span>
                </div>
              </template>
              <template #item="{ props, item }">
                <v-list-item v-bind="props" :title="item.raw.title">
                  <template #prepend>
                    <v-icon size="16" :color="item.raw.color" class="me-2">{{ item.raw.icon }}</v-icon>
                  </template>
                </v-list-item>
              </template>
            </v-select>
          </v-col>

          <v-col cols="12" sm="6" md="2">
            <div class="d-flex align-center gap-1">
              <v-text-field
                v-model.number="minPins"
                label="Min Pins"
                type="number"
                min="0"
                density="compact"
                variant="outlined"
                hide-details
                clearable
                rounded="lg"
                @update:model-value="debounceFetch"
              />
              <span class="text-caption text-disabled font-weight-bold px-1">—</span>
              <v-text-field
                v-model.number="maxPins"
                label="Max Pins"
                type="number"
                min="0"
                density="compact"
                variant="outlined"
                hide-details
                clearable
                rounded="lg"
                @update:model-value="debounceFetch"
              />
            </div>
          </v-col>

          <v-col cols="12" sm="6" md="4" class="d-flex align-center justify-end gap-2 flex-wrap">
            <v-chip
              v-if="activeFilterCount > 0"
              color="primary"
              variant="tonal"
              size="small"
              class="font-weight-medium"
            >
              {{ activeFilterCount }} active {{ activeFilterCount === 1 ? 'filter' : 'filters' }}
            </v-chip>

            <v-btn
              v-if="activeFilterCount > 0"
              size="small"
              variant="text"
              color="error"
              prepend-icon="mdi-filter-off-outline"
              @click="resetFilters"
            >
              {{ t('common.reset') }}
            </v-btn>

            <!-- Template Switcher & Actions Mode Toggle (Table mode) -->
            <template v-if="viewMode === 'table'">
              <div class="d-flex align-center gap-1">
                <v-select
                  v-model="selectedTemplateId"
                  :items="templateSelectItems"
                  item-title="title"
                  item-value="value"
                  :label="t('componentsTable.templateLabel')"
                  density="compact"
                  variant="outlined"
                  bg-color="white"
                  hide-details
                  rounded="lg"
                  style="min-width: 170px; max-width: 220px;"
                  @update:model-value="onManualTemplateChange"
                />
                <v-btn
                  icon="mdi-table-cog"
                  size="small"
                  variant="outlined"
                  color="slate-700"
                  :title="t('componentsTable.manageTemplates')"
                  @click="goToTableTemplatesSettings"
                />
              </div>

              <v-btn-toggle
                v-model="actionsMode"
                mandatory
                density="compact"
                variant="outlined"
                color="primary"
                rounded="lg"
                class="bg-white"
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
              v-model="viewMode"
              mandatory
              density="compact"
              variant="outlined"
              color="primary"
              rounded="lg"
              class="bg-white"
            >
              <v-btn value="table" size="small" :title="t('components.tableView')">
                <v-icon size="16">mdi-table</v-icon>
              </v-btn>
              <v-btn value="gallery" size="small" :title="t('components.galleryView')">
                <v-icon size="16">mdi-view-grid</v-icon>
              </v-btn>
            </v-btn-toggle>

            <v-btn
              icon="mdi-refresh"
              size="small"
              variant="outlined"
              :loading="loading"
              @click="fetchComponents"
              :title="t('components.refreshTooltip')"
            />

            <v-btn
              variant="outlined"
              color="secondary"
              size="small"
              prepend-icon="mdi-import"
              class="font-weight-bold"
              @click="showImportPackageDialog = true"
              :title="t('components.importPackageTooltip')"
            >
              {{ t('components.importPackage') }}
            </v-btn>

            <v-btn
              variant="outlined"
              color="primary"
              size="small"
              prepend-icon="mdi-file-delimited-outline"
              class="font-weight-bold"
              @click="showImportDialog = true"
              :title="t('components.importCsvTooltip')"
            >
              {{ t('components.importCsv') }}
            </v-btn>

            <v-btn
              variant="outlined"
              color="primary"
              size="small"
              prepend-icon="mdi-printer-outline"
              class="font-weight-bold"
              :disabled="components.length === 0"
              @click="openPrintLabels"
              :title="t('components.printLabelsTooltip')"
            >
              {{ t('components.printLabels') }}
            </v-btn>

            <v-btn
              v-if="selectedCount > 0"
              color="primary"
              variant="tonal"
              size="small"
              prepend-icon="mdi-table-edit"
              class="font-weight-bold"
              @click="openBulkEditDialog"
            >
              {{ t('components.bulkEdit') }} ({{ selectedCount }})
            </v-btn>

            <v-btn
              color="primary"
              variant="flat"
              size="small"
              prepend-icon="mdi-plus"
              class="font-weight-bold"
              @click="openCreateComponent"
            >
              {{ t('components.newComponent') }}
            </v-btn>
          </v-col>
        </v-row>

        <!-- Row 3: Category Specifications / Attributes Dynamic Filter (When category with custom fields is selected) -->
        <v-expand-transition>
          <div v-if="activeCategoryFields.length > 0" class="mt-3">
            <div class="bg-slate-50 border border-slate-200 rounded-lg pa-3">
              <!-- Specs Filter Header Bar -->
              <div class="d-flex align-center justify-space-between flex-wrap gap-2 mb-2.5 pb-2 border-b border-slate-200">
                <div class="d-flex align-center gap-2">
                  <div class="rounded-md bg-blue-50 text-primary pa-1 d-flex align-center justify-center border border-blue-100">
                    <v-icon size="16" color="primary">mdi-tune-vertical</v-icon>
                  </div>
                  <span class="text-caption font-weight-bold text-slate-800 text-uppercase tracking-wider">
                    {{ t('components.advancedSpecsFilter') }}
                  </span>
                  <v-chip size="x-small" color="primary" variant="tonal" class="font-weight-bold">
                    {{ activeCategoryName }}
                  </v-chip>
                  <v-chip v-if="activeSpecFilterCount > 0" size="x-small" color="primary" variant="flat" class="font-weight-bold">
                    {{ activeSpecFilterCount }} {{ activeSpecFilterCount === 1 ? 'active' : 'active' }}
                  </v-chip>
                </div>

                <v-btn
                  v-if="hasActiveSpecFilters"
                  size="x-small"
                  variant="text"
                  color="error"
                  prepend-icon="mdi-filter-off-outline"
                  class="text-none font-weight-bold"
                  @click="resetSpecFilters"
                >
                  {{ t('common.reset') }}
                </v-btn>
              </div>

              <!-- Specs Filter Controls Grid -->
              <v-row dense align="center">
                <v-col
                  v-for="field in activeCategoryFields"
                  :key="field.id"
                  cols="12"
                  sm="6"
                  md="4"
                  lg="3"
                >
                  <!-- Number Range / Min-Max Filter -->
                  <div v-if="field.fieldType === 'number'" class="d-flex align-center gap-1">
                    <v-text-field
                      v-model="customFilters[field.id].min"
                      :label="`${field.fieldLabel} (${t('components.specMin')})`"
                      :suffix="field.unit || undefined"
                      type="number"
                      step="any"
                      density="compact"
                      variant="outlined"
                      bg-color="white"
                      hide-details
                      clearable
                      rounded="lg"
                      class="font-mono"
                      @update:model-value="debounceFetch"
                    />
                    <span class="text-caption text-disabled font-weight-bold px-0-5">—</span>
                    <v-text-field
                      v-model="customFilters[field.id].max"
                      :label="`${field.fieldLabel} (${t('components.specMax')})`"
                      :suffix="field.unit || undefined"
                      type="number"
                      step="any"
                      density="compact"
                      variant="outlined"
                      bg-color="white"
                      hide-details
                      clearable
                      rounded="lg"
                      class="font-mono"
                      @update:model-value="debounceFetch"
                    />
                  </div>

                  <!-- Select Filter -->
                  <v-select
                    v-else-if="field.fieldType === 'select'"
                    v-model="customFilters[field.id].value"
                    :items="parseFieldOptions(field.options)"
                    :label="field.fieldLabel"
                    :suffix="field.unit || undefined"
                    density="compact"
                    variant="outlined"
                    bg-color="white"
                    hide-details
                    clearable
                    rounded="lg"
                    @update:model-value="onFilterChange"
                  />

                  <!-- Text Filter -->
                  <v-text-field
                    v-else
                    v-model="customFilters[field.id].value"
                    :label="field.fieldLabel"
                    :suffix="field.unit || undefined"
                    density="compact"
                    variant="outlined"
                    bg-color="white"
                    hide-details
                    clearable
                    rounded="lg"
                    @update:model-value="debounceFetch"
                  />
                </v-col>
              </v-row>
            </div>
          </div>
        </v-expand-transition>
      </div>

      <v-divider />

      <!-- Bulk Selection Bar -->
      <v-slide-y-transition>
        <div v-if="selectedCount > 0" class="bg-blue-50 border-b px-5 py-3 d-flex align-center justify-space-between flex-wrap gap-3" style="min-height: 54px;">
          <div class="d-flex align-center gap-3">
            <v-chip color="primary" variant="flat" size="small" class="font-weight-bold px-3">
              {{ t('components.selectedCount', { count: selectedCount }) }}
            </v-chip>
            <span class="text-body-2 text-slate-800 font-weight-medium">
              {{ t('components.bulkActionsPrompt') }}
            </span>
          </div>
          <div class="d-flex align-center gap-2">
            <v-btn
              color="primary"
              variant="flat"
              size="small"
              prepend-icon="mdi-export"
              class="font-weight-bold px-3"
              :loading="exporting"
              @click="exportComponents"
              :title="t('components.exportSelected', { count: selectedCount })"
            >
              {{ t('components.exportSelected', { count: selectedCount }) }}
            </v-btn>
            <v-btn
              color="primary"
              variant="outlined"
              size="small"
              prepend-icon="mdi-printer-outline"
              class="font-weight-bold px-3"
              @click="openPrintLabels"
              :title="t('components.printLabelsTooltip')"
            >
              {{ t('components.printSelectedLabels', { count: selectedCount }) }}
            </v-btn>
            <v-btn
              color="primary"
              variant="outlined"
              size="small"
              prepend-icon="mdi-table-edit"
              class="font-weight-bold px-4"
              @click="openBulkEditDialog"
            >
              {{ t('components.bulkEdit') }}
            </v-btn>
            <v-btn
              size="small"
              variant="outlined"
              color="slate-600"
              class="font-weight-medium"
              @click="clearSelection"
            >
              {{ t('components.deselectAll') }}
            </v-btn>
          </div>
        </div>
      </v-slide-y-transition>

      <!-- Components Table -->
      <div v-if="viewMode === 'table'" ref="componentsTableWrapperRef">
        <v-table density="comfortable" hover class="components-table">
        <thead>
          <tr>
            <th class="text-center font-weight-bold" style="width: 44px;">
              <v-checkbox-btn
                :model-value="isAllSelected"
                :indeterminate="isSomeSelected && !isAllSelected"
                color="primary"
                density="compact"
                @update:model-value="toggleSelectAll"
                :title="isAllSelected ? t('components.deselectAll') : t('components.selectAll')"
              />
            </th>
            <th
              v-for="col in visibleColumns"
              :key="col.key"
              :class="[
                'font-weight-bold',
                col.align === 'center' ? 'text-center' : 'text-left'
              ]"
              :style="col.width ? { width: `${col.width}px`, minWidth: `${col.width}px` } : {}"
            >
              <div
                class="d-inline-flex align-center gap-1"
                :class="{ 'justify-center w-100': col.align === 'center' }"
              >
                <span>{{ getColumnHeaderLabel(col) }}</span>
                <v-icon
                  v-if="col.editable"
                  size="12"
                  color="teal-darken-1"
                  :title="t('componentsTable.inlineEditableColumn')"
                >
                  mdi-pencil-outline
                </v-icon>
              </div>
            </th>
            <th
              class="font-weight-bold"
              :class="actionsMode === 'compact' ? 'text-center' : 'text-left'"
              :style="{ width: actionsMode === 'compact' ? '56px' : '215px' }"
            >
              {{ actionsMode === 'compact' ? '' : t('common.actions') }}
            </th>
          </tr>
        </thead>

        <tbody>
          <tr
            v-for="(c, rowIdx) in components"
            :key="c.ID"
            :class="{
              'row-shortage': !c.qty || c.qty <= 0,
              'row-low-stock': c.qty > 0 && c.minQty > 0 && c.qty <= c.minQty,
              'bg-blue-50': isComponentSelected(c.ID)
            }"
          >
            <!-- Selection Checkbox -->
            <td class="text-center" @click.stop>
              <v-checkbox-btn
                :model-value="isComponentSelected(c.ID)"
                color="primary"
                density="compact"
                @update:model-value="toggleComponentSelection(c)"
              />
            </td>

            <!-- Dynamic Columns -->
            <td
              v-for="(col, colIdx) in visibleColumns"
              :key="`${c.ID}-${col.key}`"
              :data-row-idx="rowIdx"
              :data-col-idx="colIdx"
              :class="col.align === 'center' ? 'text-center' : 'text-left'"
              @keydown="onTableCellKeydown($event, rowIdx, colIdx)"
            >
              <ComponentTableCell
                :component="c"
                :column="col"
                :custom-field-def="col.type === 'custom' ? allCustomFieldsMap.get(Number(col.fieldId)) || null : null"
                :visible-keys="visibleColumnKeysSet"
                :categories="categories"
                :packages="packages"
                :vendors="vendors"
                :component-groups="componentGroups"
                :saving="isCellSaving(c.ID, col.key)"
                @save-standard="handleInlineStandardSave"
                @save-custom="handleInlineCustomSave"
                @view-details="viewDetails"
                @open-photo="openPhotoPreview"
                @filter-category="filterByCategory"
                @filter-package="filterByPackage"
                @preview-package="openPackagePreview"
              />
            </td>

            <!-- Actions (Inline or Compact Context Menu) -->
            <td :class="actionsMode === 'compact' ? 'text-center' : 'text-left text-no-wrap'">
              <template v-if="actionsMode === 'inline'">
                <!-- Add to Shopping List -->
                <v-btn
                  icon="mdi-cart-plus"
                  size="small"
                  color="amber-darken-3"
                  variant="text"
                  :title="t('components.quickAddToBasket')"
                  @click="addToShoppingList(c)"
                />

                <!-- Buy Component -->
                <v-btn
                  icon="mdi-cash-check"
                  size="small"
                  color="primary"
                  variant="text"
                  :title="t('components.buyComponent')"
                  @click="openDirectPurchase(c)"
                />

                <!-- Edit Component -->
                <v-btn
                  icon="mdi-pencil-outline"
                  size="small"
                  color="slate-700"
                  variant="text"
                  :title="t('components.editComponent')"
                  @click="openEditComponent(c)"
                />

                <!-- Clone Component -->
                <v-btn
                  icon="mdi-content-copy"
                  size="small"
                  color="slate-700"
                  variant="text"
                  :title="t('components.cloneComponent')"
                  @click="openCloneComponent(c)"
                />

                <!-- Print Label -->
                <v-btn
                  icon="mdi-printer-outline"
                  size="small"
                  color="slate-700"
                  variant="text"
                  :title="t('components.printLabel')"
                  @click="openPrintSingleLabel(c)"
                />

                <!-- Delete Component -->
                <v-btn
                  icon="mdi-delete-outline"
                  size="small"
                  color="error"
                  variant="text"
                  :title="t('components.deleteComponent')"
                  @click="openDeleteDialog(c)"
                />
              </template>

              <template v-else>
                <v-menu location="bottom end">
                  <template #activator="{ props: menuProps }">
                    <v-btn
                      v-bind="menuProps"
                      icon="mdi-dots-vertical"
                      size="small"
                      variant="text"
                      color="slate-700"
                      :title="t('common.actions')"
                      @click.stop
                    />
                  </template>
                  <v-list density="compact" class="bg-white border rounded-lg py-1" min-width="210">
                    <v-list-item
                      prepend-icon="mdi-cart-plus"
                      :title="t('components.quickAddToBasket')"
                      @click="addToShoppingList(c)"
                    >
                      <template #prepend>
                        <v-icon color="amber-darken-3" size="18" class="me-2">mdi-cart-plus</v-icon>
                      </template>
                    </v-list-item>
                    <v-list-item
                      :title="t('components.buyComponent')"
                      @click="openDirectPurchase(c)"
                    >
                      <template #prepend>
                        <v-icon color="primary" size="18" class="me-2">mdi-cash-check</v-icon>
                      </template>
                    </v-list-item>
                    <v-list-item
                      :title="t('components.editComponent')"
                      @click="openEditComponent(c)"
                    >
                      <template #prepend>
                        <v-icon color="slate-700" size="18" class="me-2">mdi-pencil-outline</v-icon>
                      </template>
                    </v-list-item>
                    <v-list-item
                      :title="t('components.cloneComponent')"
                      @click="openCloneComponent(c)"
                    >
                      <template #prepend>
                        <v-icon color="slate-700" size="18" class="me-2">mdi-content-copy</v-icon>
                      </template>
                    </v-list-item>
                    <v-list-item
                      :title="t('components.printLabel')"
                      @click="openPrintSingleLabel(c)"
                    >
                      <template #prepend>
                        <v-icon color="slate-700" size="18" class="me-2">mdi-printer-outline</v-icon>
                      </template>
                    </v-list-item>
                    <v-divider class="my-1" />
                    <v-list-item
                      :title="t('components.deleteComponent')"
                      class="text-error"
                      @click="openDeleteDialog(c)"
                    >
                      <template #prepend>
                        <v-icon color="error" size="18" class="me-2">mdi-delete-outline</v-icon>
                      </template>
                    </v-list-item>
                  </v-list>
                </v-menu>
              </template>
            </td>
          </tr>

          <tr v-if="components.length === 0 && !loading">
            <td :colspan="visibleColumns.length + 2" class="text-center py-8 text-disabled">
              <v-icon size="40" class="mb-2">mdi-memory-off</v-icon>
              <div>{{ t('components.noComponentsMatching') }}</div>
            </td>
          </tr>

          <tr v-if="loading">
            <td :colspan="visibleColumns.length + 2" class="text-center py-8">
              <v-progress-circular indeterminate color="primary" />
            </td>
          </tr>
        </tbody>
        </v-table>
      </div>

      <!-- Components Gallery View -->
      <div v-else class="pa-4 bg-slate-50 components-gallery">
        <div v-if="loading" class="d-flex justify-center align-center py-12">
          <v-progress-circular indeterminate color="primary" />
        </div>

        <div v-else-if="components.length === 0" class="text-center py-12 text-disabled">
          <v-icon size="48" class="mb-2">mdi-memory-off</v-icon>
          <div>{{ t('components.noComponentsMatching') }}</div>
        </div>

        <v-row v-else>
          <v-col
            v-for="c in components"
            :key="c.ID"
            cols="12"
            sm="6"
            md="4"
            lg="3"
            xl="2"
          >
            <v-card
              elevation="1"
              class="rounded-0 border bg-white h-100 d-flex flex-column component-gallery-card position-relative"
              :class="{
                'border-primary': isComponentSelected(c.ID),
                'card-shortage': !c.qty || c.qty <= 0,
                'card-low-stock': c.qty > 0 && c.minQty > 0 && c.qty <= c.minQty
              }"
              hover
            >
              <!-- Card Selection Checkbox -->
              <div class="position-absolute" style="top: 8px; left: 8px; z-index: 3;">
                <v-checkbox-btn
                  :model-value="isComponentSelected(c.ID)"
                  color="primary"
                  density="compact"
                  class="bg-white rounded border elevation-1 pa-0 d-flex align-center justify-center"
                  style="width: 28px; height: 28px;"
                  @click.stop
                  @update:model-value="toggleComponentSelection(c)"
                />
              </div>

              <!-- Stock Quantity Badge -->
              <div class="position-absolute" style="top: 8px; right: 8px; z-index: 3;">
                <v-chip
                  size="small"
                  variant="flat"
                  :color="(!c.qty || c.qty <= 0) ? 'error' : (c.minQty > 0 && c.qty <= c.minQty ? 'warning' : 'success')"
                  class="font-weight-bold font-mono shadow-sm"
                  style="font-size: 11px;"
                >
                  <v-icon start size="13">
                    {{ (!c.qty || c.qty <= 0) ? 'mdi-alert-circle' : (c.minQty > 0 && c.qty <= c.minQty ? 'mdi-alert' : 'mdi-check-circle') }}
                  </v-icon>
                  {{ c.qty || 0 }} pcs
                </v-chip>
              </div>

              <!-- Component Photo Cover -->
              <div
                class="position-relative bg-slate-50 border-b d-flex align-center justify-center pa-2 component-photo-cover"
                :class="{ 'cursor-pointer': !!c.photoURL }"
                style="height: 180px;"
                :title="c.photoURL ? t('dialogs.viewFullSize') : ''"
                @click="c.photoURL ? openPhotoPreview(c) : viewDetails(c)"
              >
                <MediaImage
                  type="component"
                  :src="c.photoURL"
                  height="164px"
                  width="100%"
                  :cover="false"
                  icon-size="48px"
                />
                <div v-if="c.photoURL" class="photo-overlay d-flex align-center justify-center">
                  <v-icon icon="mdi-magnify-plus-outline" size="32" color="slate-800" />
                </div>
              </div>

              <!-- Card Body -->
              <v-card-text class="pa-3 flex-grow-1 d-flex flex-column justify-space-between">
                <div>
                  <!-- Component Name & Marking -->
                  <div class="d-flex align-start justify-space-between gap-1 mb-1">
                    <div
                      class="font-mono font-weight-bold text-subtitle-2 text-primary cursor-pointer hover-underline text-truncate"
                      :title="c.component"
                      @click="viewDetails(c)"
                    >
                      {{ c.component }}
                    </div>
                    <span class="text-caption font-mono text-slate-400 flex-shrink-0">#{{ c.ID }}</span>
                  </div>

                  <!-- Marking and PDF Datasheet -->
                  <div class="d-flex align-center gap-1 text-caption font-mono mb-2" v-if="c.marking || c.datasheetURL">
                    <span v-if="c.marking" class="text-disabled text-truncate" :title="'Marking: ' + c.marking">
                      {{ c.marking }}
                    </span>
                    <v-btn
                      v-if="c.datasheetURL"
                      icon="mdi-file-pdf-box"
                      size="x-small"
                      density="compact"
                      color="red-darken-1"
                      variant="text"
                      title="View Datasheet"
                      :href="getDatasheetUrl(c.datasheetURL)"
                      target="_blank"
                      class="ms-auto flex-shrink-0"
                      style="width: 20px; height: 20px;"
                      @click.stop
                    />
                  </div>

                  <!-- Category & Package Chips Row -->
                  <div class="d-flex flex-wrap align-center gap-1 mb-2">
                    <!-- Category Chip -->
                    <v-chip
                      v-if="c.category"
                      size="x-small"
                      variant="tonal"
                      color="info"
                      class="cursor-pointer font-weight-medium"
                      :title="t('components.filterByCategory', { category: c.category })"
                      @click.stop="filterByCategory(c.category_id)"
                    >
                      {{ c.category }}
                    </v-chip>

                    <!-- Package Chip + Preview Icon -->
                    <div class="d-inline-flex align-center gap-1" v-if="c.package">
                      <v-btn
                        icon
                        size="x-small"
                        variant="text"
                        color="primary"
                        class="package-preview-btn me-1"
                        style="width: 20px; height: 20px;"
                        :title="t('components.previewPackage', { package: c.package })"
                        @click.stop="openPackagePreview(c)"
                      >
                        <v-icon size="14">mdi-eye-outline</v-icon>
                      </v-btn>
                      <v-chip
                        size="x-small"
                        variant="tonal"
                        color="secondary"
                        class="font-mono cursor-pointer font-weight-medium"
                        :title="t('components.filterByPackage', { package: c.package })"
                        @click.stop="filterByPackage(c.package_id)"
                      >
                        {{ c.package }}
                      </v-chip>
                    </div>
                  </div>

                  <!-- Description / Short Description -->
                  <div class="text-caption text-slate-600 line-clamp-2 mb-2" style="min-height: 32px;" :title="c.description || c.shortDescription">
                    {{ c.shortDescription?.trim() || c.description?.trim() || '—' }}
                  </div>

                  <!-- Custom Fields (Specs) preview chips if any -->
                  <div v-if="c.customFields && c.customFields.length > 0" class="d-flex align-center gap-1 flex-wrap mb-2">
                    <v-chip
                      v-for="spec in c.customFields.slice(0, 2)"
                      :key="spec.fieldId"
                      size="x-small"
                      variant="tonal"
                      color="primary"
                      class="font-mono text-caption px-1"
                      style="height: 18px; font-size: 10px;"
                      :title="`${spec.fieldLabel}: ${spec.fieldValue}${spec.unit ? ' ' + spec.unit : ''}`"
                    >
                      {{ spec.fieldLabel }}: {{ spec.fieldValue }}{{ spec.unit || '' }}
                    </v-chip>
                    <span v-if="c.customFields.length > 2" class="text-caption text-disabled font-mono" style="font-size: 10px;">
                      +{{ c.customFields.length - 2 }}
                    </span>
                  </div>
                </div>

                <!-- Footer: Inline Stock Edit and Actions Toolbar -->
                <div>
                  <div class="d-flex align-center justify-space-between pt-2 border-t mt-auto bg-slate-50 px-2 py-1 rounded">
                    <div class="d-flex align-center gap-1">
                      <span class="text-caption text-slate-500 font-weight-medium">Qty:</span>
                      <v-text-field
                        :model-value="c.qty ?? 0"
                        type="number"
                        min="0"
                        density="compact"
                        variant="outlined"
                        hide-details
                        :class="[
                          'stock-qty-input font-mono font-weight-bold',
                          (!c.qty || c.qty <= 0) ? 'stock-absent' : (c.minQty > 0 && c.qty <= c.minQty ? 'stock-low' : 'stock-ok')
                        ]"
                        style="width: 68px;"
                        title="Current on-hand stock (click to edit)"
                        @change="onStockQtyChange(c, $event.target.value)"
                        @keydown.enter="$event.target.blur()"
                      />
                    </div>
                    <div class="text-caption font-mono text-slate-500" v-if="c.minQty > 0">
                      Min: <span class="font-weight-bold">{{ c.minQty }}</span>
                    </div>
                  </div>

                  <div class="d-flex align-center justify-space-between border-t pt-2 mt-2">
                    <div class="d-flex align-center gap-1">
                      <v-btn
                        icon="mdi-cart-plus"
                        size="x-small"
                        color="amber-darken-3"
                        variant="text"
                        :title="t('components.quickAddToBasket')"
                        @click="addToShoppingList(c)"
                      />
                      <v-btn
                        icon="mdi-cash-check"
                        size="x-small"
                        color="primary"
                        variant="text"
                        :title="t('components.buyComponent')"
                        @click="openDirectPurchase(c)"
                      />
                    </div>
                    <div class="d-flex align-center gap-1">
                      <v-btn
                        icon="mdi-pencil-outline"
                        size="x-small"
                        color="slate-700"
                        variant="text"
                        :title="t('components.editComponent')"
                        @click="openEditComponent(c)"
                      />
                      <v-btn
                        icon="mdi-content-copy"
                        size="x-small"
                        color="slate-700"
                        variant="text"
                        :title="t('components.cloneComponent')"
                        @click="openCloneComponent(c)"
                      />
                      <v-btn
                        icon="mdi-printer-outline"
                        size="x-small"
                        color="slate-700"
                        variant="text"
                        :title="t('components.printLabel')"
                        @click="openPrintSingleLabel(c)"
                      />
                      <v-btn
                        icon="mdi-delete-outline"
                        size="x-small"
                        color="error"
                        variant="text"
                        :title="t('components.deleteComponent')"
                        @click="openDeleteDialog(c)"
                      />
                    </div>
                  </div>
                </div>
              </v-card-text>
            </v-card>
          </v-col>
        </v-row>
      </div>

      <!-- Pagination Footer -->
      <v-divider />
      <div class="pa-3 d-flex align-center justify-space-between bg-surface">
        <span class="text-caption text-disabled">
          {{ t('common.showingOf', { count: components.length, total: totalComponents, item: t('nav.components').toLowerCase() }) }}
        </span>
        <div class="d-flex align-center gap-2">
          <v-btn
            size="small"
            variant="outlined"
            :disabled="offset === 0 || loading"
            @click="prevPage"
          >
            {{ t('common.prev') }}
          </v-btn>
          <span class="text-caption font-mono px-2">{{ t('common.page') }} {{ currentPage }}</span>
          <v-btn
            size="small"
            variant="outlined"
            :disabled="offset + limit >= totalComponents || loading"
            @click="nextPage"
          >
            {{ t('common.next') }}
          </v-btn>
        </div>
      </div>
    </v-card>

    <!-- COMPONENT DETAILS DIALOG (Re-used ComponentDetailsDialog) -->
    <ComponentDetailsDialog
      v-model="showDetailsDialog"
      :component="selectedComponent"
      @purchased="fetchComponents"
      @deleted="onComponentDeleted"
      @updated="fetchComponents"
    />

    <!-- CREATE / EDIT / CLONE / BULK COMPONENT DIALOG -->
    <CreateComponentDialog
      v-model="showCreateDialog"
      :is-edit="isEditMode"
      :is-clone="isCloneMode"
      :is-bulk-edit="isBulkEditMode"
      :bulk-components="selectedComponentsList"
      :component="selectedComponentForEdit"
      :categories="categories"
      :packages="packages"
      @created="handleComponentCreated"
      @updated="handleComponentUpdated"
      @saved="handleComponentSaved"
      @catalog-updated="onCatalogUpdated"
    />

    <!-- DIRECT PURCHASE CONFIRMATION DIALOG -->
    <PurchaseConfirmDialog
      v-model="showDirectPurchaseDialog"
      :item="directPurchaseItem"
      @purchased="handleDirectPurchased"
      @notify="notify"
    />

    <!-- DELETE COMPONENT DIALOG (WITH PROJECT USAGE WARNING) -->
    <DeleteComponentDialog
      v-model="showDeleteDialog"
      :component="componentToDelete"
      @deleted="onComponentDeleted"
    />

    <!-- IMPORT COMPONENTS FROM CSV DIALOG -->
    <ImportComponentsDialog
      v-model="showImportDialog"
      :categories="categories"
      :packages="packages"
      @imported="handleImportedComponents"
      @catalog-updated="onCatalogUpdated"
      @notify="notify"
    />

    <!-- IMPORT COMPONENTS & PACKAGES FROM ZIP/JSON ARCHIVE DIALOG -->
    <ImportComponentsPackageDialog
      v-model="showImportPackageDialog"
      @imported="onComponentsPackageImported"
    />

    <!-- MEDIA LIGHTBOX FOR COMPONENT PHOTO PREVIEW -->
    <MediaLightboxDialog
      v-model="photoLightbox.show"
      type="component"
      :src="photoLightbox.src"
      :title="photoLightbox.title"
    />

    <!-- PRINT THERMAL LABELS DIALOG -->
    <PrintLabelsDialog
      v-model="showPrintLabelsDialog"
      :items="printLabelItems"
    />

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" timeout="3000">
      {{ snackbar.text }}
    </v-snackbar>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import api, { resolveMediaUrl } from '../services/api';

const router = useRouter();
const { t } = useI18n();
import MediaImage from '../components/MediaImage.vue';
import MediaLightboxDialog from '../components/MediaLightboxDialog.vue';
import PackageLink from '../components/PackageLink.vue';
import CategorySelect from '../components/CategorySelect.vue';
import ComponentTableCell from '../components/ComponentTableCell.vue';
import { STANDARD_COLUMNS_MAP, getBuiltInDefaultTemplate } from '../utils/componentTableColumns';
import CreateComponentDialog from '../components/CreateComponentDialog.vue';
import ComponentDetailsDialog from '../components/ComponentDetailsDialog.vue';
import PurchaseConfirmDialog from '../components/PurchaseConfirmDialog.vue';
import DeleteComponentDialog from '../components/DeleteComponentDialog.vue';
import ImportComponentsDialog from '../components/ImportComponentsDialog.vue';
import ImportComponentsPackageDialog from '../components/ImportComponentsPackageDialog.vue';
import PrintLabelsDialog from '../components/PrintLabelsDialog.vue';
import { normalizeComponentLabel } from '../services/labelPrinting';
import { useComponentsStore } from '../stores/components';
import { usePackageDetailsStore } from '../stores/packageDetails';

const componentsStore = useComponentsStore();
const packageDetailsStore = usePackageDetailsStore();

const viewMode = ref(localStorage.getItem('bom_components_view_mode') || 'table');
watch(viewMode, (newVal) => {
  localStorage.setItem('bom_components_view_mode', newVal);
});

const components = ref([]);
const categories = ref([]);
const packages = ref([]);
const projects = ref([]);
const vendors = ref([]);
const componentGroups = ref([]);
const tableTemplates = ref([]);
const selectedTemplateId = ref(localStorage.getItem('bom_components_table_template_id') || '__builtin__');
const previousTemplateIdBeforeCategory = ref(null);
const actionsMode = ref('inline');
const savingCells = ref(new Set());
const componentsTableWrapperRef = ref(null);
const totalComponents = ref(0);

const showCreateDialog = ref(false);
const isEditMode = ref(false);
const isCloneMode = ref(false);
const isBulkEditMode = ref(false);
const selectedComponentForEdit = ref(null);
const selectedComponentIds = ref(new Set());
const showDeleteDialog = ref(false);
const showImportDialog = ref(false);
const showImportPackageDialog = ref(false);
const showPrintLabelsDialog = ref(false);
const printLabelItems = ref([]);
const componentToDelete = ref(null);
const loading = ref(false);

const selectedCount = computed(() => selectedComponentIds.value.size);

const isAllSelected = computed(() => {
  if (components.value.length === 0) return false;
  return components.value.every(c => selectedComponentIds.value.has(c.ID));
});

const isSomeSelected = computed(() => {
  return components.value.some(c => selectedComponentIds.value.has(c.ID));
});

const isComponentSelected = (id) => {
  return selectedComponentIds.value.has(id);
};

const toggleComponentSelection = (component) => {
  const newSet = new Set(selectedComponentIds.value);
  if (newSet.has(component.ID)) {
    newSet.delete(component.ID);
  } else {
    newSet.add(component.ID);
  }
  selectedComponentIds.value = newSet;
};

const toggleSelectAll = () => {
  const newSet = new Set(selectedComponentIds.value);
  if (isAllSelected.value) {
    components.value.forEach(c => newSet.delete(c.ID));
  } else {
    components.value.forEach(c => newSet.add(c.ID));
  }
  selectedComponentIds.value = newSet;
};

const clearSelection = () => {
  selectedComponentIds.value = new Set();
};

// Photo Preview Lightbox
const photoLightbox = ref({
  show: false,
  src: '',
  title: ''
});

const openPhotoPreview = (c) => {
  if (!c?.photoURL) return;
  photoLightbox.value = {
    show: true,
    src: c.photoURL,
    title: c.component || ''
  };
};

// Export Components
const exporting = ref(false);

const exportComponents = async () => {
  exporting.value = true;
  try {
    const ids = selectedComponentIds.value.size > 0 ? Array.from(selectedComponentIds.value) : [];
    const res = await api.exportComponents(ids);
    const blob = new Blob([res.data], { type: 'application/zip' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    const dateStr = new Date().toISOString().slice(0, 10);
    link.download = ids.length === 1 && components.value.find(c => c.ID === ids[0])
      ? `${(components.value.find(c => c.ID === ids[0]).component || 'component').replace(/[^a-zA-Z0-9._-]/g, '_')}_export_${dateStr}.zip`
      : (ids.length > 0
        ? `components_selected_${ids.length}_${dateStr}.zip`
        : `components_all_${dateStr}.zip`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
    notify(t('components.exportSuccess'));
  } catch (err) {
    console.error('Failed to export components:', err);
    notify(t('components.exportError') + ': ' + (err.response?.data?.error || err.message), 'error');
  } finally {
    exporting.value = false;
  }
};

const selectedComponentsList = computed(() => {
  return components.value.filter(c => selectedComponentIds.value.has(c.ID));
});

const openPrintSingleLabel = (c) => {
  if (!c) return;
  printLabelItems.value = [normalizeComponentLabel(c)];
  showPrintLabelsDialog.value = true;
};

const openPrintLabels = () => {
  const source = selectedCount.value > 0 ? selectedComponentsList.value : components.value;
  if (!source || source.length === 0) return;
  printLabelItems.value = source.map(c => normalizeComponentLabel(c));
  showPrintLabelsDialog.value = true;
};

const openBulkEditDialog = () => {
  if (selectedCount.value === 0) return;
  isEditMode.value = false;
  isCloneMode.value = false;
  isBulkEditMode.value = true;
  selectedComponentForEdit.value = null;
  showCreateDialog.value = true;
};

const handleComponentSaved = (info) => {
  if (info?.isBulk) {
    notify(t('components.bulkUpdateSuccess', { count: info.count || selectedCount.value }));
    clearSelection();
  }
  fetchComponents();
};

// Filter states
const search = ref('');
const selectedCategories = ref([]);
const selectedPackages = ref([]);
const packageMountType = ref('all'); // 'all' | 'smd' | 'tht'
const selectedProject = ref(null);
const stockStatus = ref('');
const minPins = ref(null);
const maxPins = ref(null);
const customFilters = ref({});
const activeCategoryFields = ref([]);

const parseFieldOptions = (optionsStr) => {
  if (!optionsStr) return [];
  return String(optionsStr).split(',').map(s => s.trim()).filter(Boolean);
};

const activeCategoryName = computed(() => {
  if (selectedCategories.value.length === 1) {
    const cat = categories.value.find(c => c.ID === selectedCategories.value[0]);
    return cat ? cat.category : '';
  }
  return '';
});

const hasActiveSpecFilters = computed(() => {
  for (const val of Object.values(customFilters.value)) {
    if (!val) continue;
    if (typeof val === 'object') {
      if ((val.min !== undefined && val.min !== null && val.min !== '') ||
          (val.max !== undefined && val.max !== null && val.max !== '') ||
          (val.value !== undefined && val.value !== null && val.value !== '')) {
        return true;
      }
    } else if (String(val).trim() !== '') {
      return true;
    }
  }
  return false;
});

const activeSpecFilterCount = computed(() => {
  let count = 0;
  for (const val of Object.values(customFilters.value)) {
    if (!val) continue;
    if (typeof val === 'object') {
      if ((val.min !== undefined && val.min !== null && val.min !== '') ||
          (val.max !== undefined && val.max !== null && val.max !== '')) {
        count++;
      } else if (val.value !== undefined && val.value !== null && val.value !== '') {
        count++;
      }
    } else if (String(val).trim() !== '') {
      count++;
    }
  }
  return count;
});

const resetSpecFilters = () => {
  for (const field of activeCategoryFields.value) {
    customFilters.value[field.id] = { min: '', max: '', value: '' };
  }
  onFilterChange();
};

watch(() => selectedCategories.value, async (newCatIds) => {
  if (newCatIds && newCatIds.length === 1) {
    const catId = newCatIds[0];
    const cat = categories.value.find(c => c.ID === catId);
    if (cat && Array.isArray(cat.customFields) && cat.customFields.length > 0) {
      activeCategoryFields.value = cat.customFields;
    } else {
      try {
        const fields = await api.getCategoryFields(catId);
        activeCategoryFields.value = fields || [];
      } catch (err) {
        activeCategoryFields.value = [];
      }
    }
    for (const f of activeCategoryFields.value) {
      if (!customFilters.value[f.id]) {
        customFilters.value[f.id] = { min: '', max: '', value: '' };
      }
    }

    // Auto-switch to category-linked table template if available
    const linkedTpl = tableTemplates.value.find(tpl => Number(tpl.categoryId) === Number(catId));
    if (linkedTpl && String(selectedTemplateId.value) !== String(linkedTpl.id)) {
      if (previousTemplateIdBeforeCategory.value === null) {
        previousTemplateIdBeforeCategory.value = selectedTemplateId.value;
      }
      selectedTemplateId.value = linkedTpl.id;
    }
  } else {
    activeCategoryFields.value = [];
    customFilters.value = {};

    if (previousTemplateIdBeforeCategory.value !== null) {
      selectedTemplateId.value = previousTemplateIdBeforeCategory.value;
      previousTemplateIdBeforeCategory.value = null;
    }
  }
});

const stockStatusOptions = computed(() => [
  { title: t('components.stockAbsent'), value: 'absent', icon: 'mdi-alert-circle', color: 'error' },
  { title: t('components.stockAbsentOrLow'), value: 'absent_or_low', icon: 'mdi-alert', color: 'deep-orange' },
  { title: t('components.stockLow'), value: 'low', icon: 'mdi-alert-outline', color: 'orange-darken-2' },
  { title: t('components.stockInStock'), value: 'in_stock', icon: 'mdi-check-circle-outline', color: 'success' },
]);

const filteredPackagesList = computed(() => {
  if (packageMountType.value === 'smd') {
    return packages.value.filter(p => Number(p.isSmd) === 1);
  }
  if (packageMountType.value === 'tht') {
    return packages.value.filter(p => Number(p.isSmd) === 0);
  }
  if (packageMountType.value === 'mech') {
    return packages.value.filter(p => Number(p.isSmd) === 2);
  }
  return packages.value;
});

const limit = ref(50);
const offset = ref(0);

const selectedComponent = ref(null);
const showDetailsDialog = ref(false);
const showDirectPurchaseDialog = ref(false);
const directPurchaseItem = ref(null);

const snackbar = ref({
  show: false,
  text: '',
  color: 'success'
});

const notify = (text, color = 'success') => {
  if (typeof text === 'object' && text !== null) {
    snackbar.value = { show: true, text: text.text || '', color: text.color || 'success' };
  } else {
    snackbar.value = { show: true, text, color };
  }
};

const currentPage = computed(() => Math.floor(offset.value / limit.value) + 1);

const activeFilterCount = computed(() => {
  let count = 0;
  if (search.value && search.value.trim()) count++;
  if (selectedCategories.value && selectedCategories.value.length > 0) count++;
  if (selectedPackages.value && selectedPackages.value.length > 0) count++;
  if (packageMountType.value !== 'all') count++;
  if (selectedProject.value !== null && selectedProject.value !== undefined && selectedProject.value !== '') count++;
  if (stockStatus.value) count++;
  if (minPins.value !== null && minPins.value !== undefined && minPins.value !== '') count++;
  if (maxPins.value !== null && maxPins.value !== undefined && maxPins.value !== '') count++;
  if (hasActiveSpecFilters.value) count++;
  return count;
});

let debounceTimer = null;
const debounceFetch = () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    offset.value = 0;
    fetchComponents();
  }, 350);
};

const onFilterChange = () => {
  offset.value = 0;
  fetchComponents();
};

const onMountTypeChange = () => {
  if (packageMountType.value !== 'all') {
    const validIds = new Set(filteredPackagesList.value.map(p => p.ID));
    selectedPackages.value = selectedPackages.value.filter(id => validIds.has(id));
  }
  offset.value = 0;
  fetchComponents();
};

const filterByCategory = (catId) => {
  if (!catId) return;
  const numId = Number(catId);
  selectedCategories.value = [numId];
  onFilterChange();
};

const filterByPackage = (pkgId) => {
  if (!pkgId) return;
  const numId = Number(pkgId);
  selectedPackages.value = [numId];
  const pkg = packages.value.find(p => Number(p.ID) === numId);
  if (pkg && packageMountType.value !== 'all') {
    const isSmdNum = packageMountType.value === 'smd' ? 1 : (packageMountType.value === 'tht' ? 0 : 2);
    if (Number(pkg.isSmd) !== isSmdNum) {
      packageMountType.value = 'all';
    }
  }
  onFilterChange();
};

const openPackagePreview = (c) => {
  if (!c) return;
  packageDetailsStore.openPackage({
    ID: c.package_id,
    package_id: c.package_id,
    package: c.package,
    pinQuantity: c.pinQuantity,
    isSmd: c.isSmd,
    drawingURL: c.drawingURL
  });
};

const resetFilters = () => {
  search.value = '';
  selectedCategories.value = [];
  selectedPackages.value = [];
  packageMountType.value = 'all';
  selectedProject.value = null;
  stockStatus.value = '';
  minPins.value = null;
  maxPins.value = null;
  customFilters.value = {};
  offset.value = 0;
  fetchComponents();
};

const fetchComponents = async () => {
  loading.value = true;
  try {
    const res = await api.getComponents({
      search: search.value,
      categoryIds: selectedCategories.value,
      packageIds: selectedPackages.value,
      projectId: selectedProject.value || undefined,
      stockStatus: stockStatus.value || undefined,
      isSmd: packageMountType.value === 'smd' ? 1 : (packageMountType.value === 'tht' ? 0 : (packageMountType.value === 'mech' ? 2 : undefined)),
      minPins: minPins.value,
      maxPins: maxPins.value,
      customFilters: hasActiveSpecFilters.value ? JSON.stringify(customFilters.value) : undefined,
      limit: limit.value,
      offset: offset.value
    });
    components.value = res.items;
    totalComponents.value = res.total;
    componentsStore.setTotalComponents(res.total);
  } catch (err) {
    notify('Failed to load components: ' + err.message, 'error');
  } finally {
    loading.value = false;
  }
};

const onStockQtyChange = async (c, newVal) => {
  const parsed = parseInt(newVal, 10);
  const targetVal = isNaN(parsed) || parsed < 0 ? 0 : parsed;
  if (targetVal === (c.qty ?? 0)) return;
  const oldVal = c.qty ?? 0;
  c.qty = targetVal;
  try {
    await api.updateComponentQty(c.ID, targetVal);
    notify(`Updated stock for ${c.component} to ${targetVal} pcs`);
  } catch (err) {
    c.qty = oldVal;
    notify('Failed to update stock: ' + err.message, 'error');
  }
};

const onMinQtyChange = async (c, newVal) => {
  const parsed = parseInt(newVal, 10);
  const targetVal = isNaN(parsed) || parsed < 0 ? 0 : parsed;
  if (targetVal === (c.minQty ?? 0)) return;
  const oldVal = c.minQty ?? 0;
  c.minQty = targetVal;
  try {
    await api.updateComponentMinQty(c.ID, targetVal);
    notify(`Updated min qty for ${c.component} to ${targetVal}`);
  } catch (err) {
    c.minQty = oldVal;
    notify('Failed to update min qty: ' + err.message, 'error');
  }
};

const prevPage = () => {
  if (offset.value >= limit.value) {
    offset.value -= limit.value;
    fetchComponents();
  }
};

const nextPage = () => {
  if (offset.value + limit.value < totalComponents.value) {
    offset.value += limit.value;
    fetchComponents();
  }
};

const viewDetails = (c) => {
  selectedComponent.value = c;
  showDetailsDialog.value = true;
};

const addToShoppingList = async (c) => {
  try {
    await api.addToShoppingList({ componentId: c.ID, qty: 5 });
    notify(`Added 5 pcs of ${c.component} to shopping list!`);
  } catch (err) {
    notify('Failed to add to shopping list: ' + err.message, 'error');
  }
};

const openDirectPurchase = (c) => {
  directPurchaseItem.value = {
    isComponentDirect: true,
    componentId: c.ID,
    componentName: c.component,
    packageName: c.package,
    quantity: c.minQty && c.minQty > (c.qty || 0) ? (c.minQty - (c.qty || 0)) : 10,
    latestPrice: null
  };
  showDirectPurchaseDialog.value = true;
};

const handleDirectPurchased = (result) => {
  notify(`Purchase recorded: ${result.qty} pcs added to orders`);
  fetchComponents();
};

const getDatasheetUrl = (url) => {
  return resolveMediaUrl('datasheet', url);
};

const openDeleteDialog = (c) => {
  componentToDelete.value = c;
  showDeleteDialog.value = true;
};

const onComponentDeleted = ({ id, component }) => {
  notify(`Component "${component}" deleted successfully`);
  if (selectedComponent.value && (selectedComponent.value.ID === id || selectedComponent.value.id === id)) {
    showDetailsDialog.value = false;
  }
  fetchComponents();
};

const openCreateComponent = () => {
  isEditMode.value = false;
  isCloneMode.value = false;
  isBulkEditMode.value = false;
  selectedComponentForEdit.value = null;
  showCreateDialog.value = true;
};

const openEditComponent = (c) => {
  isEditMode.value = true;
  isCloneMode.value = false;
  isBulkEditMode.value = false;
  selectedComponentForEdit.value = c;
  showCreateDialog.value = true;
};

const openCloneComponent = (c) => {
  isEditMode.value = false;
  isCloneMode.value = true;
  isBulkEditMode.value = false;
  selectedComponentForEdit.value = c;
  showCreateDialog.value = true;
};

const handleComponentCreated = (newComp) => {
  notify(`Component "${newComp.component}" added to catalog!`);
  fetchComponents();
};

const handleComponentUpdated = (updatedComp) => {
  notify(`Component "${updatedComp.component}" updated successfully!`);
  fetchComponents();
};

const allCustomFieldsMap = computed(() => {
  const map = new Map();
  for (const cat of categories.value) {
    for (const f of (cat.customFields || [])) {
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

const builtInTemplate = computed(() => getBuiltInDefaultTemplate());

const templateSelectItems = computed(() => {
  const items = [
    { title: t('componentsTable.builtInDefaultName'), value: '__builtin__' }
  ];
  for (const tpl of tableTemplates.value) {
    items.push({
      title: tpl.isDefault ? `${tpl.name} (${t('componentsTable.defaultBadge')})` : tpl.name,
      value: tpl.id
    });
  }
  return items;
});

const activeTemplate = computed(() => {
  if (selectedTemplateId.value && selectedTemplateId.value !== '__builtin__') {
    const found = tableTemplates.value.find(tpl => String(tpl.id) === String(selectedTemplateId.value));
    if (found) return found;
  }
  return builtInTemplate.value;
});

watch(activeTemplate, (tpl) => {
  actionsMode.value = tpl?.actionsMode === 'compact' ? 'compact' : 'inline';
}, { immediate: true });

const visibleColumns = computed(() => {
  const cols = activeTemplate.value?.columns || [];
  return cols
    .filter(c => c.visible !== false)
    .map(c => {
      if (c.type === 'standard') {
        const def = STANDARD_COLUMNS_MAP[c.key];
        return {
          ...c,
          align: def?.align || 'left',
          editable: Boolean(def?.supportsInlineEdit && c.editable),
          width: c.width || def?.defaultWidth || null
        };
      }
      return {
        ...c,
        align: 'left',
        editable: Boolean(c.editable),
        width: c.width || null
      };
    });
});

const visibleColumnKeysSet = computed(() => new Set(visibleColumns.value.map(c => c.key)));

const getColumnHeaderLabel = (col) => {
  if (col.type === 'standard') {
    const def = STANDARD_COLUMNS_MAP[col.key];
    return def ? t(def.labelKey) : col.key;
  }
  const cf = allCustomFieldsMap.value.get(Number(col.fieldId));
  if (!cf) return `#${col.fieldId}`;
  return cf.unit ? `${cf.fieldLabel} (${cf.unit})` : cf.fieldLabel;
};

const onManualTemplateChange = (val) => {
  previousTemplateIdBeforeCategory.value = null;
  localStorage.setItem('bom_components_table_template_id', String(val));
};

const goToTableTemplatesSettings = () => {
  router.push({ path: '/settings', query: { tab: 'components-table' } });
};

const isCellSaving = (componentId, colKey) => {
  return savingCells.value.has(`${componentId}:${colKey}`);
};

const focusCell = (targetRow, targetCol) => {
  const root = componentsTableWrapperRef.value;
  if (!root) return false;
  const td = root.querySelector(`td[data-row-idx="${targetRow}"][data-col-idx="${targetCol}"]`);
  if (!td) return false;
  const control = td.querySelector('input:not([disabled]):not([type="hidden"]), [tabindex]:not([tabindex="-1"]):not([disabled])');
  if (!control) return false;
  control.focus();
  if (document.activeElement !== control && !control.contains(document.activeElement)) {
    return false;
  }
  if (control.tagName === 'INPUT' && typeof control.select === 'function') {
    try {
      control.select();
    } catch {
      // Ignore input types that do not support select()
    }
  }
  return true;
};

const isDropdownOpenForEvent = (e) => {
  const target = e.target;
  if (!target) return false;
  if (target.getAttribute?.('aria-expanded') === 'true') return true;
  const combobox = target.closest?.('[role="combobox"]');
  if (combobox?.getAttribute('aria-expanded') === 'true') return true;
  const inSelectControl = target.closest?.('.v-select, .v-autocomplete, .category-select-wrapper');
  if (inSelectControl && document.querySelector('.v-overlay--active .v-list, .category-dropdown-card')) {
    return true;
  }
  return false;
};

const onTableCellKeydown = (e, rowIdx, colIdx) => {
  const key = e.key;
  if (key !== 'ArrowUp' && key !== 'ArrowDown' && key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Enter') {
    return;
  }
  if (isDropdownOpenForEvent(e)) {
    return;
  }

  const rowCount = components.value.length;
  const colCount = visibleColumns.value.length;

  if (key === 'ArrowUp' || key === 'ArrowDown') {
    e.preventDefault();
    const step = key === 'ArrowDown' ? 1 : -1;
    for (let r = rowIdx + step; r >= 0 && r < rowCount; r += step) {
      if (focusCell(r, colIdx)) break;
    }
    return;
  }

  if (key === 'Enter') {
    e.preventDefault();
    const step = e.shiftKey ? -1 : 1;
    let moved = false;
    for (let r = rowIdx + step; r >= 0 && r < rowCount; r += step) {
      if (focusCell(r, colIdx)) {
        moved = true;
        break;
      }
    }
    if (!moved && e.target?.blur) {
      e.target.blur();
    }
    return;
  }

  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const target = e.target;
    if (target?.tagName === 'INPUT' && target.type !== 'number' && !target.readOnly) {
      const valLen = (target.value || '').length;
      const selStart = target.selectionStart;
      const selEnd = target.selectionEnd;
      if (typeof selStart === 'number' && typeof selEnd === 'number') {
        const isAllSelected = selStart === 0 && selEnd === valLen;
        if (key === 'ArrowLeft' && !isAllSelected && !(selStart === 0 && selEnd === 0)) {
          return;
        }
        if (key === 'ArrowRight' && !isAllSelected && !(selStart === valLen && selEnd === valLen)) {
          return;
        }
      }
    }
    e.preventDefault();
    const step = key === 'ArrowRight' ? 1 : -1;
    for (let c = colIdx + step; c >= 0 && c < colCount; c += step) {
      if (focusCell(rowIdx, c)) break;
    }
  }
};

const setCellSaving = (componentId, colKey, state) => {
  const next = new Set(savingCells.value);
  const k = `${componentId}:${colKey}`;
  if (state) next.add(k);
  else next.delete(k);
  savingCells.value = next;
};

const handleInlineStandardSave = async ({ component, dbField, value, columnKey }) => {
  const key = columnKey || dbField;
  setCellSaving(component.ID, key, true);
  try {
    const res = await api.patchComponentInline(component.ID, dbField, value);
    if (res?.component) {
      Object.assign(component, res.component);
    }
    notify(t('componentsTable.inlineSaveSuccess'));
  } catch (err) {
    notify(t('componentsTable.inlineSaveError') + ': ' + (err.response?.data?.error || err.message), 'error');
  } finally {
    setCellSaving(component.ID, key, false);
  }
};

const handleInlineCustomSave = async ({ component, fieldId, value, columnKey }) => {
  const key = columnKey || `custom:${fieldId}`;
  setCellSaving(component.ID, key, true);
  try {
    const res = await api.patchComponentCustomField(component.ID, fieldId, value);
    if (!Array.isArray(component.customFields)) {
      component.customFields = [];
    }
    const idx = component.customFields.findIndex(f => Number(f.fieldId) === Number(fieldId));
    if (res?.deleted) {
      if (idx >= 0) component.customFields.splice(idx, 1);
    } else if (res?.field) {
      if (idx >= 0) {
        component.customFields.splice(idx, 1, res.field);
      } else {
        component.customFields.push(res.field);
      }
    }
    notify(t('componentsTable.inlineSaveSuccess'));
  } catch (err) {
    notify(t('componentsTable.inlineSaveError') + ': ' + (err.response?.data?.error || err.message), 'error');
  } finally {
    setCellSaving(component.ID, key, false);
  }
};

const loadMeta = async () => {
  try {
    const [cats, pkgs, projs, vends, grps, tpls] = await Promise.all([
      api.getCategories(),
      api.getPackages(),
      api.getProjects(),
      api.getVendors(),
      api.getComponentGroups(),
      api.getComponentTableTemplates().catch(() => [])
    ]);
    categories.value = cats || [];
    packages.value = pkgs || [];
    projects.value = projs || [];
    vendors.value = vends || [];
    componentGroups.value = grps || [];
    tableTemplates.value = tpls || [];

    const savedId = localStorage.getItem('bom_components_table_template_id');
    const savedExists = savedId && savedId !== '__builtin__' && tableTemplates.value.some(x => String(x.id) === String(savedId));
    if (savedExists) {
      selectedTemplateId.value = Number(savedId);
    } else if (savedId === '__builtin__') {
      selectedTemplateId.value = '__builtin__';
    } else {
      const defTpl = tableTemplates.value.find(x => x.isDefault);
      selectedTemplateId.value = defTpl ? defTpl.id : '__builtin__';
    }
  } catch (err) {
    console.error('Failed to load metadata for filters:', err);
  }
};

const onCatalogUpdated = async () => {
  await loadMeta();
  fetchComponents();
};

const handleImportedComponents = async () => {
  await loadMeta();
  fetchComponents();
};

const onComponentsPackageImported = async (result) => {
  notify(t('importComponentsPackageModal.importSuccess', {
    count: result.totalProcessed,
    created: result.createdCount,
    updated: result.updatedCount
  }));
  clearSelection();
  await loadMeta();
  fetchComponents();
};

onMounted(async () => {
  await loadMeta();
  fetchComponents();
});
</script>

<style scoped>
.components-table :deep(th) {
  background-color: var(--v-theme-surface-variant);
  color: #0F172A !important;
  font-weight: 700 !important;
  font-size: 0.82rem;
}

.row-shortage {
  background-color: #FEF2F2 !important;
}

.row-shortage:hover {
  background-color: #FEE2E2 !important;
}

.row-low-stock {
  background-color: #FFF7ED !important;
  border-left: 3px solid #F97316 !important;
}

.row-low-stock:hover {
  background-color: #FFEDD5 !important;
}

.text-low-stock {
  color: #EA580C !important;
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

.component-gallery-card {
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.component-gallery-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08) !important;
}

.component-photo-cover {
  position: relative;
  background-color: #f8fafc;
}

.photo-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.6);
  opacity: 0;
  transition: opacity 0.2s ease;
}

.component-photo-cover:hover .photo-overlay {
  opacity: 1;
}

.card-shortage {
  border-top: 3px solid #EF4444 !important;
}

.card-low-stock {
  border-top: 3px solid #F97316 !important;
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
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
