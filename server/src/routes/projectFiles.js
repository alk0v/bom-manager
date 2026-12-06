const express = require('express');
const router = express.Router({ mergeParams: true });
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../db');
const { unwrapGitHubHtml } = require('../utils/ibomParser');
const { isGerberZipFile, renderGerberZip, invalidateGerberCache } = require('../utils/gerberRenderer');
const { listStlZipEntries, isStlZipFile, getStlZipEntryBuffer } = require('../utils/stlArchive');

const mediaDir = process.env.MEDIA_DIR
  ? path.resolve(process.env.MEDIA_DIR)
  : path.resolve(__dirname, '../../../media');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB limit for archives/firmware/ibom
  }
});

/**
 * Determine file type classification based on extension and content
 */
function detectFileType(originalName, buffer) {
  const ext = path.extname(originalName).toLowerCase();
  
  // 1. iBOM check
  if (ext === '.html' || ext === '.htm') {
    if (buffer) {
      const snippet = buffer.subarray(0, 2 * 1024 * 1024).toString('utf8');
      if (
        snippet.includes('pcbdata') || 
        snippet.includes('Interactive HTML BOM') || 
        snippet.includes('LZString') ||
        snippet.includes('react-app.embeddedData')
      ) {
        return 'ibom';
      }
    }
    if (originalName.toLowerCase().includes('ibom') || originalName.toLowerCase().includes('bom')) {
      return 'ibom';
    }
    return 'document';
  }

  // 2. Images (PNG, JPG, SVG, WebP, GIF, BMP)
  if (['.png', '.jpg', '.jpeg', '.svg', '.webp', '.gif', '.bmp', '.ico'].includes(ext)) {
    return 'image';
  }

  // 3. Archives / Gerbers / STL ZIPs
  if (ext === '.zip' && buffer && isStlZipFile(buffer)) {
    return 'stl';
  }
  if (['.zip', '.tar', '.gz', '.7z', '.rar', '.tgz'].includes(ext)) {
    return 'archive';
  }

  // 4. Firmware / ROMs
  if (['.bin', '.hex', '.rom', '.elf', '.dfu', '.img'].includes(ext)) {
    return 'firmware';
  }

  // 5. 3D Printable Models (STL)
  if (ext === '.stl') {
    return 'stl';
  }

  // 6. Documents / Schematics / Datasheets
  if (['.pdf', '.txt', '.md', '.csv'].includes(ext)) {
    return 'document';
  }

  if (['.kicad_pcb', '.kicad_sch', '.sch', '.brd', '.step', '.stp'].includes(ext)) {
    return 'schematic';
  }

  return 'other';
}

const ALLOWED_FILE_TYPES = new Set([
  'image',
  'ibom',
  'archive',
  'firmware',
  'document',
  'schematic',
  'stl',
  'other'
]);

function formatProjectFileRow(row, projectId) {
  const filePath = path.join(mediaDir, 'projects', 'attachments', String(projectId), row.fileName);
  const exists = fs.existsSync(filePath);
  const isZip = exists && row.fileName.toLowerCase().endsWith('.zip');
  const isGerberZip = isZip ? isGerberZipFile(filePath) : false;
  const stlEntries = isZip ? listStlZipEntries(filePath) : [];
  return {
    ...row,
    existsOnDisk: exists,
    isGerberZip,
    isStlZip: stlEntries.length > 0,
    stlFileCount: stlEntries.length,
    url: `/media/projects/attachments/${projectId}/${encodeURIComponent(row.fileName)}`
  };
}

// GET /api/projects/:id/files - List all attached files for a project
router.get('/', async (req, res) => {
  const projectId = req.params.id;

  try {
    const [rows] = await pool.query(
      `SELECT 
        id, 
        projectId, 
        fileName, 
        originalName, 
        fileSize, 
        fileType, 
        mimeType, 
        description, 
        uploadedAt 
       FROM t_project_files 
       WHERE projectId = ? 
       ORDER BY uploadedAt DESC, id DESC`,
      [projectId]
    );

    const files = rows.map(f => formatProjectFileRow(f, projectId));

    res.json(files);
  } catch (error) {
    console.error('Error fetching project files:', error);
    res.status(500).json({ error: 'Failed to fetch project files', details: error.message });
  }
});

