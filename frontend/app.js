const API_URL = window.location.origin + '/api/products';

let allProducts = [];
let currentFilter = 'all';
let currentTransactionFilter = 'all';
let currentTransactions = [];
let recentActivities = [];

// ===== ENHANCED NOTIFICATION SYSTEM =====
function showNotification(title, message, type = 'success') {
  const container = document.getElementById('notificationContainer');
  
  const icons = {
    success: '✓',
    error: '✗',
    info: 'ℹ'
  };
  
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.innerHTML = `
    <div class="notification-icon">${icons[type]}</div>
    <div class="notification-content">
      <div class="notification-title">${title}</div>
      <div class="notification-message">${message}</div>
    </div>
    <button class="notification-close" onclick="this.parentElement.remove()">×</button>
  `;
  
  container.appendChild(notification);
  
  // Auto remove after 4 seconds
  setTimeout(() => {
    if (notification.parentElement) {
      notification.style.animation = 'slideOutRight 0.3s ease';
      setTimeout(() => notification.remove(), 300);
    }
  }, 4000);
}

// Add slideOut animation
const style = document.createElement('style');
style.textContent = `
  @keyframes slideOutRight {
    to {
      transform: translateX(500px);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);

// ===== UPDATE STATS =====
function updateStats(products) {
  const totalProducts = products.length;
  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const totalIncreased = products.reduce((sum, p) => sum + (p.total_increased || 0), 0);
  const totalDecreased = products.reduce((sum, p) => sum + (p.total_decreased || 0), 0);

  document.getElementById('totalProducts').textContent = totalProducts;
  document.getElementById('totalStock').textContent = totalStock;
  document.getElementById('totalIncreased').textContent = totalIncreased;
  document.getElementById('totalDecreased').textContent = totalDecreased;
  
  // Animate numbers
  animateValue('totalProducts', 0, totalProducts, 1000);
  animateValue('totalStock', 0, totalStock, 1000);
  animateValue('totalIncreased', 0, totalIncreased, 1000);
  animateValue('totalDecreased', 0, totalDecreased, 1000);
}

// Animate counting effect
function animateValue(id, start, end, duration) {
  const element = document.getElementById(id);
  const range = end - start;
  const increment = range / (duration / 16);
  let current = start;
  
  const timer = setInterval(() => {
    current += increment;
    if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
      current = end;
      clearInterval(timer);
    }
    element.textContent = Math.floor(current);
  }, 16);
}

// ===== CREATE PRODUCT =====
document.getElementById('createForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const data = {
    name: document.getElementById('name').value,
    sku: document.getElementById('sku').value,
    initialStock: parseInt(document.getElementById('initialStock').value)
  };

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (response.ok) {
      const product = await response.json();
      showNotification(
        'Product Created!',
        `${data.name} has been added to inventory with ${data.initialStock} units`,
        'success'
      );
      e.target.reset();
      
      // Add to recent activity
      addRecentActivity('Created', data.name, data.initialStock);
      
      loadProducts();
    } else {
      const error = await response.json();
      showNotification('Creation Failed', error.message, 'error');
    }
  } catch (error) {
    showNotification('Connection Error', 'Failed to connect to server', 'error');
  }
});

// ===== SEARCH PRODUCTS =====
function searchProducts() {
  const searchTerm = document.getElementById('searchInput').value.toLowerCase();
  const filtered = allProducts.filter(p => 
    p.name.toLowerCase().includes(searchTerm) || 
    p.sku.toLowerCase().includes(searchTerm)
  );
  displayProducts(filtered);
}

// ===== FILTER PRODUCTS =====
function filterProducts(filter) {
  currentFilter = filter;
  
  // Update active button
  document.querySelectorAll('.filter-buttons .filter-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  event.target.classList.add('active');
  
  let filtered = [...allProducts];
  
  if (filter === 'low') {
    filtered = filtered.filter(p => p.stock > 0 && p.stock < 10);
  } else if (filter === 'out') {
    filtered = filtered.filter(p => p.stock === 0);
  }
  
  displayProducts(filtered);
}

// ===== LOAD PRODUCTS =====
async function loadProducts() {
  try {
    const response = await fetch(API_URL);
    const products = await response.json();

    allProducts = products;
    updateStats(products);
    displayProducts(products);
  } catch (error) {
    document.getElementById('productsList').innerHTML = `
      <div class="empty-message">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/>
          <path d="M12 8v4m0 4h.01"/>
        </svg>
        <p>Unable to load products. Please check your connection.</p>
      </div>
    `;
    showNotification('Connection Error', 'Failed to load products', 'error');
  }
}

// ===== DISPLAY PRODUCTS =====
function displayProducts(products) {
  const container = document.getElementById('productsList');

  if (products.length === 0) {
    container.innerHTML = `
      <div class="empty-message">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <path d="M3 9h18M9 21V9"/>
        </svg>
        <p>No products found matching your criteria</p>
      </div>
    `;
    return;
  }

  container.innerHTML = products.map((p, index) => {
    const stockClass = p.stock === 0 ? 'out' : p.stock < 10 ? 'low' : 'high';
    
    return `
      <div class="product-box" style="animation-delay: ${index * 0.05}s">
        <div class="product-top">
          <div class="product-info">
            <h3>${p.name}</h3>
            <span class="sku-tag">${p.sku}</span>
          </div>
          <div class="stock-number ${stockClass}">
            ${p.stock} ${p.stock === 1 ? 'unit' : 'units'}
          </div>
        </div>

        <div class="product-stats">
          <div class="stat-box">
            <div class="stat-box-number positive">+${p.total_increased || 0}</div>
            <div class="stat-box-label">Increased</div>
          </div>
          <div class="stat-box">
            <div class="stat-box-number negative">-${p.total_decreased || 0}</div>
            <div class="stat-box-label">Decreased</div>
          </div>
        </div>

        <div class="product-actions">
          <input type="number" id="qty-${p.id}" value="1" min="1" placeholder="Qty">
          <button class="action-button btn-add" onclick="updateStock(${p.id}, 'increase', '${p.name}')">
            Add Stock
          </button>
          <button class="action-button btn-remove" onclick="confirmStockDecrease(${p.id}, '${p.name}')">
            Remove
          </button>
          <button class="action-button btn-history" onclick="viewTransactions(${p.id}, '${p.name}')">
            History
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// ===== CONFIRMATION MODAL =====
function confirmStockDecrease(id, name) {
  const qty = parseInt(document.getElementById(`qty-${id}`).value);
  
  if (!qty || qty <= 0) {
    showNotification('Invalid Quantity', 'Please enter a valid quantity', 'error');
    return;
  }
  
  const modal = document.getElementById('confirmModal');
  const modalIcon = modal.querySelector('.modal-icon');
  
  modalIcon.className = 'modal-icon warning';
  modalIcon.textContent = '⚠️';
  
  document.getElementById('modalTitle').textContent = 'Confirm Stock Removal';
  document.getElementById('modalMessage').textContent = 
    `Are you sure you want to remove ${qty} units from "${name}"?`;
  
  document.getElementById('modalConfirm').onclick = () => {
    updateStock(id, 'decrease', name);
    closeModal();
  };
  
  modal.classList.add('active');
}

