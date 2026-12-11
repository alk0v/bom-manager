const express = require('express');
const router = express.Router();
const pool = require('../db');
const path = require('path');
const multer = require('multer');
const {
  exportComponentsToZip,
  parseComponentsExportPackage,
  executeComponentsImport
} = require('../utils/componentsExportImport');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }
});

const mediaDir = process.env.MEDIA_DIR
  ? path.resolve(process.env.MEDIA_DIR)
  : path.resolve(__dirname, '../../../media');
const currencyService = require('../services/currencyService');

// GET /api/components - list components with optional search & filtering
router.get('/', async (req, res) => {
  try {
    const {
      search = '',
      categoryId,
      categoryIds,
      packageId,
      packageIds,
      projectId,
      groupId,
      vendorId,
      vendorIds,
      compatibilityGroupId,
      isSmd,
      minPins,
      maxPins,
      stockStatus,
      customFilters,
      limit = 100,
      offset = 0
    } = req.query;
    
    let whereClauses = [];
    let params = [];

    // Search keyword across multiple fields
    if (search && search.trim()) {
      whereClauses.push('(c.component LIKE ? OR c.description LIKE ? OR c.marking LIKE ? OR c.shortDescription LIKE ? OR v.name LIKE ?)');
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term, term);
    }

    // Category Group filter
    if (groupId) {
      const parsedGroup = parseInt(groupId, 10);
      if (!isNaN(parsedGroup)) {
        whereClauses.push('cat.groupId = ?');
        params.push(parsedGroup);
      }
    }

    // Category filter (multi-choice supported)
    let parsedCategoryIds = [];
    if (categoryIds) {
      if (Array.isArray(categoryIds)) {
        parsedCategoryIds = categoryIds.map(x => parseInt(x, 10)).filter(x => !isNaN(x));
      } else if (typeof categoryIds === 'string') {
        parsedCategoryIds = categoryIds.split(',').map(x => parseInt(x, 10)).filter(x => !isNaN(x));
      }
    } else if (categoryId) {
      const parsed = parseInt(categoryId, 10);
      if (!isNaN(parsed)) parsedCategoryIds = [parsed];
    }

    if (parsedCategoryIds.length > 0) {
      const placeholders = parsedCategoryIds.map(() => '?').join(', ');
      whereClauses.push(`c.category_id IN (${placeholders})`);
      params.push(...parsedCategoryIds);
    }

    // Package filter (multi-choice supported)
    let parsedPackageIds = [];
    if (packageIds) {
      if (Array.isArray(packageIds)) {
        parsedPackageIds = packageIds.map(x => parseInt(x, 10)).filter(x => !isNaN(x));
      } else if (typeof packageIds === 'string') {
        parsedPackageIds = packageIds.split(',').map(x => parseInt(x, 10)).filter(x => !isNaN(x));
      }
    } else if (packageId) {
      const parsed = parseInt(packageId, 10);
      if (!isNaN(parsed)) parsedPackageIds = [parsed];
    }

    if (parsedPackageIds.length > 0) {
      const placeholders = parsedPackageIds.map(() => '?').join(', ');
      whereClauses.push(`c.package_id IN (${placeholders})`);
      params.push(...parsedPackageIds);
    }

    // Vendor filter (multi-choice supported)
    let parsedVendorIds = [];
    if (vendorIds) {
      if (Array.isArray(vendorIds)) {
        parsedVendorIds = vendorIds.map(x => parseInt(x, 10)).filter(x => !isNaN(x));
      } else if (typeof vendorIds === 'string') {
        parsedVendorIds = vendorIds.split(',').map(x => parseInt(x, 10)).filter(x => !isNaN(x));
      }
    } else if (vendorId) {
      const parsed = parseInt(vendorId, 10);
      if (!isNaN(parsed)) parsedVendorIds = [parsed];
    }

    if (parsedVendorIds.length > 0) {
      const placeholders = parsedVendorIds.map(() => '?').join(', ');
      whereClauses.push(`c.vendor_id IN (${placeholders})`);
      params.push(...parsedVendorIds);
    }

    // Compatibility group filter
    if (compatibilityGroupId) {
      const parsedCompGroup = parseInt(compatibilityGroupId, 10);
      if (!isNaN(parsedCompGroup)) {
        whereClauses.push('c.group_id = ?');
        params.push(parsedCompGroup);
      }
    }

    // Project filter (components linked to project BOM)
    if (projectId) {
      const parsedProjectId = parseInt(projectId, 10);
      if (!isNaN(parsedProjectId)) {
        whereClauses.push('EXISTS (SELECT 1 FROM t_bom b WHERE b.projectId = ? AND b.componentId = c.ID)');
        params.push(parsedProjectId);
      }
    }

    // SMD / THT / MECH filter
    if (isSmd !== undefined && isSmd !== null && isSmd !== '') {
      const parsedSmd = parseInt(isSmd, 10);
      if (!isNaN(parsedSmd) && (parsedSmd === 0 || parsedSmd === 1 || parsedSmd === 2)) {
        whereClauses.push('pkg.isSmd = ?');
        params.push(parsedSmd);
      }
    }

    // Number of pins (range)
    if (minPins !== undefined && minPins !== null && minPins !== '') {
      const parsedMin = parseInt(minPins, 10);
      if (!isNaN(parsedMin)) {
        whereClauses.push('pkg.pinQuantity >= ?');
        params.push(parsedMin);
      }
    }

    if (maxPins !== undefined && maxPins !== null && maxPins !== '') {
      const parsedMax = parseInt(maxPins, 10);
      if (!isNaN(parsedMax)) {
        whereClauses.push('pkg.pinQuantity <= ?');
        params.push(parsedMax);
      }
    }

    // Stock status filter:
    if (stockStatus === 'absent') {
      whereClauses.push('COALESCE(c.qty, 0) <= 0');
    } else if (stockStatus === 'low') {
      whereClauses.push('c.minQty > 0 AND COALESCE(c.qty, 0) <= c.minQty AND COALESCE(c.qty, 0) > 0');
    } else if (stockStatus === 'absent_or_low') {
      whereClauses.push('(COALESCE(c.qty, 0) <= 0 OR (c.minQty > 0 AND COALESCE(c.qty, 0) <= c.minQty))');
    } else if (stockStatus === 'in_stock') {
      whereClauses.push('COALESCE(c.qty, 0) > 0');
    }

    // Custom Category Fields / Specifications filter
    // Supports customFilters JSON string or spec_ prefix query params
    let parsedCustomFilters = {};
    if (customFilters) {
      try {
        parsedCustomFilters = typeof customFilters === 'string' ? JSON.parse(customFilters) : customFilters;
      } catch (e) {
        console.warn('Failed to parse customFilters query:', e.message);
      }
    }

    // Check spec_ query params like spec_1=value or spec_1_min=10
    for (const [k, v] of Object.entries(req.query)) {
      if (k.startsWith('spec_') && v !== undefined && v !== null && v !== '') {
        const parts = k.replace('spec_', '').split('_');
        const fieldId = parseInt(parts[0], 10);
        if (!isNaN(fieldId)) {
          if (!parsedCustomFilters[fieldId]) parsedCustomFilters[fieldId] = {};
          if (parts.length > 1 && parts[1] === 'min') {
            parsedCustomFilters[fieldId].min = v;
          } else if (parts.length > 1 && parts[1] === 'max') {
            parsedCustomFilters[fieldId].max = v;
          } else {
            parsedCustomFilters[fieldId].value = v;
          }
        }
      }
    }

    for (const [fIdStr, filterVal] of Object.entries(parsedCustomFilters)) {
      const fieldId = parseInt(fIdStr, 10);
      if (isNaN(fieldId) || !filterVal) continue;

      if (typeof filterVal === 'object') {
        const { min, max, value } = filterVal;
        if (min !== undefined && min !== null && min !== '' && !isNaN(parseFloat(min))) {
          whereClauses.push('EXISTS (SELECT 1 FROM t_component_field_values cfv WHERE cfv.componentId = c.ID AND cfv.fieldId = ? AND cfv.numValue >= ?)');
          params.push(fieldId, parseFloat(min));
        }
        if (max !== undefined && max !== null && max !== '' && !isNaN(parseFloat(max))) {
          whereClauses.push('EXISTS (SELECT 1 FROM t_component_field_values cfv WHERE cfv.componentId = c.ID AND cfv.fieldId = ? AND cfv.numValue <= ?)');
          params.push(fieldId, parseFloat(max));
        }
        if (value !== undefined && value !== null && String(value).trim() !== '') {
          whereClauses.push('EXISTS (SELECT 1 FROM t_component_field_values cfv WHERE cfv.componentId = c.ID AND cfv.fieldId = ? AND (cfv.fieldValue LIKE ? OR cfv.fieldValue = ?))');
          const term = `%${String(value).trim()}%`;
          params.push(fieldId, term, String(value).trim());
        }
      } else if (String(filterVal).trim() !== '') {
        whereClauses.push('EXISTS (SELECT 1 FROM t_component_field_values cfv WHERE cfv.componentId = c.ID AND cfv.fieldId = ? AND (cfv.fieldValue LIKE ? OR cfv.fieldValue = ?))');
        const term = `%${String(filterVal).trim()}%`;
        params.push(fieldId, term, String(filterVal).trim());
      }
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countQuery = `
      SELECT COUNT(DISTINCT c.ID) AS total 
      FROM i_components c
      LEFT JOIN i_categories cat ON c.category_id = cat.ID
      LEFT JOIN i_packages pkg ON c.package_id = pkg.ID
      LEFT JOIN i_vendors v ON c.vendor_id = v.id
      ${whereSql}
    `;
    const [countRows] = await pool.query(countQuery, params);
    const total = countRows[0].total;

    const dataQuery = `
      SELECT 
        c.ID,
        c.component,
        c.category_id,
        c.package_id,
        c.vendor_id,
        c.group_id,
        c.description,
        c.shortDescription,
        c.marking,
        c.datasheetURL,
        c.photoURL,
        c.qty,
        COALESCE(c.minQty, 0) AS minQty,
        cat.category,
        cat.groupId,
        COALESCE(cg.name, 'Electronic') AS groupName,
        pkg.package,
        pkg.pinQuantity,
        pkg.isSmd,
        pkg.drawingURL,
        v.name AS vendorName,
        compg.name AS compatibilityGroupName,
        (SELECT COUNT(*) FROM i_components c2 WHERE c2.group_id = c.group_id AND c.group_id IS NOT NULL AND c2.ID != c.ID) AS compatibleCount
      FROM i_components c
      LEFT JOIN i_categories cat ON c.category_id = cat.ID
      LEFT JOIN i_category_groups cg ON cat.groupId = cg.id
      LEFT JOIN i_packages pkg ON c.package_id = pkg.ID
      LEFT JOIN i_vendors v ON c.vendor_id = v.id
      LEFT JOIN i_component_groups compg ON c.group_id = compg.id
      ${whereSql}
      ORDER BY c.component ASC, c.ID ASC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(dataQuery, [...params, parseInt(limit, 10), parseInt(offset, 10)]);

    // Fetch custom field values for the returned component IDs
    if (rows.length > 0) {
      const compIds = rows.map(r => r.ID);
      const placeholders = compIds.map(() => '?').join(', ');
      const [customFieldRows] = await pool.query(`
        SELECT 
          cfv.componentId,
          cfv.fieldId,
          cfv.fieldValue,
          cfv.numValue,
          f.fieldName,
          f.fieldLabel,
          f.fieldType,
          f.unit,
          f.options
        FROM t_component_field_values cfv
        JOIN t_category_fields f ON cfv.fieldId = f.id
        WHERE cfv.componentId IN (${placeholders})
        ORDER BY f.sortOrder ASC, f.id ASC
      `, compIds);

      const fieldsByCompId = new Map();
      for (const f of customFieldRows) {
        if (!fieldsByCompId.has(f.componentId)) {
          fieldsByCompId.set(f.componentId, []);
        }
        fieldsByCompId.get(f.componentId).push(f);
      }

      for (const row of rows) {
        row.customFields = fieldsByCompId.get(row.ID) || [];
      }
    }

    res.json({
      total,
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10),
      items: rows
    });
  } catch (error) {
    console.error('Error fetching components:', error);
    res.status(500).json({ error: 'Failed to fetch components', details: error.message });
  }
});

// GET /api/components/check-existing - check if duplicate or similar component exists
router.get('/check-existing', async (req, res) => {
  const { component = '', category_id, package_id } = req.query;

  const trimmedName = component.trim();
  if (!trimmedName) {
    return res.json({ exists: false, matches: [] });
  }

  const parsedCatId = category_id ? parseInt(category_id, 10) : null;
  const parsedPkgId = package_id ? parseInt(package_id, 10) : null;

  try {
    const query = `
      SELECT 
        c.ID, 
        c.component, 
        c.marking, 
        c.qty, 
        c.category_id, 
        c.package_id,
        cat.category, 
        pkg.package,
        pkg.isSmd,
        pkg.pinQuantity,
        CASE
          WHEN LOWER(TRIM(c.component)) = LOWER(?) AND COALESCE(c.package_id, -1) = COALESCE(?, -1) AND COALESCE(c.category_id, -1) = COALESCE(?, -1) THEN 'exact'
          WHEN LOWER(TRIM(c.component)) = LOWER(?) THEN 'same_name'
          ELSE 'similar'
        END AS matchReason
      FROM i_components c
      LEFT JOIN i_categories cat ON c.category_id = cat.ID
      LEFT JOIN i_packages pkg ON c.package_id = pkg.ID
      WHERE 
        LOWER(TRIM(c.component)) = LOWER(?)
        OR (c.category_id = ? AND c.package_id = ? AND LOWER(TRIM(c.component)) LIKE CONCAT('%', LOWER(?), '%'))
      ORDER BY 
        CASE 
          WHEN LOWER(TRIM(c.component)) = LOWER(?) AND COALESCE(c.package_id, -1) = COALESCE(?, -1) AND COALESCE(c.category_id, -1) = COALESCE(?, -1) THEN 1
          WHEN LOWER(TRIM(c.component)) = LOWER(?) THEN 2
          ELSE 3
        END ASC
      LIMIT 5
    `;

    const [rows] = await pool.query(query, [
      trimmedName, parsedPkgId, parsedCatId,
      trimmedName,
      trimmedName,
      parsedCatId, parsedPkgId, trimmedName,
      trimmedName, parsedPkgId, parsedCatId,
      trimmedName
    ]);

    res.json({
      exists: rows.length > 0,
      matches: rows
    });
  } catch (error) {
    console.error('Error checking existing component:', error);
    res.status(500).json({ error: 'Failed to check existing components', details: error.message });
  }
});

// GET /api/components/template-csv - download CSV import template
router.get('/template-csv', (req, res) => {
  const csvHeader = 'component,category,package,marking,shortDescription,description,qty,minQty,storage,isSmd,pins\r\n';
  const csvRows = [
    'STM32F401CDU6,Microcontrollers,UFQFPN-48,32F401CD,"ARM Cortex-M4 MCU 84MHz, 384KB Flash",General purpose 32-bit MCU,15,5,Box A1,1,48',
    'NE555P,Analog ICs,DIP-08,NE555,Precision Timer Single,Standard 555 precision timer oscillator,50,10,Drawer 2,0,8',
    'GRM188R71H104KA93D,Capacitors,0603,,"0.1uF 50V X7R 10% Ceramic Capacitor",MLCC ceramic capacitor,500,100,Reel 12,1,2',
    'AMS1117-3.3,Voltage Regulators,SOT-223,AMS1117-3.3,3.3V 1A LDO Linear Voltage Regulator,Low dropout linear voltage regulator,25,10,Box B3,1,4'
  ].join('\r\n');

  const csvContent = '\uFEFF' + csvHeader + csvRows;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="components_template.csv"');
  res.send(csvContent);
});

// POST /api/components/import-csv - import components with category/package mapping and duplicate handling
router.post('/import-csv', async (req, res) => {
  const {
    components = [],
    categoryMappings = [],
    packageMappings = [],
    duplicateHandling = 'skip'
  } = req.body;

  if (!Array.isArray(components) || components.length === 0) {
    return res.status(400).json({ error: 'No components provided for import' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let createdCategoriesCount = 0;
    let createdPackagesCount = 0;
    let importedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors = [];

    // 1. Resolve Category Mappings
    const categoryLookup = new Map();
    const [allCategories] = await conn.query('SELECT ID, category FROM i_categories');
    const existingCatByName = new Map();
    for (const c of allCategories) {
      if (c.category) existingCatByName.set(c.category.trim().toLowerCase(), c.ID);
    }

    const catMapList = Array.isArray(categoryMappings)
      ? categoryMappings
      : Object.entries(categoryMappings).map(([k, v]) => ({ csvCategory: k, ...v }));

    for (const m of catMapList) {
      const origKey = (m.csvCategory || '').trim().toLowerCase();
      if (!origKey) continue;

      if (m.action === 'skip') {
        categoryLookup.set(origKey, null);
      } else if (m.action === 'existing' && m.categoryId) {
        categoryLookup.set(origKey, parseInt(m.categoryId, 10));
      } else if (m.action === 'create') {
        const catName = (m.newCategoryName || m.csvCategory || '').trim();
        if (catName) {
          const lowerName = catName.toLowerCase();
          if (existingCatByName.has(lowerName)) {
            categoryLookup.set(origKey, existingCatByName.get(lowerName));
          } else {
            const [catRes] = await conn.query('INSERT INTO i_categories (category) VALUES (?)', [catName]);
            const newCatId = catRes.insertId;
            existingCatByName.set(lowerName, newCatId);
            categoryLookup.set(origKey, newCatId);
            createdCategoriesCount++;
          }
        }
      }
    }

    // 2. Resolve Package Mappings
    const packageLookup = new Map();
    const [allPackages] = await conn.query('SELECT ID, package, pinQuantity, isSmd FROM i_packages');
    const existingPkgByName = new Map();
    for (const p of allPackages) {
      if (p.package) existingPkgByName.set(p.package.trim().toLowerCase(), p.ID);
    }

    const pkgMapList = Array.isArray(packageMappings)
      ? packageMappings
      : Object.entries(packageMappings).map(([k, v]) => ({ csvPackage: k, ...v }));

    for (const m of pkgMapList) {
      const origKey = (m.csvPackage || '').trim().toLowerCase();
      if (!origKey) continue;

      if (m.action === 'skip') {
        packageLookup.set(origKey, 28);
      } else if (m.action === 'existing' && m.packageId) {
        packageLookup.set(origKey, parseInt(m.packageId, 10));
      } else if (m.action === 'create') {
        const pkgName = (m.newPackageName || m.csvPackage || '').trim();
        if (pkgName) {
          const lowerPkg = pkgName.toLowerCase();
          if (existingPkgByName.has(lowerPkg)) {
            packageLookup.set(origKey, existingPkgByName.get(lowerPkg));
          } else {
            const pinQty = m.pinQuantity !== undefined && m.pinQuantity !== null && m.pinQuantity !== ''
              ? parseInt(m.pinQuantity, 10) : (m.pins ? parseInt(m.pins, 10) : 0);
            const smdVal = (m.isSmd === true || m.isSmd === 1 || m.isSmd === '1' || String(m.isSmd).toLowerCase() === 'true' || String(m.isSmd).toLowerCase() === 'smd') ? 1 : 0;
            const [pkgRes] = await conn.query(
              'INSERT INTO i_packages (package, pinQuantity, isSmd, drawingURL) VALUES (?, ?, ?, ?)',
              [pkgName, isNaN(pinQty) ? 0 : pinQty, smdVal, null]
            );
            const newPkgId = pkgRes.insertId;
            existingPkgByName.set(lowerPkg, newPkgId);
            packageLookup.set(origKey, newPkgId);
            createdPackagesCount++;
          }
        }
      }
    }

    // 3. Cache Storages
    const [allStorages] = await conn.query('SELECT ID, storage FROM i_storages');
    const storageLookup = new Map();
    for (const s of allStorages) {
      if (s.storage) storageLookup.set(s.storage.trim().toLowerCase(), s.ID);
    }

    // 4. Process each component
    for (let i = 0; i < components.length; i++) {
      const row = components[i];
      const compName = (row.component || '').trim();
      if (!compName) {
        errors.push({ row: i + 1, error: 'Empty component name' });
        continue;
      }

      // Resolve category ID
      let categoryId = null;
      if (row.categoryId) {
        categoryId = parseInt(row.categoryId, 10);
      } else if (row.category || row.categoryName) {
        const rawCat = (row.category || row.categoryName).trim().toLowerCase();
        if (categoryLookup.has(rawCat)) {
          categoryId = categoryLookup.get(rawCat);
        } else if (existingCatByName.has(rawCat)) {
          categoryId = existingCatByName.get(rawCat);
        }
      }

      // Resolve package ID
      let packageId = 28;
      if (row.packageId) {
        packageId = parseInt(row.packageId, 10);
      } else if (row.package || row.packageName) {
        const rawPkg = (row.package || row.packageName).trim().toLowerCase();
        if (packageLookup.has(rawPkg)) {
          packageId = packageLookup.get(rawPkg);
        } else if (existingPkgByName.has(rawPkg)) {
          packageId = existingPkgByName.get(rawPkg);
        }
      }

      // Resolve storage ID
      let storageId = null;
      const rawStorage = (row.storage || row.storageName || '').trim();
      if (rawStorage) {
        const lowerStorage = rawStorage.toLowerCase();
        if (storageLookup.has(lowerStorage)) {
          storageId = storageLookup.get(lowerStorage);
        } else {
          const [storeRes] = await conn.query('INSERT INTO i_storages (storage) VALUES (?)', [rawStorage]);
          storageId = storeRes.insertId;
          storageLookup.set(lowerStorage, storageId);
        }
      } else if (row.storageId) {
        storageId = parseInt(row.storageId, 10) || null;
      }

      const qty = parseInt(row.qty, 10) || 0;
      const minQty = parseInt(row.minQty, 10) || 0;
      const description = (row.description || '').trim();
      const shortDescription = (row.shortDescription || '').trim();
      const marking = (row.marking || '').trim();
      const datasheetURL = (row.datasheetURL || '').trim() || null;

      // Duplicate check by component name (case-insensitive)
      const [existing] = await conn.query(
        'SELECT ID, component, qty FROM i_components WHERE LOWER(TRIM(component)) = LOWER(TRIM(?))',
        [compName]
      );

      if (existing.length > 0) {
        const existingComp = existing[0];
        if (duplicateHandling === 'skip') {
          skippedCount++;
          continue;
        } else if (duplicateHandling === 'updateStock') {
          if (qty > 0) {
            await conn.query('UPDATE i_components SET qty = qty + ? WHERE ID = ?', [qty, existingComp.ID]);
            if (storageId) {
              const [wRows] = await conn.query(
                'SELECT id, quantity FROM t_warehouse WHERE componentId = ? AND storageId = ?',
                [existingComp.ID, storageId]
              );
              if (wRows.length > 0) {
                await conn.query('UPDATE t_warehouse SET quantity = quantity + ? WHERE id = ?', [qty, wRows[0].id]);
              } else {
                await conn.query('INSERT INTO t_warehouse (componentId, storageId, quantity) VALUES (?, ?, ?)', [
                  existingComp.ID,
                  storageId,
                  qty
                ]);
              }
            }
          }
          updatedCount++;
          continue;
        }
        // If 'createAnyway', fall through to insert
      }

      // Insert new component
      const [insertRes] = await conn.query(
        `INSERT INTO i_components 
         (component, category_id, package_id, description, shortDescription, marking, datasheetURL, photoURL, qty, minQty)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          compName,
          categoryId,
          packageId,
          description,
          shortDescription,
          marking,
          datasheetURL,
          null,
          qty,
          minQty
        ]
      );

      const newCompId = insertRes.insertId;

      if (qty > 0 && storageId) {
        await conn.query(
          'INSERT INTO t_warehouse (componentId, storageId, quantity) VALUES (?, ?, ?)',
          [newCompId, storageId, qty]
        );
      }

      importedCount++;
    }

    await conn.commit();

    res.json({
      success: true,
      importedCount,
      updatedCount,
      skippedCount,
      createdCategoriesCount,
      createdPackagesCount,
      errors
    });
  } catch (error) {
    await conn.rollback();
    console.error('Error importing components:', error);
    res.status(500).json({ error: 'Failed to import components', details: error.message });
  } finally {
    conn.release();
  }
});

