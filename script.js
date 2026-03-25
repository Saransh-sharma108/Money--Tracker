/**
 * Money Tracker Web App - Main JavaScript
 * Handles transaction management, UI updates, data persistence, and analytics
 */

// ==========================================
// DATA MANAGEMENT
// ==========================================

/**
 * DataStore - Handles localStorage operations for transactions
 */
const DataStore = {
  key: 'moneyTrackerTransactions',

  /**
   * Retrieve transactions from localStorage
   * @returns {Array} Array of transaction objects
   */
  get: () => {
    try {
      const data = localStorage.getItem(DataStore.key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading transactions:', error);
      return [];
    }
  },

  /**
   * Save transactions to localStorage
   * @param {Array} data - Array of transaction objects
   */
  save: (data) => {
    try {
      localStorage.setItem(DataStore.key, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving transactions:', error);
    }
  },

  /**
   * Clear all transactions from localStorage
   */
  clear: () => {
    try {
      localStorage.removeItem(DataStore.key);
    } catch (error) {
      console.error('Error clearing transactions:', error);
    }
  }
};

// ==========================================
// GLOBAL STATE
// ==========================================

let transactions = DataStore.get(); // Main data array
let currentView = 'monthly'; // Current time filter: 'daily', 'weekly', 'monthly', 'yearly'
let chartInstance = null; // Chart.js instance
let selectedDate = new Date(); // Currently selected date
let currentMonth = selectedDate.getMonth(); // Calendar month
let currentYear = selectedDate.getFullYear(); // Calendar year

// ==========================================
// DOM ELEMENTS
// ==========================================

// Form elements
const submitBtn = document.getElementById('submit-btn');
const amountInput = document.getElementById('amount');
const descriptionInput = document.getElementById('description');
const radioIncome = document.getElementById('type-income');
const radioExpense = document.getElementById('type-expense');

// UI elements
const historyList = document.getElementById('history-list');
const totalIncomeEl = document.getElementById('dash-total-income');
const totalExpenseEl = document.getElementById('dash-total-expense');
const totalBalanceEl = document.getElementById('dash-total-balance');
const clearBtn = document.getElementById('clear-data-btn');

// Calendar elements
const dateTrigger = document.getElementById('date-trigger');
const selectedDateText = document.getElementById('selected-date-text');
const calendarModal = document.getElementById('calendar-modal-overlay');
const closeCalendarBtn = document.getElementById('close-calendar');
const prevMonthBtn = document.getElementById('prev-month');
const nextMonthBtn = document.getElementById('next-month');
const monthYearText = document.getElementById('calendar-month-year');
const calendarDays = document.getElementById('calendar-days');

// ==========================================
// TRANSACTION TYPE TOGGLE
// ==========================================

/**
 * Update submit button appearance based on selected transaction type
 */
function updateTransactionTypeUI() {
  if (radioIncome.checked) {
    submitBtn.textContent = 'Add Income';
    submitBtn.style.setProperty('background', 'linear-gradient(135deg, #10b981 0%, #059669 100%)', 'important');
  } else {
    submitBtn.textContent = 'Add Expense';
    submitBtn.style.setProperty('background', 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', 'important');
  }
}

/**
 * Get the currently selected transaction type
 * @returns {string} 'income' or 'expense'
 */
function getSelectedTransactionType() {
  return document.querySelector('input[name="transaction-type"]:checked').value;
}

// ==========================================
// CALENDAR FUNCTIONALITY
// ==========================================

/**
 * Update the displayed date text
 */
function updateDateUI() {
  const options = { weekday: 'short', month: 'short', day: 'numeric' };
  const today = new Date();
  if (selectedDate.toDateString() === today.toDateString()) {
    selectedDateText.innerText = `Today, ${selectedDate.getDate()} ${selectedDate.toLocaleString('default', { month: 'short' })}`;
  } else {
    selectedDateText.innerText = selectedDate.toLocaleDateString('en-US', options);
  }
}

/**
 * Render the calendar for the given month and year
 * @param {number} month - Month (0-11)
 * @param {number} year - Year
 */
function renderCalendar(month, year) {
  calendarDays.innerHTML = '';

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  monthYearText.innerText = `${new Date(year, month).toLocaleString('default', { month: 'long' })} ${year}`;

  // Add empty cells for days before the first day of the month
  for (let i = 0; i < firstDay; i++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'calendar-date empty';
    calendarDays.appendChild(emptyCell);
  }

  // Add day cells
  for (let day = 1; day <= daysInMonth; day++) {
    const dateCell = document.createElement('div');
    dateCell.className = 'calendar-date';
    dateCell.innerText = day;

    // Highlight today
    if (day === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
      dateCell.classList.add('today');
    }

    // Highlight selected date
    if (day === selectedDate.getDate() && month === selectedDate.getMonth() && year === selectedDate.getFullYear()) {
      dateCell.classList.add('selected');
    }

    // Add click handler
    dateCell.addEventListener('click', () => {
      selectedDate = new Date(year, month, day);
      updateDateUI();
      closeCalendar();
    });

    calendarDays.appendChild(dateCell);
  }
}

/**
 * Open the calendar modal
 */
function openCalendar() {
  calendarModal.classList.add('active');
  renderCalendar(currentMonth, currentYear);
}

/**
 * Close the calendar modal
 */
function closeCalendar() {
  calendarModal.classList.remove('active');
}

// ==========================================
// TRANSACTION MANAGEMENT
// ==========================================

/**
 * Add a new transaction
 */
function addTransaction() {
  const amount = parseFloat(amountInput.value);
  const description = descriptionInput.value.trim();
  const type = getSelectedTransactionType();

  if (!amount || !description) {
    alert('Please fill in all fields');
    return;
  }

  const transaction = {
    id: Date.now().toString(), // Unique ID
    amount: amount,
    description: description,
    type: type,
    date: selectedDate.toISOString(),
    timestamp: new Date().toISOString()
  };

  transactions.push(transaction);
  DataStore.save(transactions);

  // Reset form
  amountInput.value = '';
  descriptionInput.value = '';

  // Update UI
  renderTransactions();
  updateAnalytics();
}

/**
 * Delete a transaction by ID
 * @param {string} id - Transaction ID
 */
function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  DataStore.save(transactions);
  renderTransactions();
  updateAnalytics();
}

/**
 * Clear all transactions
 */
function clearAllTransactions() {
  if (confirm('Are you sure you want to delete all transactions? This action cannot be undone.')) {
    transactions = [];
    DataStore.clear();
    renderTransactions();
    updateAnalytics();
  }
}

// ==========================================
// UI RENDERING
// ==========================================

/**
 * Render the transaction history list
 */
function renderTransactions() {
  historyList.innerHTML = '';

  const filtered = getFilteredTransactions();

  if (filtered.length === 0) {
    const rangeText = {
      'daily': 'today',
      'weekly': 'this week',
      'monthly': 'this month',
      'yearly': 'this year'
    }[currentView] || 'this period';

    historyList.innerHTML = `<div style="color: var(--text-secondary); text-align: center; padding: 20px;">No transactions found ${rangeText}.</div>`;
    return;
  }

  filtered.forEach(t => {
    const item = document.createElement('div');
    item.className = 'history-item';

    item.innerHTML = `
      <div class="history-details">
        <span class="history-cat">${t.description}</span>
        <span class="history-date">${new Date(t.date).toLocaleDateString()}</span>
      </div>
      <div class="history-meta">
        <span class="history-amt ${t.type}">${t.type === 'income' ? '+' : '-'}${t.amount.toFixed(2)}</span>
        <button class="edit-btn" data-id="${t.id}">✏️</button>
        <button class="delete-btn" data-id="${t.id}">🗑️</button>
      </div>
    `;

    item.querySelector('.delete-btn').addEventListener('click', function() {
      deleteTransaction(this.getAttribute('data-id'));
    });

    item.querySelector('.edit-btn').addEventListener('click', function() {
      // Placeholder for edit functionality
      alert('Edit functionality coming soon!');
    });

    historyList.appendChild(item);
  });
}

/**
 * Get transactions filtered by current view
 * @returns {Array} Filtered transactions
 */
function getFilteredTransactions() {
  const now = new Date();
  return transactions.filter(t => {
    const d = new Date(t.date);
    switch (currentView) {
      case 'daily':
        return d.toDateString() === now.toDateString();
      case 'weekly':
        const weekAgo = new Date(now);
        weekAgo.setDate(now.getDate() - 7);
        return d >= weekAgo;
      case 'monthly':
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      case 'yearly':
        return d.getFullYear() === now.getFullYear();
      default:
        return true;
    }
  });
}

// ==========================================
// ANALYTICS & CHART
// ==========================================

/**
 * Update analytics display and chart
 */
function updateAnalytics() {
  const filtered = getFilteredTransactions();

  let income = 0;
  let expense = 0;

  filtered.forEach(t => {
    if (t.type === 'income') {
      income += t.amount;
    } else {
      expense += t.amount;
    }
  });

  const balance = income - expense;

  totalIncomeEl.textContent = income.toFixed(2);
  totalExpenseEl.textContent = expense.toFixed(2);
  totalBalanceEl.textContent = Math.abs(balance).toFixed(2);

  // Update balance sign
  const balanceSymbol = document.getElementById('dash-currency-balance');
  if (balance < 0) {
    balanceSymbol.textContent = '-';
    document.querySelector('.balance-metric').style.borderTopColor = '#ef4444';
  } else {
    balanceSymbol.textContent = '';
    document.querySelector('.balance-metric').style.borderTopColor = '#6366f1';
  }

  // Update chart
  updateChart(income, expense);
}

/**
 * Update the Chart.js chart with new data
 * @param {number} income - Total income
 * @param {number} expense - Total expense
 */
function updateChart(income, expense) {
  if (chartInstance) {
    chartInstance.data.datasets[0].data = [income, expense];
    chartInstance.update();
  } else {
    const ctx = document.getElementById('analyticsChart').getContext('2d');
    chartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Income', 'Expense'],
        datasets: [{
          data: [income, expense],
          backgroundColor: ['#10b981', '#ef4444'],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true
          }
        },
        plugins: {
          legend: {
            display: false
          }
        }
      }
    });
  }
}

