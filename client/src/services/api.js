import axios from 'axios';

const client = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

let mediaConfig = {
  mediaBaseUrl: '/media',
  projectPhotoFolder: 'projects/',
  componentPhotoFolder: 'components/',
  packagePhotoFolder: 'packages/',
  datasheetFolder: 'datasheets/'
};

// Fetch config from server on load
export const fetchMediaConfig = async () => {
  try {
    const res = await client.get('/config');
    mediaConfig = { ...mediaConfig, ...res.data };
  } catch (err) {
    console.warn('Using default media config:', err.message);
  }
  return mediaConfig;
};

// Build URL for photos and datasheets
export const resolveMediaUrl = (type, filename) => {
  if (!filename) return null;
  if (filename.startsWith('http://') || filename.startsWith('https://') || filename.startsWith('data:')) {
    return filename;
  }
  if (filename.startsWith('/media/')) {
    return filename;
  }
  if (filename.startsWith('media/')) {
    return `/${filename}`;
  }

  const base = (mediaConfig.mediaBaseUrl || '').replace(/\/+$/, '');
  let folder = '';

  switch (type) {
    case 'project':
    case 'projects':
      folder = mediaConfig.projectPhotoFolder || 'projects/';
      break;
    case 'component':
    case 'components':
      folder = mediaConfig.componentPhotoFolder || 'components/';
      break;
    case 'package':
    case 'packages':
      folder = mediaConfig.packagePhotoFolder || 'packages/';
      break;
    case 'datasheet':
    case 'datasheets':
      folder = mediaConfig.datasheetFolder || 'datasheets/';
      break;
  }

  const cleanFolder = folder.replace(/^\/+/, '').replace(/\/+$/, '');
  const cleanFile = filename.replace(/^\/+/, '');

  if (cleanFolder && cleanFile.startsWith(`${cleanFolder}/`)) {
    return `${base}/${cleanFile}`;
  }

  return cleanFolder ? `${base}/${cleanFolder}/${cleanFile}` : `${base}/${cleanFile}`;
};