// POST /api/components/export - export components and media to ZIP
router.post('/export', async (req, res) => {
  try {
    const ids = req.body?.ids || [];
    await exportComponentsToZip(ids, pool, mediaDir, res);
  } catch (error) {
    console.error('Error exporting components:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to export components', details: error.message });
    }
  }
});

// GET /api/components/export - export components and media to ZIP via query params
router.get('/export', async (req, res) => {
  try {
    const rawIds = req.query?.ids ? req.query.ids.split(',') : [];
    await exportComponentsToZip(rawIds, pool, mediaDir, res);
  } catch (error) {
    console.error('Error exporting components:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to export components', details: error.message });
    }
  }
});

// POST /api/components/import/preview - upload and parse components export package (.zip / .json)
router.post('/import/preview', (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      console.error('Components import upload error:', err);
      return res.status(400).json({ error: err.message || 'File upload failed' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a components export .zip or .json file' });
    }

    try {
      const previewData = await parseComponentsExportPackage(
        req.file.buffer,
        req.file.originalname,
        pool,
        mediaDir
      );
      res.json(previewData);
    } catch (parseError) {
      console.error('Error parsing components export package:', parseError);
      res.status(400).json({
        error: 'Failed to parse components package',
        details: parseError.message
      });
    }
  });
});