// POST /api/projects/:id/files - Upload a file attachment to the project
router.post('/', (req, res) => {
  const projectId = req.params.id;

  upload.single('file')(req, res, async (err) => {
    if (err) {
      console.error('Project file upload error:', err);
      return res.status(400).json({ error: err.message || 'File upload failed' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded. Please provide a file under "file"' });
    }

    try {
      // Verify project exists
      const [projRows] = await pool.query('SELECT id, projectName FROM i_projects WHERE id = ?', [projectId]);
      if (projRows.length === 0) {
        return res.status(404).json({ error: 'Project not found' });
      }

      // Target directory: media/projects/attachments/:projectId/
      const targetDir = path.join(mediaDir, 'projects', 'attachments', String(projectId));
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      // Sanitize filename
      const originalName = req.file.originalname;
      const parsed = path.parse(originalName);
      let safeBase = parsed.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      if (!safeBase) safeBase = `file_${Date.now()}`;
      let finalName = `${safeBase}${parsed.ext}`;

      // Avoid collision
      let destPath = path.join(targetDir, finalName);
      if (fs.existsSync(destPath)) {
        finalName = `${safeBase}_${Date.now()}${parsed.ext}`;
        destPath = path.join(targetDir, finalName);
      }

      // If HTML file was saved from a GitHub blob page, unwrap it into pure HTML
      let fileBuffer = req.file.buffer;
      if (parsed.ext.toLowerCase() === '.html' || parsed.ext.toLowerCase() === '.htm') {
        const rawStr = fileBuffer.toString('utf8');
        const unwrapped = unwrapGitHubHtml(rawStr);
        if (unwrapped !== rawStr) {
          fileBuffer = Buffer.from(unwrapped, 'utf8');
        }
      }

      // Write file to disk
      fs.writeFileSync(destPath, fileBuffer);

      // Auto-detect file type
      const detectedType = req.body.fileType || detectFileType(originalName, req.file.buffer);
      const description = (req.body.description || '').trim();

      // Insert record
      const [result] = await pool.query(
        `INSERT INTO t_project_files 
         (projectId, fileName, originalName, fileSize, fileType, mimeType, description) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          projectId,
          finalName,
          originalName,
          fileBuffer.length,
          detectedType,
          req.file.mimetype || 'application/octet-stream',
          description
        ]
      );

      const isZip = finalName.toLowerCase().endsWith('.zip');
      const isGerberZip = isZip ? isGerberZipFile(destPath) : false;
      const stlEntries = isZip ? listStlZipEntries(destPath) : [];

      res.status(201).json({
        id: result.insertId,
        projectId: Number(projectId),
        fileName: finalName,
        originalName,
        fileSize: fileBuffer.length,
        fileType: detectedType,
        mimeType: req.file.mimetype,
        description,
        isGerberZip,
        isStlZip: stlEntries.length > 0,
        stlFileCount: stlEntries.length,
        uploadedAt: new Date().toISOString(),
        url: `/media/projects/attachments/${projectId}/${encodeURIComponent(finalName)}`
      });
    } catch (error) {
      console.error('Error saving project file:', error);
      res.status(500).json({ error: 'Failed to save project file', details: error.message });
    }
  });
});

// PUT /api/projects/:id/files/:fileId - Update file metadata (originalName, fileType, description)
router.put('/:fileId', async (req, res) => {
  const { id: projectId, fileId } = req.params;
  const { originalName, fileType, description } = req.body || {};

  try {
    const [rows] = await pool.query(
      `SELECT id, projectId, fileName, originalName, fileSize, fileType, mimeType, description, uploadedAt
       FROM t_project_files
       WHERE id = ? AND projectId = ?`,
      [fileId, projectId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'File attachment not found' });
    }

    const existing = rows[0];
    const updates = [];
    const params = [];

    if (originalName !== undefined) {
      const trimmedName = String(originalName).trim();
      if (!trimmedName) {
        return res.status(400).json({ error: 'File name cannot be empty' });
      }
      updates.push('originalName = ?');
      params.push(trimmedName.slice(0, 255));
    }

    if (fileType !== undefined) {
      const normalizedType = String(fileType).trim();
      if (!ALLOWED_FILE_TYPES.has(normalizedType)) {
        return res.status(400).json({ error: 'Invalid file type' });
      }
      updates.push('fileType = ?');
      params.push(normalizedType);
    }

    if (description !== undefined) {
      const trimmedDesc = description === null ? '' : String(description).trim();
      updates.push('description = ?');
      params.push(trimmedDesc.slice(0, 500));
    }

    if (updates.length > 0) {
      params.push(fileId, projectId);
      await pool.query(
        `UPDATE t_project_files SET ${updates.join(', ')} WHERE id = ? AND projectId = ?`,
        params
      );
    }

    const [updatedRows] = await pool.query(
      `SELECT id, projectId, fileName, originalName, fileSize, fileType, mimeType, description, uploadedAt
       FROM t_project_files
       WHERE id = ? AND projectId = ?`,
      [fileId, projectId]
    );

    res.json(formatProjectFileRow(updatedRows[0] || existing, projectId));
  } catch (error) {
    console.error('Error updating project file:', error);
    res.status(500).json({ error: 'Failed to update project file', details: error.message });
  }
});

// DELETE /api/projects/:id/files/:fileId - Delete an attached file
router.delete('/:fileId', async (req, res) => {
  const { id: projectId, fileId } = req.params;

  try {
    const [rows] = await pool.query(
      'SELECT id, fileName FROM t_project_files WHERE id = ? AND projectId = ?',
      [fileId, projectId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'File attachment not found' });
    }

    const { fileName } = rows[0];
    const filePath = path.join(mediaDir, 'projects', 'attachments', String(projectId), fileName);

    // Delete DB record
    await pool.query('DELETE FROM t_project_files WHERE id = ?', [fileId]);
    invalidateGerberCache(projectId, fileId);

    // Delete disk file if exists
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (unlinkErr) {
        console.warn('Failed to delete file on disk:', unlinkErr.message);
      }
    }

    res.json({ success: true, fileId: Number(fileId) });
  } catch (error) {
    console.error('Error deleting project file:', error);
    res.status(500).json({ error: 'Failed to delete project file', details: error.message });
  }
});

// GET /api/projects/:id/files/:fileId/gerber - Render Gerber ZIP archive to SVG stackup and layers
router.get('/:fileId/gerber', async (req, res) => {
  const { id: projectId, fileId } = req.params;

  try {
    const [rows] = await pool.query(
      'SELECT id, fileName, originalName, fileType, fileSize FROM t_project_files WHERE id = ? AND projectId = ?',
      [fileId, projectId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'File attachment not found' });
    }

    const { fileName, originalName, fileSize } = rows[0];
    if (!fileName.toLowerCase().endsWith('.zip')) {
      return res.status(400).json({ error: 'File is not a ZIP archive' });
    }

    const filePath = path.join(mediaDir, 'projects', 'attachments', String(projectId), fileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    const rendered = await renderGerberZip(filePath, `${projectId}:${fileId}`);
    res.json({
      fileId: Number(fileId),
      originalName,
      fileName,
      fileSize,
      ...rendered
    });
  } catch (error) {
    console.error('Error rendering Gerber ZIP:', error);
    const status = error.statusCode || 500;
    res.status(status).json({ error: error.message || 'Failed to render Gerber archive' });
  }
});

// GET /api/projects/:id/files/:fileId/stl-entries - List .stl files inside an attached ZIP archive
router.get('/:fileId/stl-entries', async (req, res) => {
  const { id: projectId, fileId } = req.params;

  try {
    const [rows] = await pool.query(
      'SELECT id, fileName, originalName, fileType, fileSize FROM t_project_files WHERE id = ? AND projectId = ?',
      [fileId, projectId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'File attachment not found' });
    }

    const { fileName, originalName, fileSize } = rows[0];
    if (!fileName.toLowerCase().endsWith('.zip')) {
      return res.status(400).json({ error: 'File is not a ZIP archive' });
    }

    const filePath = path.join(mediaDir, 'projects', 'attachments', String(projectId), fileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    const rawEntries = listStlZipEntries(filePath);
    if (rawEntries.length === 0) {
      return res.status(400).json({ error: 'No STL files found in ZIP archive' });
    }

    const entries = rawEntries.map(e => ({
      ...e,
      url: `/api/projects/${projectId}/files/${fileId}/stl-entry?entry=${encodeURIComponent(e.entryName)}`,
      downloadUrl: `/api/projects/${projectId}/files/${fileId}/stl-entry?entry=${encodeURIComponent(e.entryName)}&download=1`
    }));

    res.json({
      fileId: Number(fileId),
      originalName,
      fileName,
      fileSize,
      entries
    });
  } catch (error) {
    console.error('Error listing STL ZIP entries:', error);
    res.status(500).json({ error: error.message || 'Failed to list STL files in archive' });
  }
});

// GET /api/projects/:id/files/:fileId/stl-entry - Stream or download a single .stl file from a ZIP archive
router.get('/:fileId/stl-entry', async (req, res) => {
  const { id: projectId, fileId } = req.params;
  const entryParam = req.query.entry;

  if (!entryParam || typeof entryParam !== 'string') {
    return res.status(400).json({ error: 'Missing "entry" query parameter' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, fileName, originalName FROM t_project_files WHERE id = ? AND projectId = ?',
      [fileId, projectId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'File attachment not found' });
    }

    const { fileName } = rows[0];
    if (!fileName.toLowerCase().endsWith('.zip')) {
      return res.status(400).json({ error: 'File is not a ZIP archive' });
    }

    const filePath = path.join(mediaDir, 'projects', 'attachments', String(projectId), fileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    const extracted = getStlZipEntryBuffer(filePath, entryParam);
    if (!extracted) {
      return res.status(404).json({ error: 'STL entry not found in ZIP archive' });
    }

    const dispositionType = req.query.download === '1' ? 'attachment' : 'inline';
    res.setHeader('Content-Type', 'model/stl');
    res.setHeader('Content-Length', extracted.buffer.length);
    res.setHeader('Content-Disposition', `${dispositionType}; filename="${encodeURIComponent(extracted.fileName)}"`);
    res.send(extracted.buffer);
  } catch (error) {
    console.error('Error extracting STL ZIP entry:', error);
    res.status(500).json({ error: error.message || 'Failed to extract STL entry from archive' });
  }
});

// GET /api/projects/:id/files/:fileId/download - Download attached file
router.get('/:fileId/download', async (req, res) => {
  const { id: projectId, fileId } = req.params;

  try {
    const [rows] = await pool.query(
      'SELECT fileName, originalName, mimeType FROM t_project_files WHERE id = ? AND projectId = ?',
      [fileId, projectId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'File attachment not found' });
    }

    const { fileName, originalName, mimeType } = rows[0];
    const filePath = path.join(mediaDir, 'projects', 'attachments', String(projectId), fileName);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    res.setHeader('Content-Type', mimeType || 'application/octet-stream');
    res.download(filePath, originalName);
  } catch (error) {
    console.error('Error downloading file:', error);
    res.status(500).json({ error: 'Failed to download file', details: error.message });
  }
});

module.exports = router;
