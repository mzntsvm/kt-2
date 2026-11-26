const Joi = require('joi');

const CATEGORIES = ['electronics', 'clothing', 'food', 'other'];

const productFields = {
  name: Joi.string().trim().min(2).max(100),
  price: Joi.number().greater(0),
  category: Joi.string().valid(...CATEGORIES),
  stock: Joi.number().integer().min(0),
  description: Joi.string().trim().max(500).allow(''),
};

// POST и PUT: name, price и category обязательны
const productSchema = Joi.object({
  name: productFields.name.required(),
  price: productFields.price.required(),
  category: productFields.category.required(),
  stock: productFields.stock.default(0),
  description: productFields.description,
});

// PATCH: любые поля, но хотя бы одно
const productPatchSchema = Joi.object(productFields).min(1);

const listQuerySchema = Joi.object({
  category: Joi.string().valid(...CATEGORIES),
  minPrice: Joi.number().min(0),
  maxPrice: Joi.number().min(0),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
}).custom((value, helpers) => {
  if (value.minPrice !== undefined && value.maxPrice !== undefined && value.minPrice > value.maxPrice) {
    return helpers.message('minPrice не может быть больше maxPrice');
  }
  return value;
});

// source: 'body' или 'query'
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      convert: true,
    });

    if (error) {
      return res.status(400).json({
        error: 'Ошибка валидации',
        details: error.details.map((d) => ({
          field: d.path.join('.'),
          message: d.message,
        })),
      });
    }

    // Express 5 не даёт перезаписывать req.query, поэтому кладём результат отдельно
    req.validated = value;
    next();
  };
}

module.exports = {
  validate,
  productSchema,
  productPatchSchema,
  listQuerySchema,
};