// POST /api/components/import/execute - execute components and packages import
router.post('/import/execute', async (req, res) => {
  try {
    const result = await executeComponentsImport(req.body, pool, mediaDir);
    res.status(201).json(result);
  } catch (importError) {
    console.error('Error executing components import:', importError);
    res.status(500).json({
      error: 'Failed to import components',
      details: importError.message
    });
  }
});

// GET /api/components/:id - single component details + warehouse stock breakdown
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        c.ID,
        c.component,
        c.category_id,
        c.package_id,
        c.vendor_id,
        c.group_id,
        c.description,
        c.shortDescription,
        c.marking,
        c.datasheetURL,
        c.photoURL,
        c.qty,
        COALESCE(c.minQty, 0) AS minQty,
        cat.category,
        pkg.package,
        pkg.pinQuantity,
        pkg.isSmd,
        pkg.drawingURL,
        v.name AS vendorName,
        v.website AS vendorWebsite,
        compg.name AS compatibilityGroupName
      FROM i_components c
      LEFT JOIN i_categories cat ON c.category_id = cat.ID
      LEFT JOIN i_packages pkg ON c.package_id = pkg.ID
      LEFT JOIN i_vendors v ON c.vendor_id = v.id
      LEFT JOIN i_component_groups compg ON c.group_id = compg.id
      WHERE c.ID = ?
    `, [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Component not found' });
    }

    const component = rows[0];

    // Fetch warehouse allocations
    const [warehouseRows] = await pool.query(`
      SELECT w.id, w.storageId, s.storage, w.quantity
      FROM t_warehouse w
      LEFT JOIN i_storages s ON w.storageId = s.ID
      WHERE w.componentId = ?
    `, [req.params.id]);

    component.warehouse = warehouseRows;

    // Fetch purchase orders history
    const [orderRows] = await pool.query(`
      SELECT 
        id,
        componentId,
        price,
        convertedPrice,
        currency,
        qty,
        date,
        url,
        details,
        status,
        deliveredDate,
        storageId
      FROM t_orders
      WHERE componentId = ?
      ORDER BY date DESC, id DESC
    `, [req.params.id]);

    const defaultCurrency = await currencyService.getDefaultCurrency();
    const allRates = await currencyService.getAllRates();

    let totalQtyPurchased = 0;
    let totalSpent = 0;
    const orders = orderRows.map(o => {
      const orderQty = o.qty != null ? Number(o.qty) : 0;
      const conv = currencyService.convertOrderPrice(o, allRates, defaultCurrency);
      if (o.status !== 'cancelled') {
        totalQtyPurchased += orderQty;
        totalSpent += conv.totalCost;
      }
      return {
        id: o.id,
        componentId: o.componentId,
        currency: conv.currency,
        originalPrice: conv.originalPrice,
        originalTotalCost: conv.originalTotalCost,
        price: conv.price, // in defaultCurrency
        totalCost: conv.totalCost, // in defaultCurrency
        exchangeRate: conv.exchangeRate,
        exchangeRateDate: conv.exchangeRateDate,
        qty: orderQty,
        date: o.date,
        url: o.url || '',
        details: o.details || '',
        status: o.status || 'delivered',
        deliveredDate: o.deliveredDate || null,
        storageId: o.storageId || null
      };
    });

    const activeOrders = orders.filter(o => o.status !== 'cancelled');
    const latestOrder = activeOrders.length > 0 ? activeOrders[0] : (orders.length > 0 ? orders[0] : null);
    const latestPrice = latestOrder ? latestOrder.price : null;
    const avgPrice = totalQtyPurchased > 0 
      ? Math.round((totalSpent / totalQtyPurchased) * 10000) / 10000 
      : (latestPrice ?? null);

    component.latestPrice = latestPrice;
    component.defaultCurrency = defaultCurrency;
    component.pricing = {
      defaultCurrency,
      latestPrice,
      latestOrderCurrency: latestOrder?.currency || defaultCurrency,
      latestOrderOriginalPrice: latestOrder?.originalPrice ?? latestPrice,
      latestOrderDate: latestOrder?.date || null,
      latestOrderUrl: latestOrder?.url || null,
      latestOrderDetails: latestOrder?.details || null,
      avgPrice,
      totalQuantityPurchased: totalQtyPurchased,
      totalSpent: Math.round(totalSpent * 100) / 100,
      orderCount: orders.length,
      orders
    };

    // Fetch projects where component is used in BOM
    const [projects] = await pool.query(`
      SELECT 
        p.id,
        p.projectName,
        p.description,
        p.photoUrl,
        p.url,
        SUM(b.quantity) AS requiredQuantity,
        GROUP_CONCAT(NULLIF(TRIM(b.comment), '') SEPARATOR ', ') AS designators
      FROM t_bom b
      INNER JOIN i_projects p ON b.projectId = p.id
      WHERE b.componentId = ?
      GROUP BY p.id, p.projectName, p.description, p.photoUrl, p.url
      ORDER BY p.projectName ASC
    `, [req.params.id]);

    component.projects = projects.map(p => ({
      ...p,
      requiredQuantity: Number(p.requiredQuantity) || 1
    }));

    // Fetch custom field values
    const [customFieldRows] = await pool.query(`
      SELECT 
        cfv.fieldId,
        cfv.fieldValue,
        cfv.numValue,
        f.fieldName,
        f.fieldLabel,
        f.fieldType,
        f.unit,
        f.options
      FROM t_component_field_values cfv
      JOIN t_category_fields f ON cfv.fieldId = f.id
      WHERE cfv.componentId = ?
      ORDER BY f.sortOrder ASC, f.id ASC
    `, [req.params.id]);

    component.customFields = customFieldRows;

    // Fetch supplier purchase links (where to buy)
    const [linkRows] = await pool.query(`
      SELECT id, componentId, supplier, price, currency, url, comment, createdAt
      FROM t_component_links
      WHERE componentId = ?
      ORDER BY id DESC
    `, [req.params.id]);

    const todayStr = new Date().toISOString().slice(0, 10);
    component.supplierLinks = (linkRows || []).map(l => {
      const rawPrice = l.price != null ? Number(l.price) : 0;
      const linkCurr = (l.currency || defaultCurrency).toUpperCase();
      const rateInfo = currencyService.findNearestRate(allRates, linkCurr, defaultCurrency, todayStr);
      const convertedPrice = Math.round(rawPrice * rateInfo.rate * 10000) / 10000;
      return {
        id: l.id,
        componentId: l.componentId,
        supplier: l.supplier || '',
        price: rawPrice,
        currency: linkCurr,
        convertedPrice,
        url: l.url || '',
        comment: l.comment || '',
        createdAt: l.createdAt
      };
    });

    // Fetch compatible vendor variants sharing the same group_id
    component.compatibleComponents = [];
    if (component.group_id) {
      const [compatRows] = await pool.query(`
        SELECT
          c.ID,
          c.component,
          c.vendor_id,
          v.name AS vendorName,
          c.marking,
          c.qty,
          c.photoURL,
          c.datasheetURL,
          pkg.package
        FROM i_components c
        LEFT JOIN i_vendors v ON c.vendor_id = v.id
        LEFT JOIN i_packages pkg ON c.package_id = pkg.ID
        WHERE c.group_id = ? AND c.ID != ?
        ORDER BY c.qty DESC, v.name ASC, c.component ASC
      `, [component.group_id, component.ID]);
      component.compatibleComponents = compatRows;
    }

    res.json(component);
  } catch (error) {
    console.error('Error fetching component:', error);
    res.status(500).json({ error: 'Failed to fetch component', details: error.message });
  }
});

/**
 * Helper to save custom field values for a component
 */
async function saveComponentCustomFields(executor, componentId, customFields) {
  if (customFields === undefined) return;
  
  await executor.query('DELETE FROM t_component_field_values WHERE componentId = ?', [componentId]);

  if (!customFields) return;

  let entries = [];
  if (Array.isArray(customFields)) {
    entries = customFields.map(cf => {
      const fId = parseInt(cf.fieldId || cf.id, 10);
      const val = cf.fieldValue !== undefined && cf.fieldValue !== null ? String(cf.fieldValue).trim() : (cf.value !== undefined && cf.value !== null ? String(cf.value).trim() : '');
      const numVal = cf.numValue !== undefined && cf.numValue !== null && !isNaN(parseFloat(cf.numValue)) 
        ? parseFloat(cf.numValue) 
        : (!isNaN(parseFloat(val)) && val !== '' ? parseFloat(val) : null);
      return {
        fieldId: fId,
        fieldValue: val,
        numValue: numVal
      };
    }).filter(x => !isNaN(x.fieldId) && x.fieldValue !== '');
  } else if (typeof customFields === 'object') {
    for (const [key, val] of Object.entries(customFields)) {
      const fieldId = parseInt(key, 10);
      if (isNaN(fieldId) || val === null || val === undefined) continue;
      const strVal = String(val).trim();
      if (strVal === '') continue;
      const numVal = !isNaN(parseFloat(strVal)) ? parseFloat(strVal) : null;
      entries.push({
        fieldId,
        fieldValue: strVal,
        numValue: numVal
      });
    }
  }

  // Deduplicate by fieldId to prevent unique key violation
  const uniqueMap = new Map();
  for (const entry of entries) {
    uniqueMap.set(entry.fieldId, entry);
  }

  if (uniqueMap.size === 0) return;

  // Validate that fieldIds actually exist in t_category_fields
  const fieldIds = Array.from(uniqueMap.keys());
  const placeholders = fieldIds.map(() => '?').join(', ');
  const [validFields] = await executor.query(
    `SELECT id FROM t_category_fields WHERE id IN (${placeholders})`,
    fieldIds
  );
  const validFieldIds = new Set((validFields || []).map(f => Number(f.id)));

  for (const entry of uniqueMap.values()) {
    if (!validFieldIds.has(Number(entry.fieldId))) {
      continue;
    }
    await executor.query(
      'INSERT INTO t_component_field_values (componentId, fieldId, fieldValue, numValue) VALUES (?, ?, ?, ?)',
      [componentId, entry.fieldId, entry.fieldValue, entry.numValue]
    );
  }
}

// POST /api/components - create component
router.post('/', async (req, res) => {
  const {
    component,
    category_id = null,
    package_id = 28,
    vendor_id = null,
    group_id = null,
    description = '',
    shortDescription = '',
    marking = '',
    datasheetURL = null,
    photoURL = null,
    qty = 0,
    minQty = 0,
    storageId = null,
    customFields
  } = req.body;

  if (!component || !component.trim()) {
    return res.status(400).json({ error: 'Component name is required' });
  }

  const parsedQty = parseInt(qty, 10) || 0;
  const parsedMinQty = minQty !== undefined && minQty !== null ? (parseInt(minQty, 10) || 0) : 0;
  const parsedCategoryId = category_id ? parseInt(category_id, 10) : null;
  const parsedPackageId = package_id ? parseInt(package_id, 10) : 28;
  const parsedVendorId = vendor_id ? parseInt(vendor_id, 10) : null;
  const parsedGroupId = group_id ? parseInt(group_id, 10) : null;

  try {
    const [result] = await pool.query(
      `INSERT INTO i_components 
       (component, category_id, package_id, vendor_id, group_id, description, shortDescription, marking, datasheetURL, photoURL, qty, minQty)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        component.trim(),
        parsedCategoryId,
        parsedPackageId,
        parsedVendorId,
        parsedGroupId,
        description ? description.trim() : '',
        shortDescription ? shortDescription.trim() : '',
        marking ? marking.trim() : '',
        datasheetURL ? datasheetURL.trim() : null,
        photoURL ? photoURL.trim() : null,
        parsedQty,
        parsedMinQty
      ]
    );

    const componentId = result.insertId;

    // If initial stock and storageId provided, allocate to t_warehouse
    if (parsedQty > 0 && storageId) {
      const parsedStorageId = parseInt(storageId, 10);
      if (!isNaN(parsedStorageId)) {
        await pool.query(
          'INSERT INTO t_warehouse (componentId, storageId, quantity) VALUES (?, ?, ?)',
          [componentId, parsedStorageId, parsedQty]
        );
      }
    }

    // Save custom fields if provided
    if (customFields) {
      await saveComponentCustomFields(pool, componentId, customFields);
    }

    res.status(201).json({
      id: componentId,
      component: component.trim(),
      category_id: parsedCategoryId,
      package_id: parsedPackageId,
      description,
      shortDescription,
      marking,
      datasheetURL,
      photoURL,
      qty: parsedQty,
      minQty: parsedMinQty
    });
  } catch (error) {
    console.error('Error creating component:', error);
    res.status(500).json({ error: 'Failed to create component', details: error.message });
  }
});

