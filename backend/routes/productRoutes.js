const express = require('express');
const router = express.Router();
const {
  createProduct,
  increaseStock,
  decreaseStock,
  getProductSummary,
  getAllProducts,
  getTransactionHistory
} = require('../controllers/productController');

// Routes
router.post('/', createProduct);
router.get('/', getAllProducts);
router.get('/:id', getProductSummary);
router.post('/:id/increase', increaseStock);
router.post('/:id/decrease', decreaseStock);
router.get('/:id/transactions', getTransactionHistory);

module.exports = router;
