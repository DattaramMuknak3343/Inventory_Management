-- Inventory Management System Database Setup

-- Create products table
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  sku VARCHAR(100) UNIQUE NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  total_increased INT DEFAULT 0,
  total_decreased INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CHECK (stock >= 0)
);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  type ENUM('INCREASE', 'DECREASE') NOT NULL,
  quantity INT NOT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Create indexes for performance
CREATE INDEX idx_product_id ON transactions(product_id);
CREATE INDEX idx_timestamp ON transactions(timestamp);
CREATE INDEX idx_sku ON products(sku);

-- Insert sample data (optional)
INSERT INTO products (name, sku, stock) VALUES
  ('Laptop', 'TECH-001', 50),
  ('Wireless Mouse', 'TECH-002', 150),
  ('Keyboard', 'TECH-003', 75);