// POST /api/components/bulk-update - Bulk update multiple components
router.post('/bulk-update', async (req, res) => {
  const { componentIds, updates = {}, applyFields = {}, fieldMappings = [] } = req.body;

  if (!Array.isArray(componentIds) || componentIds.length === 0) {
    return res.status(400).json({ error: 'componentIds must be a non-empty array' });
  }

  const validIds = componentIds.map(x => parseInt(x, 10)).filter(x => !isNaN(x) && x > 0);
  if (validIds.length === 0) {
    return res.status(400).json({ error: 'No valid component IDs provided' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let setClauses = [];
    let params = [];

    if (applyFields.category && updates.category_id !== undefined) {
      setClauses.push('category_id = ?');
      params.push(updates.category_id ? parseInt(updates.category_id, 10) : null);
    }

    if (applyFields.package && updates.package_id !== undefined) {
      setClauses.push('package_id = ?');
      params.push(updates.package_id ? parseInt(updates.package_id, 10) : null);
    }

    if (applyFields.photo && updates.photoURL !== undefined) {
      setClauses.push('photoURL = ?');
      params.push(updates.photoURL ? String(updates.photoURL).trim() : null);
    }

    if (applyFields.datasheet && updates.datasheetURL !== undefined) {
      setClauses.push('datasheetURL = ?');
      params.push(updates.datasheetURL ? String(updates.datasheetURL).trim() : null);
    }

    if (setClauses.length > 0) {
      const placeholders = validIds.map(() => '?').join(', ');
      const sql = `UPDATE i_components SET ${setClauses.join(', ')} WHERE ID IN (${placeholders})`;
      await conn.query(sql, [...params, ...validIds]);
    }

    // Custom field migrations when category changes
    if (applyFields.category && updates.category_id !== undefined && Array.isArray(fieldMappings) && fieldMappings.length > 0) {
      const placeholders = validIds.map(() => '?').join(', ');
      for (const mapping of fieldMappings) {
        const sourceFieldId = parseInt(mapping.sourceFieldId, 10);
        const targetFieldId = mapping.targetFieldId ? parseInt(mapping.targetFieldId, 10) : null;
        const action = mapping.action;

        if (action === 'map' && targetFieldId && !isNaN(sourceFieldId) && !isNaN(targetFieldId)) {
          const [rowsWithSource] = await conn.query(
            `SELECT componentId FROM t_component_field_values WHERE fieldId = ? AND componentId IN (${placeholders})`,
            [sourceFieldId, ...validIds]
          );
          if (rowsWithSource.length > 0) {
            const compIdsWithSource = rowsWithSource.map(r => r.componentId);
            const subPlaceholders = compIdsWithSource.map(() => '?').join(', ');
            await conn.query(
              `DELETE FROM t_component_field_values WHERE fieldId = ? AND componentId IN (${subPlaceholders})`,
              [targetFieldId, ...compIdsWithSource]
            );
            await conn.query(
              `UPDATE t_component_field_values SET fieldId = ? WHERE fieldId = ? AND componentId IN (${subPlaceholders})`,
              [targetFieldId, sourceFieldId, ...compIdsWithSource]
            );
          }
        } else if (action === 'delete' && !isNaN(sourceFieldId)) {
          await conn.query(
            `DELETE FROM t_component_field_values WHERE fieldId = ? AND componentId IN (${placeholders})`,
            [sourceFieldId, ...validIds]
          );
        }
      }
    }

    // Custom specification fields
    if (applyFields.customFields && updates.customFields && typeof updates.customFields === 'object') {
      const activeFieldIds = Array.isArray(applyFields.customFields)
        ? applyFields.customFields.map(x => parseInt(x, 10)).filter(x => !isNaN(x))
        : Object.keys(applyFields.customFields)
            .filter(k => !!applyFields.customFields[k])
            .map(x => parseInt(x, 10))
            .filter(x => !isNaN(x));

      for (const fieldId of activeFieldIds) {
        const val = updates.customFields[fieldId];
        const placeholders = validIds.map(() => '?').join(', ');
        
        // Remove old values for this field across the selected components
        await conn.query(
          `DELETE FROM t_component_field_values WHERE fieldId = ? AND componentId IN (${placeholders})`,
          [fieldId, ...validIds]
        );

        // If new value provided, insert it for all selected components
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          const strVal = String(val).trim();
          const numVal = !isNaN(parseFloat(strVal)) ? parseFloat(strVal) : null;
          for (const cId of validIds) {
            await conn.query(
              'INSERT INTO t_component_field_values (componentId, fieldId, fieldValue, numValue) VALUES (?, ?, ?, ?)',
              [cId, fieldId, strVal, numVal]
            );
          }
        }
      }
    }

    await conn.commit();
    res.json({
      success: true,
      updatedCount: validIds.length,
      componentIds: validIds
    });
  } catch (error) {
    await conn.rollback();
    console.error('Error in bulk-update components:', error);
    res.status(500).json({ error: 'Failed to bulk update components', details: error.message });
  } finally {
    conn.release();
  }
});

function parseValidComponentIds(componentIds) {
  if (!Array.isArray(componentIds)) return [];
  const unique = new Set();
  for (const raw of componentIds) {
    const num = Number(raw);
    if (Number.isInteger(num) && num > 0) {
      unique.add(num);
    }
  }
  return Array.from(unique);
}

// POST /api/components/bulk-usage - check project BOM usage for multiple components
router.post('/bulk-usage', async (req, res) => {
  const validIds = parseValidComponentIds(req.body?.componentIds);
  if (validIds.length === 0) {
    return res.status(400).json({ error: 'componentIds must be a non-empty array of valid IDs' });
  }

  try {
    const placeholders = validIds.map(() => '?').join(', ');

    const [compRows] = await pool.query(
      `SELECT ID, component, shortDescription, marking, photoURL, qty
       FROM i_components
       WHERE ID IN (${placeholders})`,
      validIds
    );
    const compMap = new Map(compRows.map(c => [Number(c.ID), c]));

    const [usageRows] = await pool.query(`
      SELECT
        b.componentId,
        p.id AS projectId,
        p.projectName,
        p.description,
        p.photoUrl,
        p.url,
        SUM(b.quantity) AS requiredQuantity,
        GROUP_CONCAT(NULLIF(TRIM(b.comment), '') SEPARATOR ', ') AS designators
      FROM t_bom b
      INNER JOIN i_projects p ON b.projectId = p.id
      WHERE b.componentId IN (${placeholders})
      GROUP BY b.componentId, p.id, p.projectName, p.description, p.photoUrl, p.url
      ORDER BY p.projectName ASC
    `, validIds);

    const usedMap = new Map();
    for (const row of usageRows) {
      const cId = Number(row.componentId);
      if (!usedMap.has(cId)) {
        const comp = compMap.get(cId) || { ID: cId, component: `#${cId}` };
        usedMap.set(cId, {
          componentId: cId,
          component: comp.component,
          shortDescription: comp.shortDescription || '',
          marking: comp.marking || '',
          photoURL: comp.photoURL || '',
          qty: comp.qty ?? 0,
          projects: []
        });
      }
      usedMap.get(cId).projects.push({
        id: row.projectId,
        projectName: row.projectName,
        description: row.description,
        photoUrl: row.photoUrl,
        url: row.url,
        requiredQuantity: Number(row.requiredQuantity) || 1,
        designators: row.designators || ''
      });
    }

    const usedComponents = Array.from(usedMap.values()).sort((a, b) =>
      String(a.component || '').localeCompare(String(b.component || ''))
    );
    const usedComponentIds = usedComponents.map(u => u.componentId);
    const usedSet = new Set(usedComponentIds);
    const unusedComponentIds = validIds.filter(id => compMap.has(id) && !usedSet.has(id));

    res.json({
      totalRequested: validIds.length,
      usedComponents,
      usedComponentIds,
      unusedComponentIds
    });
  } catch (error) {
    console.error('Error checking bulk component usage:', error);
    res.status(500).json({ error: 'Failed to check bulk component usage', details: error.message });
  }
});

// POST /api/components/bulk-delete - delete multiple components with usage check and cascade
router.post('/bulk-delete', async (req, res) => {
  const validIds = parseValidComponentIds(req.body?.componentIds);
  const force = req.body?.force === true;

  if (validIds.length === 0) {
    return res.status(400).json({ error: 'componentIds must be a non-empty array of valid IDs' });
  }

  try {
    const placeholders = validIds.map(() => '?').join(', ');

    const [compRows] = await pool.query(
      `SELECT ID, component FROM i_components WHERE ID IN (${placeholders})`,
      validIds
    );
    if (compRows.length === 0) {
      return res.status(404).json({ error: 'No matching components found' });
    }
    const existingIds = compRows.map(r => Number(r.ID));
    const existingPlaceholders = existingIds.map(() => '?').join(', ');

    if (!force) {
      const [usedRows] = await pool.query(
        `SELECT DISTINCT componentId FROM t_bom WHERE componentId IN (${existingPlaceholders})`,
        existingIds
      );
      if (usedRows.length > 0) {
        return res.status(409).json({
          warning: true,
          message: `${usedRows.length} selected component(s) are used in project BOMs`,
          usedComponentIds: usedRows.map(r => Number(r.componentId))
        });
      }
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(`DELETE FROM t_bom WHERE componentId IN (${existingPlaceholders})`, existingIds);
      await conn.query(`DELETE FROM t_bom_substitutes WHERE componentId IN (${existingPlaceholders})`, existingIds);
      await conn.query(`DELETE FROM t_busket WHERE componentId IN (${existingPlaceholders})`, existingIds);
      await conn.query(`DELETE FROM t_warehouse WHERE componentId IN (${existingPlaceholders})`, existingIds);
      await conn.query(`DELETE FROM t_orders WHERE componentId IN (${existingPlaceholders})`, existingIds);
      await conn.query(`DELETE FROM t_component_links WHERE componentId IN (${existingPlaceholders})`, existingIds);
      await conn.query(`DELETE FROM t_production_items WHERE componentId IN (${existingPlaceholders})`, existingIds);
      await conn.query(`DELETE FROM t_component_field_values WHERE componentId IN (${existingPlaceholders})`, existingIds);
      await conn.query(`DELETE FROM i_components WHERE ID IN (${existingPlaceholders})`, existingIds);

      await conn.commit();

      res.json({
        success: true,
        deletedCount: existingIds.length,
        deletedIds: existingIds
      });
    } catch (dbErr) {
      await conn.rollback();
      throw dbErr;
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error('Error in bulk-delete components:', error);
    res.status(500).json({ error: 'Failed to bulk delete components', details: error.message });
  }
});

// PUT /api/components/:id - update component
router.put('/:id', async (req, res) => {
  const {
    component,
    category_id,
    package_id,
    vendor_id,
    group_id,
    description,
    shortDescription,
    marking,
    datasheetURL,
    photoURL,
    qty,
    minQty,
    storageId,
    customFields
  } = req.body;

  try {
    const parsedId = parseInt(req.params.id, 10);
    if (isNaN(parsedId)) {
      return res.status(400).json({ error: 'Invalid component ID' });
    }

    const parsedMinQty = minQty !== undefined && minQty !== null ? (parseInt(minQty, 10) || 0) : 0;
    const parsedQty = qty !== undefined && qty !== null ? (parseInt(qty, 10) || 0) : 0;
    const parsedCategoryId = category_id !== undefined ? (category_id ? parseInt(category_id, 10) : null) : undefined;
    const parsedPackageId = package_id !== undefined ? (package_id ? parseInt(package_id, 10) : 28) : undefined;
    const parsedVendorId = vendor_id !== undefined ? (vendor_id ? parseInt(vendor_id, 10) : null) : undefined;
    const parsedGroupId = group_id !== undefined ? (group_id ? parseInt(group_id, 10) : null) : undefined;

    let updateFields = [];
    let updateParams = [];

    if (component !== undefined) {
      updateFields.push('component = ?');
      updateParams.push(component ? component.trim() : '');
    }
    if (parsedCategoryId !== undefined) {
      updateFields.push('category_id = ?');
      updateParams.push(parsedCategoryId);
    }
    if (parsedPackageId !== undefined) {
      updateFields.push('package_id = ?');
      updateParams.push(parsedPackageId);
    }
    if (parsedVendorId !== undefined) {
      updateFields.push('vendor_id = ?');
      updateParams.push(parsedVendorId);
    }
    if (parsedGroupId !== undefined) {
      updateFields.push('group_id = ?');
      updateParams.push(parsedGroupId);
    }
    if (description !== undefined) {
      updateFields.push('description = ?');
      updateParams.push(description ? description.trim() : '');
    }
    if (shortDescription !== undefined) {
      updateFields.push('shortDescription = ?');
      updateParams.push(shortDescription ? shortDescription.trim() : '');
    }
    if (marking !== undefined) {
      updateFields.push('marking = ?');
      updateParams.push(marking ? marking.trim() : '');
    }
    if (datasheetURL !== undefined) {
      updateFields.push('datasheetURL = ?');
      updateParams.push(datasheetURL ? datasheetURL.trim() : null);
    }
    if (photoURL !== undefined) {
      updateFields.push('photoURL = ?');
      updateParams.push(photoURL ? photoURL.trim() : null);
    }
    if (qty !== undefined) {
      updateFields.push('qty = ?');
      updateParams.push(parsedQty);
    }
    if (minQty !== undefined) {
      updateFields.push('minQty = ?');
      updateParams.push(parsedMinQty);
    }

    if (updateFields.length > 0) {
      updateParams.push(parsedId);
      await pool.query(
        `UPDATE i_components SET ${updateFields.join(', ')} WHERE ID = ?`,
        updateParams
      );
    }

    // If storageId is provided, update or create t_warehouse entry
    if (storageId !== undefined && storageId !== null) {
      const parsedStorageId = parseInt(storageId, 10);
      if (!isNaN(parsedStorageId)) {
        const [existingWarehouse] = await pool.query(
          'SELECT id FROM t_warehouse WHERE componentId = ? LIMIT 1',
          [parsedId]
        );
        if (existingWarehouse.length > 0) {
          await pool.query(
            'UPDATE t_warehouse SET storageId = ? WHERE id = ?',
            [parsedStorageId, existingWarehouse[0].id]
          );
        } else {
          await pool.query(
            'INSERT INTO t_warehouse (componentId, storageId, quantity) VALUES (?, ?, ?)',
            [parsedId, parsedStorageId, parsedQty]
          );
        }
      }
    }

    // Save custom fields if provided
    if (customFields !== undefined) {
      await saveComponentCustomFields(pool, parsedId, customFields);
    }

    res.json({ success: true, id: parsedId, minQty: parsedMinQty });
  } catch (error) {
    console.error('Error updating component:', error);
    res.status(500).json({ error: 'Failed to update component', details: error.message });
  }
});

// PATCH /api/components/:id/min-qty - quickly update minimal acceptable quantity
router.patch('/:id/min-qty', async (req, res) => {
  const { minQty } = req.body;
  const parsed = parseInt(minQty, 10);
  if (isNaN(parsed) || parsed < 0) {
    return res.status(400).json({ error: 'minQty must be a non-negative integer' });
  }
  try {
    await pool.query('UPDATE i_components SET minQty = ? WHERE ID = ?', [parsed, req.params.id]);
    res.json({ success: true, id: req.params.id, minQty: parsed });
  } catch (error) {
    console.error('Error updating component minQty:', error);
    res.status(500).json({ error: 'Failed to update minimal quantity', details: error.message });
  }
});

// PATCH /api/components/:id/qty - quickly update in stock quantity
router.patch('/:id/qty', async (req, res) => {
  const { qty } = req.body;
  const parsed = parseInt(qty, 10);
  if (isNaN(parsed) || parsed < 0) {
    return res.status(400).json({ error: 'qty must be a non-negative integer' });
  }
  try {
    await pool.query('UPDATE i_components SET qty = ? WHERE ID = ?', [parsed, req.params.id]);
    res.json({ success: true, id: req.params.id, qty: parsed });
  } catch (error) {
    console.error('Error updating component qty:', error);
    res.status(500).json({ error: 'Failed to update stock quantity', details: error.message });
  }
});

// PATCH /api/components/:id/inline - quickly update a single standard component field
router.patch('/:id/inline', async (req, res) => {
  const componentId = parseInt(req.params.id, 10);
  if (isNaN(componentId)) {
    return res.status(400).json({ error: 'Invalid component ID' });
  }

  const { field, value } = req.body || {};
  const allowedFields = new Set([
    'component',
    'marking',
    'category_id',
    'package_id',
    'vendor_id',
    'group_id',
    'shortDescription',
    'description',
    'datasheetURL',
    'qty',
    'minQty'
  ]);

  if (!field || !allowedFields.has(field)) {
    return res.status(400).json({ error: 'Unsupported or non-editable field' });
  }

  let dbVal = null;
  if (field === 'component') {
    const trimmed = value !== null && value !== undefined ? String(value).trim() : '';
    if (!trimmed) {
      return res.status(400).json({ error: 'Component name cannot be empty' });
    }
    dbVal = trimmed;
  } else if (field === 'marking' || field === 'shortDescription' || field === 'description') {
    dbVal = value !== null && value !== undefined ? String(value).trim() : '';
  } else if (field === 'datasheetURL') {
    const trimmed = value !== null && value !== undefined ? String(value).trim() : '';
    dbVal = trimmed || null;
  } else if (field === 'category_id' || field === 'vendor_id' || field === 'group_id') {
    if (value === null || value === undefined || value === '') {
      dbVal = null;
    } else {
      const parsed = parseInt(value, 10);
      if (isNaN(parsed)) {
        return res.status(400).json({ error: `Invalid integer value for ${field}` });
      }
      dbVal = parsed;
    }
  } else if (field === 'package_id') {
    if (value === null || value === undefined || value === '') {
      dbVal = 28;
    } else {
      const parsed = parseInt(value, 10);
      if (isNaN(parsed)) {
        return res.status(400).json({ error: 'Invalid integer value for package_id' });
      }
      dbVal = parsed;
    }
  } else if (field === 'qty' || field === 'minQty') {
    const parsed = parseInt(value, 10);
    if (isNaN(parsed) || parsed < 0) {
      return res.status(400).json({ error: `${field} must be a non-negative integer` });
    }
    dbVal = parsed;
  }

  try {
    const [existing] = await pool.query('SELECT ID FROM i_components WHERE ID = ?', [componentId]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Component not found' });
    }

    await pool.query(`UPDATE i_components SET ${field} = ? WHERE ID = ?`, [dbVal, componentId]);

    const [rows] = await pool.query(`
      SELECT 
        c.ID,
        c.component,
        c.category_id,
        c.package_id,
        c.vendor_id,
        c.group_id,
        c.description,
        c.shortDescription,
        c.marking,
        c.datasheetURL,
        c.photoURL,
        c.qty,
        COALESCE(c.minQty, 0) AS minQty,
        cat.category,
        pkg.package,
        pkg.pinQuantity,
        pkg.isSmd,
        pkg.drawingURL,
        v.name AS vendorName,
        compg.name AS compatibilityGroupName
      FROM i_components c
      LEFT JOIN i_categories cat ON c.category_id = cat.ID
      LEFT JOIN i_packages pkg ON c.package_id = pkg.ID
      LEFT JOIN i_vendors v ON c.vendor_id = v.id
      LEFT JOIN i_component_groups compg ON c.group_id = compg.id
      WHERE c.ID = ?
    `, [componentId]);

    res.json({ success: true, component: rows[0] });
  } catch (error) {
    console.error('Error updating component inline field:', error);
    res.status(500).json({ error: 'Failed to update component field', details: error.message });
  }
});

// PATCH /api/components/:id/custom-fields/:fieldId - quickly upsert or clear a single custom attribute value
router.patch('/:id/custom-fields/:fieldId', async (req, res) => {
  const componentId = parseInt(req.params.id, 10);
  const fieldId = parseInt(req.params.fieldId, 10);
  if (isNaN(componentId) || isNaN(fieldId)) {
    return res.status(400).json({ error: 'Invalid component ID or field ID' });
  }

  const { value } = req.body || {};

  try {
    const [compRows] = await pool.query('SELECT ID FROM i_components WHERE ID = ?', [componentId]);
    if (compRows.length === 0) {
      return res.status(404).json({ error: 'Component not found' });
    }

    const [fieldRows] = await pool.query(
      'SELECT id, categoryId, fieldName, fieldLabel, fieldType, unit, options FROM t_category_fields WHERE id = ?',
      [fieldId]
    );
    if (fieldRows.length === 0) {
      return res.status(404).json({ error: 'Custom field not found' });
    }
    const fieldDef = fieldRows[0];

    const strVal = value !== null && value !== undefined ? String(value).trim() : '';
    if (strVal === '') {
      await pool.query(
        'DELETE FROM t_component_field_values WHERE componentId = ? AND fieldId = ?',
        [componentId, fieldId]
      );
      return res.json({ success: true, deleted: true, fieldId });
    }

    const parsedNum = parseFloat(strVal);
    const numValue = !isNaN(parsedNum) ? parsedNum : null;

    const [existingVal] = await pool.query(
      'SELECT id FROM t_component_field_values WHERE componentId = ? AND fieldId = ?',
      [componentId, fieldId]
    );

    if (existingVal.length > 0) {
      await pool.query(
        'UPDATE t_component_field_values SET fieldValue = ?, numValue = ? WHERE id = ?',
        [strVal, numValue, existingVal[0].id]
      );
    } else {
      await pool.query(
        'INSERT INTO t_component_field_values (componentId, fieldId, fieldValue, numValue) VALUES (?, ?, ?, ?)',
        [componentId, fieldId, strVal, numValue]
      );
    }

    res.json({
      success: true,
      deleted: false,
      field: {
        componentId,
        fieldId,
        fieldValue: strVal,
        numValue,
        fieldName: fieldDef.fieldName,
        fieldLabel: fieldDef.fieldLabel,
        fieldType: fieldDef.fieldType,
        unit: fieldDef.unit,
        options: fieldDef.options
      }
    });
  } catch (error) {
    console.error('Error updating component custom field:', error);
    res.status(500).json({ error: 'Failed to update custom attribute', details: error.message });
  }
});

// POST /api/components/orders/:orderId/deliver - Confirm delivery of an order
router.post('/orders/:orderId/deliver', async (req, res) => {
  const orderId = req.params.orderId;
  const {
    deliveryDate = new Date().toISOString().slice(0, 10),
    qty,
    storageId = null,
    addToStock = true
  } = req.body;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [orderRows] = await conn.query(
      `SELECT o.*, c.component, c.qty AS currentStock 
       FROM t_orders o 
       JOIN i_components c ON o.componentId = c.ID 
       WHERE o.id = ?`,
      [orderId]
    );

    if (orderRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Order not found' });
    }

    const order = orderRows[0];
    const componentId = order.componentId;
    const deliveredQty = qty !== undefined && parseInt(qty, 10) > 0
      ? parseInt(qty, 10)
      : order.qty;
    const targetStorageId = (storageId !== null && storageId !== undefined && !isNaN(parseInt(storageId, 10)))
      ? parseInt(storageId, 10)
      : order.storageId;

    const finalDeliveryDate = deliveryDate ? String(deliveryDate).split('T')[0] : new Date().toISOString().split('T')[0];

    // 1. Update t_orders
    await conn.query(
      'UPDATE t_orders SET status = ?, deliveredDate = ?, storageId = ? WHERE id = ?',
      ['delivered', finalDeliveryDate, targetStorageId || null, orderId]
    );

    // 2. Update stock if requested
    let newStock = order.currentStock || 0;
    if (addToStock) {
      await conn.query(
        'UPDATE i_components SET qty = COALESCE(qty, 0) + ? WHERE ID = ?',
        [deliveredQty, componentId]
      );
      newStock += deliveredQty;

      if (targetStorageId && !isNaN(targetStorageId)) {
        const [whRows] = await conn.query(
          'SELECT id, quantity FROM t_warehouse WHERE componentId = ? AND storageId = ?',
          [componentId, targetStorageId]
        );
        if (whRows.length > 0) {
          await conn.query(
            'UPDATE t_warehouse SET quantity = quantity + ? WHERE id = ?',
            [deliveredQty, whRows[0].id]
          );
        } else {
          await conn.query(
            'INSERT INTO t_warehouse (componentId, storageId, quantity) VALUES (?, ?, ?)',
            [componentId, targetStorageId, deliveredQty]
          );
        }
      }
    }

    // 3. Remove linked item from t_busket if present
    await conn.query('DELETE FROM t_busket WHERE orderId = ?', [orderId]);

    await conn.commit();

    res.json({
      success: true,
      orderId: parseInt(orderId, 10),
      componentId,
      component: order.component,
      deliveredQty,
      deliveryDate,
      addToStock,
      newStock
    });
  } catch (err) {
    await conn.rollback();
    console.error('Error confirming delivery for order:', err);
    res.status(500).json({ error: 'Failed to confirm order delivery', details: err.message });
  } finally {
    conn.release();
  }
});

// POST /api/components/orders/:orderId/cancel - Cancel awaiting order
router.post('/orders/:orderId/cancel', async (req, res) => {
  const orderId = req.params.orderId;
  const { returnToShoppingList = true, reason = '' } = req.body;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [orderRows] = await conn.query(
      `SELECT o.*, c.component, c.qty AS currentStock 
       FROM t_orders o 
       JOIN i_components c ON o.componentId = c.ID 
       WHERE o.id = ?`,
      [orderId]
    );

    if (orderRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Order not found' });
    }

    const order = orderRows[0];
    const componentId = order.componentId;
    const orderQty = parseInt(order.qty, 10) || 0;
    const oldStatus = order.status || 'delivered';

    // If order was delivered (rare edge case), revert stock
    if (oldStatus === 'delivered' && orderQty > 0) {
      await conn.query(
        'UPDATE i_components SET qty = COALESCE(qty, 0) - ? WHERE ID = ?',
        [orderQty, componentId]
      );
      if (order.storageId) {
        await conn.query(
          'UPDATE t_warehouse SET quantity = quantity - ? WHERE componentId = ? AND storageId = ?',
          [orderQty, componentId, order.storageId]
        );
      }
    }

    // Format details with cancellation reason if provided
    let updatedDetails = order.details || '';
    if (reason && String(reason).trim()) {
      const trimmedReason = String(reason).trim();
      updatedDetails = updatedDetails 
        ? `${updatedDetails} [Cancelled: ${trimmedReason}]`
        : `[Cancelled: ${trimmedReason}]`;
    }

    // Update order status to 'cancelled'
    await conn.query(
      'UPDATE t_orders SET status = ?, details = ? WHERE id = ?',
      ['cancelled', updatedDetails, orderId]
    );

    // Handle shopping list (t_busket)
    if (returnToShoppingList) {
      const [linkedBasketRows] = await conn.query(
        'SELECT id, qty FROM t_busket WHERE orderId = ?',
        [orderId]
      );

      const [unpurchasedRows] = await conn.query(
        'SELECT id, qty FROM t_busket WHERE componentId = ? AND orderId IS NULL',
        [componentId]
      );

      if (linkedBasketRows.length > 0) {
        const basketItemId = linkedBasketRows[0].id;
        const basketQty = linkedBasketRows[0].qty;

        if (unpurchasedRows.length > 0) {
          await conn.query(
            'UPDATE t_busket SET qty = qty + ? WHERE id = ?',
            [basketQty, unpurchasedRows[0].id]
          );
          await conn.query('DELETE FROM t_busket WHERE id = ?', [basketItemId]);
        } else {
          await conn.query(
            'UPDATE t_busket SET orderId = NULL WHERE id = ?',
            [basketItemId]
          );
        }
      } else {
        if (unpurchasedRows.length > 0) {
          await conn.query(
            'UPDATE t_busket SET qty = qty + ? WHERE id = ?',
            [orderQty, unpurchasedRows[0].id]
          );
        } else {
          const today = new Date().toISOString().slice(0, 10);
          await conn.query(
            'INSERT INTO t_busket (componentId, qty, date) VALUES (?, ?, ?)',
            [componentId, orderQty, today]
          );
        }
      }
    } else {
      await conn.query('DELETE FROM t_busket WHERE orderId = ?', [orderId]);
    }

    await conn.commit();

    res.json({
      success: true,
      orderId: parseInt(orderId, 10),
      componentId,
      component: order.component,
      status: 'cancelled',
      returnToShoppingList
    });
  } catch (err) {
    await conn.rollback();
    console.error('Error cancelling order:', err);
    res.status(500).json({ error: 'Failed to cancel order', details: err.message });
  } finally {
    conn.release();
  }
});

