const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

const MAX_ZIP_SIZE_BYTES = 100 * 1024 * 1024;

/**
 * Determine if a zip entry should be ignored based on path/name.
 */
function isIgnoredZipEntry(entry) {
  if (!entry || entry.isDirectory) return true;
  const entryName = (entry.entryName || '').replace(/\\/g, '/');
  if (!entryName) return true;

  const baseName = path.posix.basename(entryName);
  const lowerName = entryName.toLowerCase();
  const lowerBase = baseName.toLowerCase();

  if (
    lowerName.startsWith('__macosx/') ||
    lowerName.includes('/__macosx/') ||
    lowerBase.startsWith('.') ||
    lowerBase === 'thumbs.db' ||
    lowerBase === 'desktop.ini'
  ) {
    return true;
  }

  return false;
}

/**
 * List normalized `.stl` entries inside a ZIP file path or Buffer.
 * Returns [] on any read/parse error or invalid archive.
 */
function listStlZipEntries(filePathOrBuffer) {
  try {
    if (!filePathOrBuffer) return [];

    if (typeof filePathOrBuffer === 'string') {
      if (!fs.existsSync(filePathOrBuffer)) return [];
      const stat = fs.statSync(filePathOrBuffer);
      if (!stat.isFile() || stat.size === 0 || stat.size > MAX_ZIP_SIZE_BYTES) return [];
      if (path.extname(filePathOrBuffer).toLowerCase() !== '.zip') return [];
    } else if (Buffer.isBuffer(filePathOrBuffer)) {
      if (filePathOrBuffer.length === 0 || filePathOrBuffer.length > MAX_ZIP_SIZE_BYTES) return [];
    } else {
      return [];
    }

    const zip = new AdmZip(filePathOrBuffer);
    const entries = zip.getEntries();
    const stlEntries = [];

    for (const entry of entries) {
      if (isIgnoredZipEntry(entry)) continue;

      const normalizedName = (entry.entryName || '').replace(/\\/g, '/');
      const fileName = path.posix.basename(normalizedName);
      if (!fileName.toLowerCase().endsWith('.stl')) continue;

      const dir = path.posix.dirname(normalizedName);
      stlEntries.push({
        entryName: normalizedName,
        fileName,
        folder: dir === '.' ? '' : dir,
        size: Number(entry.header?.size || 0)
      });
    }

    stlEntries.sort((a, b) =>
      a.entryName.localeCompare(b.entryName, undefined, { numeric: true, sensitivity: 'base' })
    );

    return stlEntries;
  } catch (_) {
    return [];
  }
}

/**
 * Check if a file path or Buffer is a ZIP archive containing one or more `.stl` files.
 */
function isStlZipFile(filePathOrBuffer) {
  return listStlZipEntries(filePathOrBuffer).length > 0;
}

/**
 * Extract an exact `.stl` entry buffer from a ZIP file on disk.
 * Prevents path traversal or extraction of non-STL entries.
 */
function getStlZipEntryBuffer(filePath, targetEntryName) {
  try {
    if (!filePath || !targetEntryName || !fs.existsSync(filePath)) return null;
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size === 0 || stat.size > MAX_ZIP_SIZE_BYTES) return null;

    const normalizedTarget = String(targetEntryName).replace(/\\/g, '/');
    const zip = new AdmZip(filePath);
    const entries = zip.getEntries();

    for (const entry of entries) {
      if (isIgnoredZipEntry(entry)) continue;
      const normalizedName = (entry.entryName || '').replace(/\\/g, '/');
      const fileName = path.posix.basename(normalizedName);
      if (!fileName.toLowerCase().endsWith('.stl')) continue;
      if (normalizedName !== normalizedTarget) continue;

      const buffer = entry.getData();
      return {
        entryName: normalizedName,
        fileName,
        size: buffer.length,
        buffer
      };
    }

    return null;
  } catch (_) {
    return null;
  }
}

module.exports = {
  listStlZipEntries,
  isStlZipFile,
  getStlZipEntryBuffer
};
