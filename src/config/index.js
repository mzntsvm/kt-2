const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const rootDir = path.join(__dirname, '..', '..');

module.exports = {
  port: Number(process.env.PORT) || 3000,
  env: process.env.NODE_ENV || 'development',
  rootDir,
  uploadDir: path.join(rootDir, process.env.UPLOAD_DIR || 'uploads/products'),
  maxFileSize: Number(process.env.MAX_FILE_SIZE) || 2 * 1024 * 1024,
};