// PUT /api/components/orders/:orderId - Update order details with stock adjustment
router.put('/orders/:orderId', async (req, res) => {
  const orderId = req.params.orderId;
  const {
    qty,
    price,
    date,
    url = '',
    details = '',
    status = 'delivered',
    deliveredDate = null,
    storageId = null,
    adjustStock = true,
    currency = null
  } = req.body;

  const newQty = parseInt(qty, 10);
  if (isNaN(newQty) || newQty <= 0) {
    return res.status(400).json({ error: 'Quantity must be greater than 0' });
  }

  const newPrice = parseFloat(price) || 0;
  const formattedOrderDate = date ? String(date).split('T')[0] : new Date().toISOString().slice(0, 10);
  const formattedDeliveredDate = (status === 'delivered')
    ? (deliveredDate ? String(deliveredDate).split('T')[0] : formattedOrderDate)
    : null;
  const targetStorageId = (storageId !== null && storageId !== undefined && !isNaN(parseInt(storageId, 10)))
    ? parseInt(storageId, 10)
    : null;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [orderRows] = await conn.query(
      `SELECT o.*, c.component, c.qty AS currentStock 
       FROM t_orders o 
       JOIN i_components c ON o.componentId = c.ID 
       WHERE o.id = ?`,
      [orderId]
    );

    if (orderRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Order not found' });
    }

    const order = orderRows[0];
    const componentId = order.componentId;
    const oldQty = parseInt(order.qty, 10) || 0;
    const oldStatus = order.status || 'delivered';
    const oldStorageId = order.storageId ? parseInt(order.storageId, 10) : null;

    // Currency calculation
    const defaultCurrency = await currencyService.getDefaultCurrency(conn);
    const orderCurrency = (currency && currencyService.SUPPORTED_CURRENCIES.includes(String(currency).toUpperCase().trim()))
      ? String(currency).toUpperCase().trim()
      : (order.currency || defaultCurrency);
    const allRates = await currencyService.getAllRates(conn);
    const rateInfo = currencyService.findNearestRate(allRates, orderCurrency, defaultCurrency, formattedOrderDate);
    const convertedPrice = Math.round(newPrice * rateInfo.rate * 10000) / 10000;

    // 1. Update t_orders
    await conn.query(
      `UPDATE t_orders 
       SET price = ?, qty = ?, date = ?, url = ?, details = ?, status = ?, deliveredDate = ?, storageId = ?, currency = ?, convertedPrice = ? 
       WHERE id = ?`,
      [
        newPrice,
        newQty,
        formattedOrderDate,
        url ? url.trim() : '',
        details ? details.trim() : '',
        status,
        formattedDeliveredDate,
        targetStorageId,
        orderCurrency,
        convertedPrice,
        orderId
      ]
    );

    // 2. Adjust stock if requested
    let newStock = order.currentStock || 0;
    if (adjustStock) {
      let stockDelta = 0;
      if (oldStatus === 'delivered' && status === 'delivered') {
        stockDelta = newQty - oldQty;
      } else if ((oldStatus === 'pending' || oldStatus === 'cancelled') && status === 'delivered') {
        stockDelta = newQty;
      } else if (oldStatus === 'delivered' && (status === 'pending' || status === 'cancelled')) {
        stockDelta = -oldQty;
      }

      if (stockDelta !== 0) {
        await conn.query(
          'UPDATE i_components SET qty = COALESCE(qty, 0) + ? WHERE ID = ?',
          [stockDelta, componentId]
        );
        newStock += stockDelta;
      }

      // Adjust warehouse storage
      if (status === 'delivered') {
        if (targetStorageId) {
          if (oldStatus === 'delivered' && oldStorageId && oldStorageId !== targetStorageId) {
            // Deduct oldQty from old storage
            await conn.query(
              'UPDATE t_warehouse SET quantity = quantity - ? WHERE componentId = ? AND storageId = ?',
              [oldQty, componentId, oldStorageId]
            );
            // Add newQty to new storage
            const [whRows] = await conn.query(
              'SELECT id FROM t_warehouse WHERE componentId = ? AND storageId = ?',
              [componentId, targetStorageId]
            );
            if (whRows.length > 0) {
              await conn.query(
                'UPDATE t_warehouse SET quantity = quantity + ? WHERE id = ?',
                [newQty, whRows[0].id]
              );
            } else {
              await conn.query(
                'INSERT INTO t_warehouse (componentId, storageId, quantity) VALUES (?, ?, ?)',
                [componentId, targetStorageId, newQty]
              );
            }
          } else if (stockDelta !== 0) {
            const [whRows] = await conn.query(
              'SELECT id FROM t_warehouse WHERE componentId = ? AND storageId = ?',
              [componentId, targetStorageId]
            );
            if (whRows.length > 0) {
              await conn.query(
                'UPDATE t_warehouse SET quantity = quantity + ? WHERE id = ?',
                [stockDelta, whRows[0].id]
              );
            } else if (stockDelta > 0) {
              await conn.query(
                'INSERT INTO t_warehouse (componentId, storageId, quantity) VALUES (?, ?, ?)',
                [componentId, targetStorageId, stockDelta]
              );
            }
          }
        }
      } else if ((status === 'pending' || status === 'cancelled') && oldStatus === 'delivered' && oldStorageId) {
        // Reverted to pending or cancelled -> deduct from old storage
        await conn.query(
          'UPDATE t_warehouse SET quantity = quantity - ? WHERE componentId = ? AND storageId = ?',
          [oldQty, componentId, oldStorageId]
        );
      }
    }

    // 3. Synchronize t_busket if linked
    if (status === 'delivered' || status === 'cancelled') {
      await conn.query('DELETE FROM t_busket WHERE orderId = ?', [orderId]);
    } else {
      await conn.query('UPDATE t_busket SET qty = ? WHERE orderId = ?', [newQty, orderId]);
    }

    await conn.commit();

    res.json({
      success: true,
      orderId: parseInt(orderId, 10),
      componentId,
      component: order.component,
      price: newPrice,
      qty: newQty,
      status,
      deliveredDate: formattedDeliveredDate,
      storageId: targetStorageId,
      newStock
    });
  } catch (err) {
    await conn.rollback();
    console.error('Error updating order:', err);
    res.status(500).json({ error: 'Failed to update order', details: err.message });
  } finally {
    conn.release();
  }
});

