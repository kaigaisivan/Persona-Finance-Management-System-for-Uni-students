const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const { protect } = require('../middleware/auth');

router.use(protect);

// @route GET /api/dashboard/summary
router.get('/summary', async (req, res) => {
  try {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Current month totals
    const monthlyTotals = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          $expr: {
            $and: [
              { $eq: [{ $month: '$date' }, currentMonth] },
              { $eq: [{ $year: '$date' }, currentYear] }
            ]
          }
        }
      },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    const income = monthlyTotals.find(t => t._id === 'income')?.total || 0;
    const expenses = monthlyTotals.find(t => t._id === 'expense')?.total || 0;
    const balance = income - expenses;
    const savingsRate = income > 0 ? ((income - expenses) / income * 100).toFixed(1) : 0;

    // Last 6 months trend
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const trend = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            month: { $month: '$date' },
            year: { $year: '$date' },
            type: '$type'
          },
          total: { $sum: '$amount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Top spending categories this month
    const topCategories = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          type: 'expense',
          $expr: {
            $and: [
              { $eq: [{ $month: '$date' }, currentMonth] },
              { $eq: [{ $year: '$date' }, currentYear] }
            ]
          }
        }
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' }
        }
      },
      { $sort: { total: -1 } },
      { $limit: 5 }
    ]);

    // Recent transactions
    const recentTransactions = await Transaction.find({ user: req.user._id })
      .sort('-date')
      .limit(5);

    // Budget overview
    const budgets = await Budget.find({
      user: req.user._id,
      month: currentMonth,
      year: currentYear
    });

    const totalBudgeted = budgets.reduce((sum, b) => sum + b.limit, 0);
    const totalBudgetSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
    const overBudgetCount = budgets.filter(b => b.spent > b.limit).length;

    res.json({
      success: true,
      data: {
        summary: {
          income,
          expenses,
          balance,
          savingsRate,
          transactionCount: monthlyTotals.reduce((s, t) => s + t.count, 0)
        },
        trend,
        topCategories,
        recentTransactions,
        budgetOverview: {
          totalBudgeted,
          totalBudgetSpent,
          overBudgetCount,
          budgetCount: budgets.length
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