function closeModal() {
  document.getElementById('confirmModal').classList.remove('active');
}

// Close modal on outside click
document.getElementById('confirmModal').addEventListener('click', (e) => {
  if (e.target.id === 'confirmModal') {
    closeModal();
  }
});

// ===== UPDATE STOCK =====
async function updateStock(id, action, name) {
  const qty = parseInt(document.getElementById(`qty-${id}`).value);

  if (!qty || qty <= 0) {
    showNotification('Invalid Quantity', 'Please enter a valid quantity', 'error');
    return;
  }

  try {
    const response = await fetch(`${API_URL}/${id}/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: qty })
    });

    if (response.ok) {
      const actionText = action === 'increase' ? 'Added' : 'Removed';
      const actionEmoji = action === 'increase' ? '📈' : '📉';
      
      showNotification(
        `Stock ${actionText}!`,
        `${actionEmoji} ${qty} units ${action === 'increase' ? 'added to' : 'removed from'} "${name}"`,
        'success'
      );
      
      // Add to recent activity
      addRecentActivity(actionText, name, qty);
      
      loadProducts();
    } else {
      const error = await response.json();
      showNotification('Update Failed', error.message, 'error');
    }
  } catch (error) {
    showNotification('Connection Error', 'Failed to update stock', 'error');
  }
}

// ===== RECENT ACTIVITY =====
function addRecentActivity(action, productName, quantity) {
  const activity = {
    action,
    productName,
    quantity,
    time: new Date()
  };
  
  recentActivities.unshift(activity);
  recentActivities = recentActivities.slice(0, 5); // Keep only last 5
  
  displayRecentActivity();
}

function displayRecentActivity() {
  const container = document.getElementById('recentActivity');
  
  if (recentActivities.length === 0) {
    container.innerHTML = '<div class="empty-message small"><p>No recent activity</p></div>';
    return;
  }
  
  container.innerHTML = recentActivities.map((activity, index) => {
    const isIncrease = activity.action === 'Added' || activity.action === 'Created';
    const icon = isIncrease ? '📈' : '📉';
    const timeAgo = getTimeAgo(activity.time);
    
    return `
      <div class="activity-item" style="animation-delay: ${index * 0.05}s">
        <div class="activity-icon ${isIncrease ? 'increase' : 'decrease'}">
          ${icon}
        </div>
        <div class="activity-content">
          <div>
            <strong>${activity.action}</strong> ${activity.quantity} units
          </div>
          <small>${activity.productName}</small>
        </div>
        <div class="activity-time">${timeAgo}</div>
      </div>
    `;
  }).join('');
}

function getTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

// ===== FILTER TRANSACTIONS =====
function filterTransactions(filter) {
  currentTransactionFilter = filter;
  
  // Update active button
  document.querySelectorAll('.transaction-filters .filter-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  event.target.classList.add('active');
  
  displayTransactions(currentTransactions, filter);
}

// ===== VIEW TRANSACTIONS =====
async function viewTransactions(id, name) {
  try {
    const response = await fetch(`${API_URL}/${id}/transactions`);
    const transactions = await response.json();

    currentTransactions = transactions;
    document.getElementById('productName').textContent = name;
    
    // Show transaction stats
    const statsBar = document.getElementById('transactionStats');
    if (transactions.length > 0) {
      statsBar.style.display = 'grid';
      
      const totalIncreased = transactions
        .filter(t => t.type === 'INCREASE')
        .reduce((sum, t) => sum + t.quantity, 0);
      
      const totalDecreased = transactions
        .filter(t => t.type === 'DECREASE')
        .reduce((sum, t) => sum + t.quantity, 0);
      
      const netChange = totalIncreased - totalDecreased;
      
      document.getElementById('totalTransactions').textContent = transactions.length;
      document.getElementById('transactionsIncreased').textContent = totalIncreased;
      document.getElementById('transactionsDecreased').textContent = totalDecreased;
      
      const netChangeEl = document.getElementById('netChange');
      netChangeEl.textContent = netChange >= 0 ? `+${netChange}` : netChange;
      netChangeEl.className = `value ${netChange >= 0 ? 'green' : 'red'}`;
    } else {
      statsBar.style.display = 'none';
    }

    displayTransactions(transactions);

    // Smooth scroll to transactions
    document.querySelector('.transactions-card').scrollIntoView({ 
      behavior: 'smooth',
      block: 'nearest'
    });
  } catch (error) {
    showNotification('Load Failed', 'Failed to load transaction history', 'error');
  }
}

// ===== DISPLAY TRANSACTIONS =====
function displayTransactions(transactions, filter = 'all') {
  const container = document.getElementById('transactions');

  if (transactions.length === 0) {
    container.innerHTML = `
      <div class="empty-message">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 11l3 3L22 4"/>
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
        </svg>
        <p>No transactions recorded for this product</p>
      </div>
    `;
    return;
  }
  
  // Filter transactions
  let filtered = transactions;
  if (filter === 'increase') {
    filtered = transactions.filter(t => t.type === 'INCREASE');
  } else if (filter === 'decrease') {
    filtered = transactions.filter(t => t.type === 'DECREASE');
  }
  
  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-message">
        <p>No ${filter} transactions found</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map((t, index) => `
    <div class="transaction-box ${t.type.toLowerCase()}" style="animation-delay: ${index * 0.05}s">
      <div class="transaction-left">
        <span class="transaction-label ${t.type.toLowerCase()}">${t.type}</span>
        <span class="transaction-quantity">${t.quantity} units</span>
      </div>
      <div class="transaction-date">
        ${new Date(t.timestamp).toLocaleString('en-IN', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })}
      </div>
    </div>
  `).join('');
}

// ===== KEYBOARD SHORTCUTS =====
document.addEventListener('keydown', (e) => {
  // Ctrl/Cmd + R to refresh
  if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
    e.preventDefault();
    loadProducts();
    showNotification('Refreshed', 'Product list updated', 'info');
  }
  
  // Escape to close modal
  if (e.key === 'Escape') {
    closeModal();
  }
  
  // Ctrl/Cmd + F to focus search
  if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
    e.preventDefault();
    document.getElementById('searchInput').focus();
  }
});

// ===== AUTO-REFRESH TIMER =====
let autoRefreshInterval;

function startAutoRefresh() {
  autoRefreshInterval = setInterval(() => {
    loadProducts();
    console.log('Auto-refresh: Products updated');
  }, 30000); // 30 seconds
}

function stopAutoRefresh() {
  if (autoRefreshInterval) {
    clearInterval(autoRefreshInterval);
  }
}

// Start auto-refresh when page is visible, stop when hidden
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopAutoRefresh();
  } else {
    startAutoRefresh();
    loadProducts(); // Refresh immediately when page becomes visible
  }
});

// ===== INITIALIZE =====
window.addEventListener('DOMContentLoaded', () => {
  loadProducts();
  startAutoRefresh();
  
  // Welcome notification
  setTimeout(() => {
    showNotification(
      'Welcome to InventoryHub!',
      'Your inventory management system is ready',
      'info'
    );
  }, 500);
});

// ===== PERFORMANCE OPTIMIZATION =====
// Debounce search input
let searchTimeout;
const originalSearch = searchProducts;
searchProducts = function() {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(originalSearch, 300);
};

// ===== ERROR HANDLING =====
window.addEventListener('error', (e) => {
  console.error('Global error:', e.error);
  showNotification('Error Occurred', 'Something went wrong. Please refresh the page.', 'error');
});

// ===== CLEANUP ON PAGE UNLOAD =====
window.addEventListener('beforeunload', () => {
  stopAutoRefresh();
});