// DELETE /api/components/orders/:orderId - Delete order with optional stock deduction
router.delete('/orders/:orderId', async (req, res) => {
  const orderId = req.params.orderId;
  const deductStock = req.query.deductStock === 'true' || req.body?.deductStock === true;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [orderRows] = await conn.query(
      `SELECT o.*, c.component, c.qty AS currentStock 
       FROM t_orders o 
       JOIN i_components c ON o.componentId = c.ID 
       WHERE o.id = ?`,
      [orderId]
    );

    if (orderRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Order not found' });
    }

    const order = orderRows[0];
    const componentId = order.componentId;
    const orderQty = parseInt(order.qty, 10) || 0;
    const orderStatus = order.status || 'delivered';
    const storageId = order.storageId ? parseInt(order.storageId, 10) : null;

    // 1. Deduct stock if requested and order was delivered
    let newStock = order.currentStock || 0;
    if (deductStock && orderStatus === 'delivered' && orderQty > 0) {
      await conn.query(
        'UPDATE i_components SET qty = COALESCE(qty, 0) - ? WHERE ID = ?',
        [orderQty, componentId]
      );
      newStock -= orderQty;

      if (storageId) {
        await conn.query(
          'UPDATE t_warehouse SET quantity = quantity - ? WHERE componentId = ? AND storageId = ?',
          [orderQty, componentId, storageId]
        );
      }
    }

    // 2. Remove any linked basket item
    await conn.query('DELETE FROM t_busket WHERE orderId = ?', [orderId]);

    // 3. Delete the order
    await conn.query('DELETE FROM t_orders WHERE id = ?', [orderId]);

    await conn.commit();

    res.json({
      success: true,
      orderId: parseInt(orderId, 10),
      componentId,
      component: order.component,
      deductedStock: deductStock && orderStatus === 'delivered',
      newStock
    });
  } catch (err) {
    await conn.rollback();
    console.error('Error deleting order:', err);
    res.status(500).json({ error: 'Failed to delete order', details: err.message });
  } finally {
    conn.release();
  }
});

