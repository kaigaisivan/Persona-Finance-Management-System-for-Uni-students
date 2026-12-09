const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const { protect } = require('../middleware/auth');

router.use(protect);

// Helper: format currency
const fmt = (amount) => `KES ${Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;

// Helper: get date range based on report type
const getDateRange = (type, day, month, year, startDate, endDate) => {
  if (type === 'daily') {
    const start = new Date(year, month - 1, day, 0, 0, 0);
    const end = new Date(year, month - 1, day, 23, 59, 59);
    return { start, end, label: `${day}/${month}/${year}` };
  } else if (type === 'custom') {
    return {
      start: new Date(startDate + 'T00:00:00'),
      end: new Date(endDate + 'T23:59:59'),
      label: `${startDate} to ${endDate}`
    };
  } else {
    // monthly (default)
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);
    const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'long' });
    return { start, end, label: `${monthName} ${year}` };
  }
};

// Generate HTML report
const generateHTML = (transactions, budgets, user, label, type) => {
  const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = income - expenses;
  const savingsRate = income > 0 ? ((balance / income) * 100).toFixed(1) : 0;

  const categoryMap = {};
  transactions.filter(t => t.type === 'expense').forEach(t => {
    categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;
  });
  const categories = Object.entries(categoryMap).sort((a, b) => b[1] - a[1]);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>PFMS ${type.charAt(0).toUpperCase() + type.slice(1)} Report - ${label}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #fff; padding: 40px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; padding-bottom: 20px; border-bottom: 3px solid #22c55e; }
    .logo { font-size: 24px; font-weight: 800; color: #22c55e; }
    .logo span { color: #1e293b; }
    .report-info { text-align: right; font-size: 13px; color: #64748b; }
    .report-info strong { color: #1e293b; display: block; font-size: 18px; margin-bottom: 4px; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; }
    .badge.daily { background: #dbeafe; color: #1d4ed8; }
    .badge.monthly { background: #dcfce7; color: #16a34a; }
    .badge.custom { background: #fef3c7; color: #d97706; }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 32px; }
    .stat { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
    .stat.income { border-left: 4px solid #22c55e; }
    .stat.expense { border-left: 4px solid #ef4444; }
    .stat.balance { border-left: 4px solid #3b82f6; }
    .stat.savings { border-left: 4px solid #f59e0b; }
    .stat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 6px; }
    .stat-value { font-size: 20px; font-weight: 700; }
    .green { color: #16a34a; } .red { color: #dc2626; } .blue { color: #2563eb; } .amber { color: #d97706; }
    .section { margin-bottom: 28px; }
    .section-title { font-size: 15px; font-weight: 700; color: #1e293b; margin-bottom: 12px; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { background: #f1f5f9; padding: 10px 12px; text-align: left; font-weight: 600; color: #475569; font-size: 11px; text-transform: uppercase; }
    td { padding: 9px 12px; border-bottom: 1px solid #f1f5f9; color: #334155; }
    tr:last-child td { border-bottom: none; }
    .pill { display: inline-block; padding: 2px 8px; border-radius: 20px; font-size: 11px; font-weight: 600; }
    .pill.income { background: #dcfce7; color: #16a34a; }
    .pill.expense { background: #fee2e2; color: #dc2626; }
    .amount.income { color: #16a34a; font-weight: 600; }
    .amount.expense { color: #dc2626; font-weight: 600; }
    .summary-row td { font-weight: 700; background: #f8fafc; }
    .cat-bar { height: 6px; background: #22c55e; border-radius: 3px; display: inline-block; }
    .empty { text-align: center; padding: 40px; color: #94a3b8; font-size: 14px; }
    .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; text-align: center; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">PFMS <span>Finance</span></div>
      <div style="font-size:13px;color:#64748b;margin-top:4px;">Personal Finance Management System</div>
    </div>
    <div class="report-info">
      <div class="badge ${type}">${type.charAt(0).toUpperCase() + type.slice(1)} Report</div>
      <strong>${label}</strong>
      Generated: ${new Date().toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' })}<br>
      Account: ${user.name}<br>
      Email: ${user.email}
    </div>
  </div>

  <div class="stats">
    <div class="stat income">
      <div class="stat-label">Total Income</div>
      <div class="stat-value green">${fmt(income)}</div>
    </div>
    <div class="stat expense">
      <div class="stat-label">Total Expenses</div>
      <div class="stat-value red">${fmt(expenses)}</div>
    </div>
    <div class="stat balance">
      <div class="stat-label">Net Balance</div>
      <div class="stat-value ${balance >= 0 ? 'green' : 'red'}">${fmt(balance)}</div>
    </div>
    <div class="stat savings">
      <div class="stat-label">Savings Rate</div>
      <div class="stat-value amber">${savingsRate}%</div>
    </div>
  </div>

  ${categories.length > 0 ? `
  <div class="section">
    <div class="section-title">Spending by Category</div>
    <table>
      <thead><tr><th>Category</th><th>Amount</th><th>% of Expenses</th><th style="width:200px">Breakdown</th></tr></thead>
      <tbody>
        ${categories.map(([cat, amt]) => `
          <tr>
            <td>${cat}</td>
            <td class="amount expense">${fmt(amt)}</td>
            <td>${expenses > 0 ? ((amt / expenses) * 100).toFixed(1) : 0}%</td>
            <td><div class="cat-bar" style="width:${expenses > 0 ? Math.min((amt / expenses) * 180, 180) : 0}px"></div></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>` : ''}

  ${budgets.length > 0 && type !== 'daily' ? `
  <div class="section">
    <div class="section-title">Budget Overview</div>
    <table>
      <thead><tr><th>Category</th><th>Budget Limit</th><th>Spent</th><th>Remaining</th><th>Status</th></tr></thead>
      <tbody>
        ${budgets.map(b => `
          <tr>
            <td>${b.category}</td>
            <td>${fmt(b.limit)}</td>
            <td class="amount expense">${fmt(b.spent)}</td>
            <td class="${b.spent > b.limit ? 'amount expense' : 'amount income'}">${fmt(b.limit - b.spent)}</td>
            <td><span class="pill ${b.spent > b.limit ? 'expense' : 'income'}">${b.spent > b.limit ? 'Over Budget' : 'On Track'}</span></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>` : ''}

  <div class="section">
    <div class="section-title">All Transactions (${transactions.length})</div>
    ${transactions.length === 0 ? `<div class="empty">No transactions found for this period</div>` : `
    <table>
      <thead><tr><th>Date</th><th>Time</th><th>Type</th><th>Category</th><th>Description</th><th>Method</th><th>Amount</th></tr></thead>
      <tbody>
        ${transactions.map(t => `
          <tr>
            <td>${new Date(t.date).toLocaleDateString('en-KE')}</td>
            <td>${new Date(t.date).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })}</td>
            <td><span class="pill ${t.type}">${t.type.charAt(0).toUpperCase() + t.type.slice(1)}</span></td>
            <td>${t.category}</td>
            <td>${t.description || '-'}</td>
            <td style="text-transform:capitalize">${t.paymentMethod || 'cash'}</td>
            <td class="amount ${t.type}">${t.type === 'income' ? '+' : '-'}${fmt(t.amount)}</td>
          </tr>
        `).join('')}
        <tr class="summary-row">
          <td colspan="6">Net Balance</td>
          <td class="amount ${balance >= 0 ? 'income' : 'expense'}">${balance >= 0 ? '+' : ''}${fmt(balance)}</td>
        </tr>
      </tbody>
    </table>`}
  </div>

  <div class="footer">
    PFMS — Personal Finance Management System &nbsp;|&nbsp; ${user.name} &nbsp;|&nbsp; ${label} &nbsp;|&nbsp; Generated ${new Date().toLocaleDateString('en-KE')}
  </div>

  <script>window.onload = () => window.print();</script>
</body>
</html>`;
};

// Generate CSV
const generateCSV = (transactions, user, label) => {
  const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const headers = ['Date', 'Time', 'Type', 'Category', 'Description', 'Payment Method', 'Amount (KES)'];
  const rows = transactions.map(t => [
    new Date(t.date).toLocaleDateString('en-KE'),
    new Date(t.date).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }),
    t.type.charAt(0).toUpperCase() + t.type.slice(1),
    t.category,
    `"${(t.description || '').replace(/"/g, '""')}"`,
    t.paymentMethod || 'cash',
    t.type === 'income' ? t.amount.toFixed(2) : `-${t.amount.toFixed(2)}`
  ]);

  return [
    `PFMS Financial Report - ${label}`,
    `Generated: ${new Date().toLocaleDateString('en-KE')}`,
    `User: ${user.name}`,
    '',
    headers.join(','),
    ...rows.map(r => r.join(',')),
    '',
    `Total Income,,,,,, ${income.toFixed(2)}`,
    `Total Expenses,,,,,, ${expenses.toFixed(2)}`,
    `Net Balance,,,,,, ${(income - expenses).toFixed(2)}`
  ].join('\n');
};