// ==========================================
// EVENT LISTENERS
// ==========================================

// Transaction form
submitBtn.addEventListener('click', addTransaction);

// Transaction type toggle
radioIncome.addEventListener('change', updateTransactionTypeUI);
radioExpense.addEventListener('change', updateTransactionTypeUI);

// Label clicks for better UX
document.querySelectorAll('.toggle-btn').forEach(label => {
  label.addEventListener('click', () => {
    const radioId = label.getAttribute('for');
    document.getElementById(radioId).checked = true;
    updateTransactionTypeUI();
  });
});

// Calendar
dateTrigger.addEventListener('click', openCalendar);
closeCalendarBtn.addEventListener('click', closeCalendar);
calendarModal.addEventListener('click', (e) => {
  if (e.target === calendarModal) closeCalendar();
});
prevMonthBtn.addEventListener('click', () => {
  currentMonth--;
  if (currentMonth < 0) {
    currentMonth = 11;
    currentYear--;
  }
  renderCalendar(currentMonth, currentYear);
});
nextMonthBtn.addEventListener('click', () => {
  currentMonth++;
  if (currentMonth > 11) {
    currentMonth = 0;
    currentYear++;
  }
  renderCalendar(currentMonth, currentYear);
});

// View filters
['daily', 'weekly', 'monthly', 'yearly'].forEach(view => {
  const btn = document.getElementById(`view-${view}`);
  if (btn) {
    btn.addEventListener('click', function() {
      currentView = view;
      document.querySelectorAll('.toggle-view').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderTransactions();
      updateAnalytics();
    });
  }
});

// Clear all
clearBtn.addEventListener('click', clearAllTransactions);

// ==========================================
// INITIALIZATION
// ==========================================

// Set initial UI state
updateTransactionTypeUI();
updateDateUI();

// Initial render
renderTransactions();
updateAnalytics();