// POST /api/components/:id/purchase - record purchase order directly for a component
router.post('/:id/purchase', async (req, res) => {
  const componentId = req.params.id;
  const {
    qty,
    price,
    date = new Date().toISOString().slice(0, 10),
    url = '',
    details = '',
    addToStock = true,
    storageId = null,
    deliveryStatus = 'pending',
    currency = null
  } = req.body;

  const purchaseQty = parseInt(qty, 10);
  if (isNaN(purchaseQty) || purchaseQty <= 0) {
    return res.status(400).json({ error: 'Quantity must be greater than 0' });
  }

  const unitPrice = parseFloat(price) || 0;
  const isPending = deliveryStatus !== 'delivered';
  const parsedStorageId = (storageId !== null && storageId !== undefined && !isNaN(parseInt(storageId, 10)))
    ? parseInt(storageId, 10)
    : null;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Fetch component
    const [compRows] = await conn.query(
      'SELECT ID, component, qty AS currentStock FROM i_components WHERE ID = ?',
      [componentId]
    );

    if (compRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Component not found' });
    }

    const component = compRows[0];

    const formattedDate = date ? String(date).split('T')[0] : new Date().toISOString().slice(0, 10);

    // Currency calculation
    const defaultCurrency = await currencyService.getDefaultCurrency(conn);
    const orderCurrency = (currency && currencyService.SUPPORTED_CURRENCIES.includes(String(currency).toUpperCase().trim()))
      ? String(currency).toUpperCase().trim()
      : defaultCurrency;
    const allRates = await currencyService.getAllRates(conn);
    const rateInfo = currencyService.findNearestRate(allRates, orderCurrency, defaultCurrency, formattedDate);
    const convertedPrice = Math.round(unitPrice * rateInfo.rate * 10000) / 10000;

    // 2. Insert into t_orders
    const [orderResult] = await conn.query(
      `INSERT INTO t_orders (componentId, price, qty, date, url, details, status, deliveredDate, storageId, currency, convertedPrice) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        componentId,
        unitPrice,
        purchaseQty,
        formattedDate,
        url ? url.trim() : '',
        details ? details.trim() : '',
        isPending ? 'pending' : 'delivered',
        isPending ? null : formattedDate,
        parsedStorageId,
        orderCurrency,
        convertedPrice
      ]
    );
    const orderId = orderResult.insertId;

    let newStock = component.currentStock || 0;

    if (isPending) {
      // Stock is not incremented until delivery is confirmed.
      // If component was in shopping list, link it to orderId instead of deleting
      const [basketRows] = await conn.query(
        'SELECT id, qty FROM t_busket WHERE componentId = ? AND orderId IS NULL',
        [componentId]
      );
      if (basketRows.length > 0) {
        const b = basketRows[0];
        if (purchaseQty >= b.qty) {
          await conn.query('UPDATE t_busket SET orderId = ?, qty = ? WHERE id = ?', [orderId, purchaseQty, b.id]);
        } else {
          await conn.query('UPDATE t_busket SET qty = qty - ? WHERE id = ?', [purchaseQty, b.id]);
          await conn.query(
            'INSERT INTO t_busket (componentId, qty, date, orderId) VALUES (?, ?, ?, ?)',
            [componentId, purchaseQty, date, orderId]
          );
        }
      }
    } else {
      // Immediate delivery: update stock now
      if (addToStock) {
        await conn.query(
          'UPDATE i_components SET qty = COALESCE(qty, 0) + ? WHERE ID = ?',
          [purchaseQty, componentId]
        );
        newStock += purchaseQty;

        if (parsedStorageId !== null) {
          const [whRows] = await conn.query(
            'SELECT id, quantity FROM t_warehouse WHERE componentId = ? AND storageId = ?',
            [componentId, parsedStorageId]
          );
          if (whRows.length > 0) {
            await conn.query(
              'UPDATE t_warehouse SET quantity = quantity + ? WHERE id = ?',
              [purchaseQty, whRows[0].id]
            );
          } else {
            await conn.query(
              'INSERT INTO t_warehouse (componentId, storageId, quantity) VALUES (?, ?, ?)',
              [componentId, parsedStorageId, purchaseQty]
            );
          }
        }
      }

      // If component is in shopping list (t_busket), clear or decrement it
      const [basketRows] = await conn.query(
        'SELECT id, qty FROM t_busket WHERE componentId = ?',
        [componentId]
      );
      if (basketRows.length > 0) {
        for (const b of basketRows) {
          if (purchaseQty >= b.qty) {
            await conn.query('DELETE FROM t_busket WHERE id = ?', [b.id]);
          } else {
            await conn.query('UPDATE t_busket SET qty = qty - ? WHERE id = ?', [purchaseQty, b.id]);
          }
        }
      }
    }

    await conn.commit();

    res.json({
      success: true,
      orderId,
      componentId,
      component: component.component,
      qty: purchaseQty,
      price: unitPrice,
      status: isPending ? 'pending' : 'delivered',
      newStock
    });
  } catch (err) {
    await conn.rollback();
    console.error('Error confirming purchase for component:', err);
    res.status(500).json({ error: 'Failed to record purchase', details: err.message });
  } finally {
    conn.release();
  }
});

// GET /api/components/:id/usage - check projects using this component in their BOM
router.get('/:id/usage', async (req, res) => {
  const componentId = req.params.id;
  try {
    const [projects] = await pool.query(`
      SELECT 
        p.id,
        p.projectName,
        p.description,
        p.photoUrl,
        p.url,
        SUM(b.quantity) AS requiredQuantity,
        GROUP_CONCAT(NULLIF(TRIM(b.comment), '') SEPARATOR ', ') AS designators
      FROM t_bom b
      INNER JOIN i_projects p ON b.projectId = p.id
      WHERE b.componentId = ?
      GROUP BY p.id, p.projectName, p.description, p.photoUrl, p.url
      ORDER BY p.projectName ASC
    `, [componentId]);

    const formattedProjects = projects.map(p => ({
      ...p,
      requiredQuantity: Number(p.requiredQuantity) || 1
    }));

    res.json({
      componentId: parseInt(componentId, 10),
      usageCount: formattedProjects.length,
      projects: formattedProjects
    });
  } catch (error) {
    console.error('Error checking component usage:', error);
    res.status(500).json({ error: 'Failed to check component usage', details: error.message });
  }
});

// DELETE /api/components/:id - delete component with usage checks and cascade
router.delete('/:id', async (req, res) => {
  const componentId = parseInt(req.params.id, 10);
  const force = req.query.force === 'true';

  if (isNaN(componentId)) {
    return res.status(400).json({ error: 'Invalid component ID' });
  }

  try {
    // 1. Check if component exists
    const [compRows] = await pool.query('SELECT ID, component FROM i_components WHERE ID = ?', [componentId]);
    if (compRows.length === 0) {
      return res.status(404).json({ error: 'Component not found' });
    }
    const compName = compRows[0].component;

    // 2. Check if used in any project BOM
    const [projects] = await pool.query(`
      SELECT 
        p.id,
        p.projectName,
        p.description,
        p.photoUrl,
        p.url,
        SUM(b.quantity) AS requiredQuantity,
        GROUP_CONCAT(NULLIF(TRIM(b.comment), '') SEPARATOR ', ') AS designators
      FROM t_bom b
      INNER JOIN i_projects p ON b.projectId = p.id
      WHERE b.componentId = ?
      GROUP BY p.id, p.projectName, p.description, p.photoUrl, p.url
      ORDER BY p.projectName ASC
    `, [componentId]);

    if (projects.length > 0 && !force) {
      return res.status(409).json({
        warning: true,
        message: `Component "${compName}" is used in ${projects.length} project(s)`,
        projects: projects.map(p => ({
          ...p,
          requiredQuantity: Number(p.requiredQuantity) || 1
        }))
      });
    }

    // 3. Perform atomic deletion across related tables
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query('DELETE FROM t_bom WHERE componentId = ?', [componentId]);
      await conn.query('DELETE FROM t_bom_substitutes WHERE componentId = ?', [componentId]);
      await conn.query('DELETE FROM t_busket WHERE componentId = ?', [componentId]);
      await conn.query('DELETE FROM t_warehouse WHERE componentId = ?', [componentId]);
      await conn.query('DELETE FROM t_orders WHERE componentId = ?', [componentId]);
      await conn.query('DELETE FROM t_component_links WHERE componentId = ?', [componentId]);
      await conn.query('DELETE FROM t_production_items WHERE componentId = ?', [componentId]);
      await conn.query('DELETE FROM i_components WHERE ID = ?', [componentId]);

      await conn.commit();

      res.json({
        success: true,
        id: componentId,
        component: compName,
        message: `Component "${compName}" successfully deleted`
      });
    } catch (dbErr) {
      await conn.rollback();
      throw dbErr;
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error('Error deleting component:', error);
    res.status(500).json({ error: 'Failed to delete component', details: error.message });
  }
});

// GET /api/components/:id/links - list supplier links for a component
router.get('/:id/links', async (req, res) => {
  try {
    const componentId = parseInt(req.params.id, 10);
    if (isNaN(componentId)) {
      return res.status(400).json({ error: 'Invalid component ID' });
    }

    const defaultCurrency = await currencyService.getDefaultCurrency();
    const allRates = await currencyService.getAllRates();
    const todayStr = new Date().toISOString().slice(0, 10);

    const [rows] = await pool.query(`
      SELECT id, componentId, supplier, price, currency, url, comment, createdAt
      FROM t_component_links
      WHERE componentId = ?
      ORDER BY id DESC
    `, [componentId]);

    const links = (rows || []).map(l => {
      const rawPrice = l.price != null ? Number(l.price) : 0;
      const linkCurr = (l.currency || defaultCurrency).toUpperCase();
      const rateInfo = currencyService.findNearestRate(allRates, linkCurr, defaultCurrency, todayStr);
      const convertedPrice = Math.round(rawPrice * rateInfo.rate * 10000) / 10000;
      return {
        id: l.id,
        componentId: l.componentId,
        supplier: l.supplier || '',
        price: rawPrice,
        currency: linkCurr,
        convertedPrice,
        url: l.url || '',
        comment: l.comment || '',
        createdAt: l.createdAt
      };
    });

    res.json(links);
  } catch (error) {
    console.error('Error fetching supplier links:', error);
    res.status(500).json({ error: 'Failed to fetch supplier links', details: error.message });
  }
});

// POST /api/components/:id/links - add a supplier link for a component
router.post('/:id/links', async (req, res) => {
  try {
    const componentId = parseInt(req.params.id, 10);
    if (isNaN(componentId)) {
      return res.status(400).json({ error: 'Invalid component ID' });
    }

    const { supplier, price = 0, currency, url = '', comment = '' } = req.body;
    if (!supplier || !String(supplier).trim()) {
      return res.status(400).json({ error: 'Supplier name is required' });
    }

    const defaultCurrency = await currencyService.getDefaultCurrency();
    const linkCurrency = (currency && currencyService.SUPPORTED_CURRENCIES.includes(String(currency).toUpperCase().trim()))
      ? String(currency).toUpperCase().trim()
      : defaultCurrency;
    const parsedPrice = Math.max(0, parseFloat(price) || 0);

    const [result] = await pool.query(
      `INSERT INTO t_component_links (componentId, supplier, price, currency, url, comment)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        componentId,
        String(supplier).trim(),
        parsedPrice,
        linkCurrency,
        url ? String(url).trim() : '',
        comment ? String(comment).trim() : ''
      ]
    );

    const allRates = await currencyService.getAllRates();
    const todayStr = new Date().toISOString().slice(0, 10);
    const rateInfo = currencyService.findNearestRate(allRates, linkCurrency, defaultCurrency, todayStr);
    const convertedPrice = Math.round(parsedPrice * rateInfo.rate * 10000) / 10000;

    res.status(201).json({
      id: result.insertId,
      componentId,
      supplier: String(supplier).trim(),
      price: parsedPrice,
      currency: linkCurrency,
      convertedPrice,
      url: url ? String(url).trim() : '',
      comment: comment ? String(comment).trim() : ''
    });
  } catch (error) {
    console.error('Error creating supplier link:', error);
    res.status(500).json({ error: 'Failed to create supplier link', details: error.message });
  }
});

