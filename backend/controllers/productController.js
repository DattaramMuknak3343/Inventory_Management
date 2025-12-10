const db = require('../config/db');

// Create new product
exports.createProduct = async (req, res) => {
  try {
    const { name, sku, initialStock } = req.body;

    // Validation
    if (!name || !sku || initialStock === undefined) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    if (initialStock < 0) {
      return res.status(400).json({ message: 'Initial stock cannot be negative' });
    }

    // Insert product
    const [result] = await db.query(
      'INSERT INTO products (name, sku, stock) VALUES (?, ?, ?)',
      [name, sku, initialStock]
    );

    // Get created product
    const [products] = await db.query(
      'SELECT * FROM products WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json(products[0]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'SKU already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

// Increase stock
exports.increaseStock = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const { id } = req.params;
    const { quantity } = req.body;

    // Validation
    if (!quantity || quantity <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than 0' });
    }

    await connection.beginTransaction();

    // Check if product exists
    const [products] = await connection.query(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );

    if (products.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Product not found' });
    }

    // Update stock
    await connection.query(
      'UPDATE products SET stock = stock + ?, total_increased = total_increased + ? WHERE id = ?',
      [quantity, quantity, id]
    );

    // Log transaction
    await connection.query(
      'INSERT INTO transactions (product_id, type, quantity) VALUES (?, ?, ?)',
      [id, 'INCREASE', quantity]
    );

    await connection.commit();

    // Get updated product
    const [updatedProduct] = await connection.query(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );

    res.json(updatedProduct[0]);
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ message: error.message });
  } finally {
    connection.release();
  }
};

// Decrease stock
exports.decreaseStock = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const { id } = req.params;
    const { quantity } = req.body;

    // Validation
    if (!quantity || quantity <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than 0' });
    }

    await connection.beginTransaction();

    // Get current stock
    const [products] = await connection.query(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );

    if (products.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check sufficient stock
    if (products[0].stock < quantity) {
      await connection.rollback();
      return res.status(400).json({ message: 'Insufficient stock' });
    }

    // Update stock
    await connection.query(
      'UPDATE products SET stock = stock - ?, total_decreased = total_decreased + ? WHERE id = ?',
      [quantity, quantity, id]
    );

    // Log transaction
    await connection.query(
      'INSERT INTO transactions (product_id, type, quantity) VALUES (?, ?, ?)',
      [id, 'DECREASE', quantity]
    );

    await connection.commit();

    // Get updated product
    const [updatedProduct] = await connection.query(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );

    res.json(updatedProduct[0]);
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ message: error.message });
  } finally {
    connection.release();
  }
};

// Get product summary
exports.getProductSummary = async (req, res) => {
  try {
    const { id } = req.params;
    const [products] = await db.query(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );

    if (products.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json(products[0]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all products
exports.getAllProducts = async (req, res) => {
  try {
    const [products] = await db.query(
      'SELECT * FROM products ORDER BY created_at DESC'
    );
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get transaction history
exports.getTransactionHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const [transactions] = await db.query(
      'SELECT * FROM transactions WHERE product_id = ? ORDER BY timestamp DESC',
      [id]
    );

    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
