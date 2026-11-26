const fs = require('fs');
const path = require('path');
const express = require('express');
const config = require('../config');
const upload = require('../middleware/upload');
const {
  validate,
  productSchema,
  productPatchSchema,
  listQuerySchema,
} = require('../middleware/validate');

const router = express.Router();

let products = [];
let nextId = 1;

function removeImage(imageUrl) {
  if (!imageUrl) return;
  const file = path.join(config.uploadDir, path.basename(imageUrl));
  fs.unlink(file, () => {});
}

// Находим товар по :id один раз для всех маршрутов
router.param('id', (req, res, next, id) => {
  const num = Number(id);
  if (!Number.isInteger(num) || num < 1) {
    return res.status(400).json({ error: 'id должен быть положительным целым числом' });
  }
  const product = products.find((p) => p.id === num);
  if (!product) {
    return res.status(404).json({ error: 'Товар не найден' });
  }
  req.product = product;
  next();
});

// GET /api/products
router.get('/', validate(listQuerySchema, 'query'), (req, res) => {
  const { category, minPrice, maxPrice, page, limit } = req.validated;

  let result = products;
  if (category) result = result.filter((p) => p.category === category);
  if (minPrice !== undefined) result = result.filter((p) => p.price >= minPrice);
  if (maxPrice !== undefined) result = result.filter((p) => p.price <= maxPrice);

  const total = result.length;
  const start = (page - 1) * limit;

  res.json({
    data: result.slice(start, start + limit),
    total,
    page,
    limit,
  });
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  res.json(req.product);
});

// POST /api/products
router.post('/', validate(productSchema), (req, res) => {
  const now = new Date().toISOString();
  const product = {
    id: nextId++,
    ...req.validated,
    imageUrl: null,
    createdAt: now,
    updatedAt: now,
  };
  products.push(product);
  res.status(201).json(product);
});

// PUT /api/products/:id
router.put('/:id', validate(productSchema), (req, res) => {
  const old = req.product;
  const updated = {
    id: old.id,
    ...req.validated,
    imageUrl: old.imageUrl,
    createdAt: old.createdAt,
    updatedAt: new Date().toISOString(),
  };
  products[products.indexOf(old)] = updated;
  res.json(updated);
});

// PATCH /api/products/:id
router.patch('/:id', validate(productPatchSchema), (req, res) => {
  const old = req.product;
  const updated = {
    ...old,
    ...req.validated,
    updatedAt: new Date().toISOString(),
  };
  products[products.indexOf(old)] = updated;
  res.json(updated);
});

// DELETE /api/products/:id
router.delete('/:id', (req, res) => {
  products = products.filter((p) => p.id !== req.product.id);
  removeImage(req.product.imageUrl);
  res.status(204).end();
});

// POST /api/products/:id/image
router.post('/:id/image', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Файл не передан (поле "image")' });
  }

  const product = req.product;
  removeImage(product.imageUrl);

  product.imageUrl = `/uploads/products/${req.file.filename}`;
  product.updatedAt = new Date().toISOString();

  res.json(product);
});

module.exports = router;