// PUT /api/components/:id/links/:linkId - update a supplier link
router.put('/:id/links/:linkId', async (req, res) => {
  try {
    const componentId = parseInt(req.params.id, 10);
    const linkId = parseInt(req.params.linkId, 10);
    if (isNaN(componentId) || isNaN(linkId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    const { supplier, price = 0, currency, url = '', comment = '' } = req.body;
    if (!supplier || !String(supplier).trim()) {
      return res.status(400).json({ error: 'Supplier name is required' });
    }

    const defaultCurrency = await currencyService.getDefaultCurrency();
    const linkCurrency = (currency && currencyService.SUPPORTED_CURRENCIES.includes(String(currency).toUpperCase().trim()))
      ? String(currency).toUpperCase().trim()
      : defaultCurrency;
    const parsedPrice = Math.max(0, parseFloat(price) || 0);

    await pool.query(
      `UPDATE t_component_links
       SET supplier = ?, price = ?, currency = ?, url = ?, comment = ?
       WHERE id = ? AND componentId = ?`,
      [
        String(supplier).trim(),
        parsedPrice,
        linkCurrency,
        url ? String(url).trim() : '',
        comment ? String(comment).trim() : '',
        linkId,
        componentId
      ]
    );

    const allRates = await currencyService.getAllRates();
    const todayStr = new Date().toISOString().slice(0, 10);
    const rateInfo = currencyService.findNearestRate(allRates, linkCurrency, defaultCurrency, todayStr);
    const convertedPrice = Math.round(parsedPrice * rateInfo.rate * 10000) / 10000;

    res.json({
      id: linkId,
      componentId,
      supplier: String(supplier).trim(),
      price: parsedPrice,
      currency: linkCurrency,
      convertedPrice,
      url: url ? String(url).trim() : '',
      comment: comment ? String(comment).trim() : ''
    });
  } catch (error) {
    console.error('Error updating supplier link:', error);
    res.status(500).json({ error: 'Failed to update supplier link', details: error.message });
  }
});

// DELETE /api/components/:id/links/:linkId - delete a supplier link
router.delete('/:id/links/:linkId', async (req, res) => {
  try {
    const componentId = parseInt(req.params.id, 10);
    const linkId = parseInt(req.params.linkId, 10);
    if (isNaN(componentId) || isNaN(linkId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    await pool.query(
      'DELETE FROM t_component_links WHERE id = ? AND componentId = ?',
      [linkId, componentId]
    );

    res.json({ success: true, id: linkId, componentId });
  } catch (error) {
    console.error('Error deleting supplier link:', error);
    res.status(500).json({ error: 'Failed to delete supplier link', details: error.message });
  }
});

module.exports = router;