export const api = {
  // Projects
  getProjects: () => client.get('/projects').then(res => res.data),
  getProject: (id) => client.get(`/projects/${id}`).then(res => res.data),
  getProjectBom: (id) => client.get(`/projects/${id}/bom`).then(res => res.data),
  addComponentToBom: (projectId, data) => client.post(`/projects/${projectId}/bom`, data).then(res => res.data),
  updateBomItem: (projectId, bomId, data) => client.put(`/projects/${projectId}/bom/${bomId}`, data).then(res => res.data),
  deleteBomItem: (projectId, bomId) => client.delete(`/projects/${projectId}/bom/${bomId}`).then(res => res.data),
  createProject: (data) => client.post('/projects', data).then(res => res.data),
  updateProject: (id, data) => client.put(`/projects/${id}`, data).then(res => res.data),
  deleteProject: (id) => client.delete(`/projects/${id}`).then(res => res.data),
  produceProject: (id, data) => client.post(`/projects/${id}/produce`, data).then(res => res.data),

  // BOM Substitutes / Analogs
  addBomSubstitute: (projectId, bomId, data) => client.post(`/projects/${projectId}/bom/${bomId}/substitutes`, data).then(res => res.data),
  updateBomSubstitute: (projectId, bomId, subId, data) => client.put(`/projects/${projectId}/bom/${bomId}/substitutes/${subId}`, data).then(res => res.data),
  deleteBomSubstitute: (projectId, bomId, subId) => client.delete(`/projects/${projectId}/bom/${bomId}/substitutes/${subId}`).then(res => res.data),
  swapBomPrimary: (projectId, bomId, substituteId) => client.post(`/projects/${projectId}/bom/${bomId}/swap-primary`, { substituteId }).then(res => res.data),

  // Project Files & Attachments
  getProjectFiles: (projectId) => client.get(`/projects/${projectId}/files`).then(res => res.data),
  getProjectFileGerber: (projectId, fileId) => client.get(`/projects/${projectId}/files/${fileId}/gerber`).then(res => res.data),
  getProjectFileStlEntries: (projectId, fileId) => client.get(`/projects/${projectId}/files/${fileId}/stl-entries`).then(res => res.data),
  uploadProjectFile: (projectId, formData) => client.post(`/projects/${projectId}/files`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(res => res.data),
  updateProjectFile: (projectId, fileId, data) => client.put(`/projects/${projectId}/files/${fileId}`, data).then(res => res.data),
  deleteProjectFile: (projectId, fileId) => client.delete(`/projects/${projectId}/files/${fileId}`).then(res => res.data),

  // Project Export & Import (v0.3.4)
  exportProjectUrl: (id) => `/api/projects/${id}/export`,
  exportProject: (id) => client.get(`/projects/${id}/export`, { responseType: 'blob' }),
  parseProjectImport: (formData) => client.post('/projects/import/preview', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(res => res.data),
  executeProjectImport: (payload) => client.post('/projects/import/execute', payload).then(res => res.data),

  // KiCAD iBOM Parsing and Import
  parseIbom: (projectId, data, isFormData = false) => client.post(
    `/projects/${projectId}/bom/parse-ibom`,
    data,
    isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {}
  ).then(res => res.data),
  importIbom: (projectId, payload) => client.post(`/projects/${projectId}/bom/import-ibom`, payload).then(res => res.data),

  // Components
  getComponents: (params = {}) => {
    const cleanParams = { ...params };
    if (Array.isArray(cleanParams.categoryIds)) {
      cleanParams.categoryIds = cleanParams.categoryIds.join(',');
    }
    if (Array.isArray(cleanParams.packageIds)) {
      cleanParams.packageIds = cleanParams.packageIds.join(',');
    }
    return client.get('/components', { params: cleanParams }).then(res => res.data);
  },
  getComponent: (id) => client.get(`/components/${id}`).then(res => res.data),
  checkExistingComponent: (params) => client.get('/components/check-existing', { params }).then(res => res.data),
  createComponent: (data) => client.post('/components', data).then(res => res.data),
  updateComponent: (id, data) => client.put(`/components/${id}`, data).then(res => res.data),
  bulkUpdateComponents: (payload) => client.post('/components/bulk-update', payload).then(res => res.data),
  updateComponentMinQty: (id, minQty) => client.patch(`/components/${id}/min-qty`, { minQty }).then(res => res.data),
  updateComponentQty: (id, qty) => client.patch(`/components/${id}/qty`, { qty }).then(res => res.data),
  patchComponentInline: (id, field, value) => client.patch(`/components/${id}/inline`, { field, value }).then(res => res.data),
  patchComponentCustomField: (id, fieldId, value) => client.patch(`/components/${id}/custom-fields/${fieldId}`, { value }).then(res => res.data),
  purchaseComponent: (id, data) => client.post(`/components/${id}/purchase`, data).then(res => res.data),
  getComponentLinks: (id) => client.get(`/components/${id}/links`).then(res => res.data),
  addComponentLink: (id, data) => client.post(`/components/${id}/links`, data).then(res => res.data),
  updateComponentLink: (id, linkId, data) => client.put(`/components/${id}/links/${linkId}`, data).then(res => res.data),
  deleteComponentLink: (id, linkId) => client.delete(`/components/${id}/links/${linkId}`).then(res => res.data),
  getComponentUsage: (id) => client.get(`/components/${id}/usage`).then(res => res.data),
  deleteComponent: (id, force = false) => client.delete(`/components/${id}`, { params: { force } }).then(res => res.data),
  bulkCheckComponentsUsage: (componentIds) => client.post('/components/bulk-usage', { componentIds }).then(res => res.data),
  bulkDeleteComponents: (componentIds, force = false) => client.post('/components/bulk-delete', { componentIds, force }).then(res => res.data),
  downloadComponentsTemplate: () => client.get('/components/template-csv', { responseType: 'blob' }).then(res => res.data),
  importComponentsCsv: (payload) => client.post('/components/import-csv', payload).then(res => res.data),
  // Component Export & Import
  exportComponentsUrl: (ids = []) => `/api/components/export?ids=${ids.join(',')}`,
  exportComponents: (ids = []) => client.post('/components/export', { ids }, { responseType: 'blob' }),
  parseComponentsImport: (formData) => client.post('/components/import/preview', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(res => res.data),
  executeComponentsImport: (payload) => client.post('/components/import/execute', payload).then(res => res.data),

  // Category Groups, Categories, Packages & Storages
  getCategoryGroups: () => client.get('/category-groups').then(res => res.data),
  createCategoryGroup: (data) => client.post('/category-groups', data).then(res => res.data),
  updateCategoryGroup: (id, data) => client.put(`/category-groups/${id}`, data).then(res => res.data),
  deleteCategoryGroup: (id, reassignTo = null) => client.delete(`/category-groups/${id}`, { params: { reassignTo } }).then(res => res.data),

  getCategories: () => client.get('/categories').then(res => res.data),
  createCategory: (data) => client.post('/categories', data).then(res => res.data),
  updateCategory: (id, data) => client.put(`/categories/${id}`, data).then(res => res.data),
  deleteCategory: (id, force = false) => client.delete(`/categories/${id}`, { params: { force } }).then(res => res.data),
  getCategoryPackages: (id) => client.get(`/categories/${id}/packages`).then(res => res.data),
  updateCategoryPackages: (id, packageIds) => client.put(`/categories/${id}/packages`, { packageIds }).then(res => res.data),
  getCategoryFields: (id) => client.get(`/categories/${id}/fields`).then(res => res.data),
  getCategoryFieldUsage: (id, fieldId) => client.get(`/categories/${id}/fields/${fieldId}/usage`).then(res => res.data),
  addCategoryField: (id, data) => client.post(`/categories/${id}/fields`, data).then(res => res.data),
  updateCategoryField: (id, fieldId, data) => client.put(`/categories/${id}/fields/${fieldId}`, data).then(res => res.data),
  deleteCategoryField: (id, fieldId) => client.delete(`/categories/${id}/fields/${fieldId}`).then(res => res.data),
  getCategoriesPackagesMap: () => client.get('/categories-packages-map').then(res => res.data),
  getCategoriesFieldsMap: () => client.get('/categories-fields-map').then(res => res.data),

  getPackages: () => client.get('/packages').then(res => res.data),
  createPackage: (data) => client.post('/packages', data).then(res => res.data),
  updatePackage: (id, data) => client.put(`/packages/${id}`, data).then(res => res.data),
  deletePackage: (id, force = false) => client.delete(`/packages/${id}`, { params: { force } }).then(res => res.data),
  // Package Export & Import
  exportPackagesUrl: (ids = []) => `/api/packages/export?ids=${ids.join(',')}`,
  exportPackages: (ids = []) => client.post('/packages/export', { ids }, { responseType: 'blob' }),
  parsePackagesImport: (formData) => client.post('/packages/import/preview', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(res => res.data),
  executePackagesImport: (payload) => client.post('/packages/import/execute', payload).then(res => res.data),

  getStorages: () => client.get('/storages').then(res => res.data),

  // Vendors & Compatibility Groups
  getVendors: () => client.get('/vendors').then(res => res.data),
  createVendor: (data) => client.post('/vendors', data).then(res => res.data),
  updateVendor: (id, data) => client.put(`/vendors/${id}`, data).then(res => res.data),
  deleteVendor: (id, force = false) => client.delete(`/vendors/${id}`, { params: { force } }).then(res => res.data),

  getComponentGroups: () => client.get('/component-groups').then(res => res.data),
  createComponentGroup: (data) => client.post('/component-groups', data).then(res => res.data),
  updateComponentGroup: (id, data) => client.put(`/component-groups/${id}`, data).then(res => res.data),
  deleteComponentGroup: (id) => client.delete(`/component-groups/${id}`).then(res => res.data),

  // Tags
  getTags: () => client.get('/tags').then(res => res.data),
  createTag: (name) => client.post('/tags', { name }).then(res => res.data),
  deleteTag: (id) => client.delete(`/tags/${id}`).then(res => res.data),

  // Shopping List
  getShoppingList: (params = {}) => client.get('/shopping-list', { params }).then(res => res.data),
  addToShoppingList: (data) => client.post('/shopping-list', data).then(res => {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('shopping-list-updated'));
    return res.data;
  }),
  updateShoppingListItem: (id, data) => client.put(`/shopping-list/${id}`, data).then(res => {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('shopping-list-updated'));
    return res.data;
  }),
  deleteShoppingListItem: (id) => client.delete(`/shopping-list/${id}`).then(res => {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('shopping-list-updated'));
    return res.data;
  }),
  purchaseShoppingListItem: (id, data) => client.post(`/shopping-list/${id}/purchase`, data).then(res => {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('shopping-list-updated'));
    return res.data;
  }),
  confirmDelivery: (id, data) => client.post(`/shopping-list/${id}/confirm-delivery`, data).then(res => {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('shopping-list-updated'));
    return res.data;
  }),
  confirmOrderDelivery: (orderId, data) => client.post(`/components/orders/${orderId}/deliver`, data).then(res => {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('shopping-list-updated'));
    return res.data;
  }),
  cancelOrder: (orderId, data = {}) => client.post(`/components/orders/${orderId}/cancel`, data).then(res => {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('shopping-list-updated'));
    return res.data;
  }),
  cancelShoppingListOrder: (id, data = {}) => client.post(`/shopping-list/${id}/cancel-order`, data).then(res => {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('shopping-list-updated'));
    return res.data;
  }),

  // Reports
  getProductionReport: (params = {}) => client.get('/reports/production', { params }).then(res => res.data),
  getProductionReportDetails: (id) => client.get(`/reports/production/${id}`).then(res => res.data),
  cancelProductionRun: (id) => client.post(`/reports/production/${id}/cancel`).then(res => res.data),
  getPurchasesReport: (params = {}) => client.get('/reports/purchases', { params }).then(res => res.data),
  updateOrder: (orderId, data) => client.put(`/components/orders/${orderId}`, data).then(res => {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('shopping-list-updated'));
    return res.data;
  }),
  deleteOrder: (orderId, params = {}) => client.delete(`/components/orders/${orderId}`, { params }).then(res => {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('shopping-list-updated'));
    return res.data;
  }),

  // Media upload
  uploadMedia: (folder, file, filename) => {
    let targetFolder = folder;
    let targetFile = file;
    let targetFilename = filename;

    // Gracefully handle argument transposition if file was passed as first argument
    if (folder instanceof Blob || (folder && typeof folder === 'object' && typeof folder.name === 'string')) {
      targetFile = folder;
      targetFolder = typeof file === 'string' ? file : 'packages';
    }

    const formData = new FormData();
    formData.append('file', targetFile);
    formData.append('folder', targetFolder);
    if (targetFilename) {
      formData.append('filename', targetFilename);
    }
    return client.post('/media/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    }).then(res => res.data);
  },

  // Currency & Exchange Rates
  getCurrencySettings() {
    return client.get('/settings/currencies').then(res => res.data);
  },
  updateCurrencySettings(payload) {
    return client.put('/settings/currencies', payload).then(res => res.data);
  },
  addExchangeRate(payload) {
    return client.post('/settings/exchange-rates', payload).then(res => res.data);
  },
  deleteExchangeRate(id) {
    return client.delete(`/settings/exchange-rates/${id}`).then(res => res.data);
  },
  recalculateOrderCosts() {
    return client.post('/settings/currencies/recalculate').then(res => res.data);
  },

  // Component Table Templates
  getComponentTableTemplates: () => client.get('/settings/component-table-templates').then(res => res.data),
  createComponentTableTemplate: (data) => client.post('/settings/component-table-templates', data).then(res => res.data),
  updateComponentTableTemplate: (id, data) => client.put(`/settings/component-table-templates/${id}`, data).then(res => res.data),
  setDefaultComponentTableTemplate: (id) => client.patch(`/settings/component-table-templates/${id}/default`).then(res => res.data),
  deleteComponentTableTemplate: (id) => client.delete(`/settings/component-table-templates/${id}`).then(res => res.data)
};

export default api;