// @route GET /api/reports/download/pdf
router.get('/download/pdf', async (req, res) => {
  try {
    const { type = 'monthly', day, month, year, startDate, endDate } = req.query;
    const now = new Date();
    const { start, end, label } = getDateRange(
      type,
      parseInt(day) || now.getDate(),
      parseInt(month) || now.getMonth() + 1,
      parseInt(year) || now.getFullYear(),
      startDate,
      endDate
    );

    const [transactions, budgets] = await Promise.all([
      Transaction.find({ user: req.user._id, date: { $gte: start, $lte: end } }).sort('date'),
      type !== 'daily' ? Budget.find({
        user: req.user._id,
        month: parseInt(month) || now.getMonth() + 1,
        year: parseInt(year) || now.getFullYear()
      }) : []
    ]);

    const html = generateHTML(transactions, budgets, req.user, label, type);
    res.setHeader('Content-Type', 'text/html');
    res.send(html);

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route GET /api/reports/download/csv
router.get('/download/csv', async (req, res) => {
  try {
    const { type = 'monthly', day, month, year, startDate, endDate } = req.query;
    const now = new Date();
    const { start, end, label } = getDateRange(
      type,
      parseInt(day) || now.getDate(),
      parseInt(month) || now.getMonth() + 1,
      parseInt(year) || now.getFullYear(),
      startDate,
      endDate
    );

    const transactions = await Transaction.find({
      user: req.user._id,
      date: { $gte: start, $lte: end }
    }).sort('date');

    const csv = generateCSV(transactions, req.user, label);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="PFMS-Report-${label.replace(/\s/g, '-')}.csv"`);
    res.send(csv);

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;