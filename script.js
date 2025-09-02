class FinanceTracker {
    constructor() {
        this.transactions = this.loadTransactions();
        this.chart = null;
        this.initializeApp();
    }

    initializeApp() {
        this.bindEvents();
        this.updateDisplay();
        this.renderChart();
    }

    bindEvents() {
        const form = document.getElementById('transactionForm');
        form.addEventListener('submit', (e) => this.handleAddTransaction(e));
    }

    handleAddTransaction(e) {
        e.preventDefault();
        
        const description = document.getElementById('description').value.trim();
        const amount = parseFloat(document.getElementById('amount').value);
        const type = document.getElementById('type').value;
        const category = document.getElementById('category').value;

        if (!description || !amount || !type || !category) {
            this.showMessage('Please fill in all fields', 'error');
            return;
        }

        const transaction = {
            id: Date.now(),
            description,
            amount,
            type,
            category,
            date: new Date().toLocaleDateString()
        };

        this.transactions.push(transaction);
        this.saveTransactions();
        this.updateDisplay();
        this.renderChart();
        this.clearForm();
        this.showMessage('Transaction added successfully!', 'success');
    }

    deleteTransaction(id) {
        this.transactions = this.transactions.filter(transaction => transaction.id !== id);
        this.saveTransactions();
        this.updateDisplay();
        this.renderChart();
        this.showMessage('Transaction deleted successfully!', 'success');
    }

    updateDisplay() {
        this.updateBalances();
        this.renderTransactions();
    }

    updateBalances() {
        const income = this.transactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const expenses = this.transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const balance = income - expenses;

        document.getElementById('totalBalance').textContent = this.formatCurrency(balance);
        document.getElementById('totalIncome').textContent = this.formatCurrency(income);
        document.getElementById('totalExpenses').textContent = this.formatCurrency(expenses);

        // Update balance color based on positive/negative
        const balanceElement = document.getElementById('totalBalance');
        balanceElement.style.color = balance >= 0 ? '#10b981' : '#ef4444';
    }

    renderTransactions() {
        const container = document.getElementById('transactionsList');
        
        if (this.transactions.length === 0) {
            container.innerHTML = `
                <div class="no-transactions">
                    <p>No transactions yet. Add your first transaction above!</p>
                </div>
            `;
            return;
        }

        const transactionsHTML = this.transactions
            .slice()
            .reverse()
            .map(transaction => `
                <div class="transaction-item">
                    <div class="transaction-details">
                        <div class="transaction-description">${transaction.description}</div>
                        <div class="transaction-category">${transaction.category}</div>
                    </div>
                    <div class="transaction-amount ${transaction.type}">
                        ${transaction.type === 'income' ? '+' : '-'}${this.formatCurrency(transaction.amount)}
                    </div>
                    <button class="delete-btn" onclick="tracker.deleteTransaction(${transaction.id})">
                        Delete
                    </button>
                </div>
            `)
            .join('');

        container.innerHTML = transactionsHTML;
    }

    renderChart() {
        const canvas = document.getElementById('expenseChart');
        const noDataElement = document.getElementById('noChartData');
        
        const expenses = this.transactions.filter(t => t.type === 'expense');
        
        if (expenses.length === 0) {
            noDataElement.classList.add('show');
            canvas.style.display = 'none';
            if (this.chart) {
                this.chart.destroy();
                this.chart = null;
            }
            return;
        }

        noDataElement.classList.remove('show');
        canvas.style.display = 'block';

        const categoryTotals = expenses.reduce((acc, transaction) => {
            acc[transaction.category] = (acc[transaction.category] || 0) + transaction.amount;
            return acc;
        }, {});

        const labels = Object.keys(categoryTotals);
        const data = Object.values(categoryTotals);
        const colors = this.generateColors(labels.length);

        if (this.chart) {
            this.chart.destroy();
        }

        const ctx = canvas.getContext('2d');
        this.chart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderColor: '#2f2f2f',
                    borderWidth: 2,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#f6f6f6',
                            padding: 20,
                            font: {
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: '#2f2f2f',
                        titleColor: '#f6f6f6',
                        bodyColor: '#f6f6f6',
                        borderColor: '#ffcb74',
                        borderWidth: 1,
                        callbacks: {
                            label: (context) => {
                                const label = context.label || '';
                                const value = this.formatCurrency(context.parsed);
                                const percentage = ((context.parsed / data.reduce((a, b) => a + b, 0)) * 100).toFixed(1);
                                return `${label}: ${value} (${percentage}%)`;
                            }
                        }
                    }
                },
                elements: {
                    arc: {
                        borderWidth: 2
                    }
                }
            }
        });
    }

    generateColors(count) {
        const colors = [
            '#ffcb74', '#ff9800', '#ff5722', '#e91e63',
            '#9c27b0', '#673ab7', '#3f51b5', '#2196f3',
            '#03a9f4', '#00bcd4', '#009688', '#4caf50'
        ];
        return colors.slice(0, count);
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(Math.abs(amount));
    }

    clearForm() {
        document.getElementById('transactionForm').reset();
    }

    showMessage(message, type) {
        // Remove existing message if any
        const existingMessage = document.querySelector('.success-message');
        if (existingMessage) {
            existingMessage.remove();
        }

        const messageElement = document.createElement('div');
        messageElement.className = `success-message ${type === 'error' ? 'error-message' : ''}`;
        messageElement.textContent = message;
        
        if (type === 'error') {
            messageElement.style.background = '#ef4444';
        }

        const formSection = document.querySelector('.form-section');
        formSection.insertBefore(messageElement, formSection.firstChild);
        
        // Show message
        setTimeout(() => {
            messageElement.classList.add('show');
        }, 10);

        // Hide message after 3 seconds
        setTimeout(() => {
            messageElement.classList.remove('show');
            setTimeout(() => {
                if (messageElement.parentNode) {
                    messageElement.remove();
                }
            }, 300);
        }, 3000);
    }

    saveTransactions() {
        localStorage.setItem('financeTrackerTransactions', JSON.stringify(this.transactions));
    }

    loadTransactions() {
        const saved = localStorage.getItem('financeTrackerTransactions');
        return saved ? JSON.parse(saved) : [];
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.tracker = new FinanceTracker();
});

// Add some sample data on first load for demonstration
document.addEventListener('DOMContentLoaded', () => {
    const hasExistingData = localStorage.getItem('financeTrackerTransactions');
    
    if (!hasExistingData) {
        const sampleTransactions = [
            {
                id: 1,
                description: 'Monthly Salary',
                amount: 5000,
                type: 'income',
                category: 'Salary',
                date: new Date().toLocaleDateString()
            },
            {
                id: 2,
                description: 'Grocery Shopping',
                amount: 150,
                type: 'expense',
                category: 'Food',
                date: new Date().toLocaleDateString()
            },
            {
                id: 3,
                description: 'Gas Station',
                amount: 60,
                type: 'expense',
                category: 'Transport',
                date: new Date().toLocaleDateString()
            },
            {
                id: 4,
                description: 'Movie Tickets',
                amount: 25,
                type: 'expense',
                category: 'Entertainment',
                date: new Date().toLocaleDateString()
            }
        ];
        
        localStorage.setItem('financeTrackerTransactions', JSON.stringify(sampleTransactions));
    }
});