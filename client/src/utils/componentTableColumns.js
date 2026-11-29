/**
 * Shared definitions for configurable Components Table columns & built-in fallback template.
 */

export const STANDARD_COLUMNS = [
  {
    key: 'photo',
    labelKey: 'componentsTable.colPhoto',
    align: 'left',
    defaultVisible: true,
    defaultEditable: false,
    supportsInlineEdit: false,
    defaultWidth: 54,
    dbField: null
  },
  {
    key: 'component',
    labelKey: 'componentsTable.colComponent',
    align: 'left',
    defaultVisible: true,
    defaultEditable: false,
    supportsInlineEdit: true,
    defaultWidth: null,
    dbField: 'component'
  },
  {
    key: 'marking',
    labelKey: 'componentsTable.colMarking',
    align: 'left',
    defaultVisible: false,
    defaultEditable: false,
    supportsInlineEdit: true,
    defaultWidth: 140,
    dbField: 'marking'
  },
  {
    key: 'category',
    labelKey: 'componentsTable.colCategory',
    align: 'left',
    defaultVisible: true,
    defaultEditable: false,
    supportsInlineEdit: true,
    defaultWidth: 160,
    dbField: 'category_id'
  },
  {
    key: 'package',
    labelKey: 'componentsTable.colPackage',
    align: 'left',
    defaultVisible: true,
    defaultEditable: false,
    supportsInlineEdit: true,
    defaultWidth: 150,
    dbField: 'package_id'
  },
  {
    key: 'vendor',
    labelKey: 'componentsTable.colVendor',
    align: 'left',
    defaultVisible: false,
    defaultEditable: false,
    supportsInlineEdit: true,
    defaultWidth: 150,
    dbField: 'vendor_id'
  },
  {
    key: 'compatibilityGroup',
    labelKey: 'componentsTable.colCompatibilityGroup',
    align: 'left',
    defaultVisible: false,
    defaultEditable: false,
    supportsInlineEdit: true,
    defaultWidth: 170,
    dbField: 'group_id'
  },
  {
    key: 'shortDescription',
    labelKey: 'componentsTable.colShortDescription',
    align: 'left',
    defaultVisible: true,
    defaultEditable: false,
    supportsInlineEdit: true,
    defaultWidth: null,
    dbField: 'shortDescription'
  },
  {
    key: 'description',
    labelKey: 'componentsTable.colDescription',
    align: 'left',
    defaultVisible: false,
    defaultEditable: false,
    supportsInlineEdit: true,
    defaultWidth: 240,
    dbField: 'description'
  },
  {
    key: 'datasheetURL',
    labelKey: 'componentsTable.colDatasheetURL',
    align: 'left',
    defaultVisible: false,
    defaultEditable: false,
    supportsInlineEdit: true,
    defaultWidth: 180,
    dbField: 'datasheetURL'
  },
  {
    key: 'pins',
    labelKey: 'componentsTable.colPins',
    align: 'center',
    defaultVisible: false,
    defaultEditable: false,
    supportsInlineEdit: false,
    defaultWidth: 80,
    dbField: null
  },
  {
    key: 'mountType',
    labelKey: 'componentsTable.colMountType',
    align: 'center',
    defaultVisible: false,
    defaultEditable: false,
    supportsInlineEdit: false,
    defaultWidth: 95,
    dbField: null
  },
  {
    key: 'qty',
    labelKey: 'componentsTable.colStock',
    align: 'center',
    defaultVisible: true,
    defaultEditable: true,
    supportsInlineEdit: true,
    defaultWidth: 100,
    dbField: 'qty'
  },
  {
    key: 'minQty',
    labelKey: 'componentsTable.colMin',
    align: 'center',
    defaultVisible: true,
    defaultEditable: true,
    supportsInlineEdit: true,
    defaultWidth: 100,
    dbField: 'minQty'
  }
];

export const STANDARD_COLUMNS_MAP = Object.fromEntries(
  STANDARD_COLUMNS.map(col => [col.key, col])
);

export function getBuiltInDefaultColumns() {
  return STANDARD_COLUMNS
    .filter(col => col.defaultVisible)
    .map(col => ({
      key: col.key,
      type: 'standard',
      fieldId: null,
      visible: true,
      editable: col.defaultEditable,
      width: col.defaultWidth
    }));
}

export function getBuiltInDefaultTemplate() {
  return {
    id: '__builtin__',
    name: null,
    description: '',
    categoryId: null,
    isBuiltIn: true,
    isDefault: true,
    actionsMode: 'inline',
    columns: getBuiltInDefaultColumns()
  };
}
