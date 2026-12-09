const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const { protect } = require('../middleware/auth');

router.use(protect);

// Calculate financial health score
router.get('/', async (req, res) => {
  try {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0, 23, 59, 59);

    // Get last 3 months of transactions
    const threeMonthsAgo = new Date(year, month - 4, 1);
    const allTxns = await Transaction.find({
      user: req.user._id,
      date: { $gte: threeMonthsAgo, $lte: monthEnd }
    }).sort('date');

    const monthTxns = allTxns.filter(t => t.date >= monthStart);
    const budgets = await Budget.find({ user: req.user._id, month, year });

    // ── Factor 1: Savings Rate (30 points) ──────────────────────
    const income = monthTxns.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = monthTxns.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0;
    let savingsScore = 0;
    if (savingsRate >= 30) savingsScore = 30;
    else if (savingsRate >= 20) savingsScore = 24;
    else if (savingsRate >= 10) savingsScore = 18;
    else if (savingsRate >= 0) savingsScore = 10;
    else savingsScore = 0;

    // ── Factor 2: Budget Adherence (25 points) ───────────────────
    let budgetScore = 0;
    if (budgets.length === 0) {
      budgetScore = 10; // No budgets set — partial score
    } else {
      const onTrack = budgets.filter(b => b.spent <= b.limit).length;
      budgetScore = Math.round((onTrack / budgets.length) * 25);
    }

    // ── Factor 3: Spending Consistency (20 points) ───────────────
    // Check if daily spending is consistent (low variance = good)
    let consistencyScore = 20;
    if (allTxns.length > 5) {
      const dailyMap = {};
      allTxns.filter(t => t.type === 'expense').forEach(t => {
        const day = t.date.toISOString().split('T')[0];
        dailyMap[day] = (dailyMap[day] || 0) + t.amount;
      });
      const amounts = Object.values(dailyMap);
      if (amounts.length > 1) {
        const avg = amounts.reduce((s, a) => s + a, 0) / amounts.length;
        const variance = amounts.reduce((s, a) => s + Math.pow(a - avg, 2), 0) / amounts.length;
        const cv = avg > 0 ? Math.sqrt(variance) / avg : 0; // coefficient of variation
        if (cv < 0.3) consistencyScore = 20;
        else if (cv < 0.6) consistencyScore = 15;
        else if (cv < 1.0) consistencyScore = 10;
        else consistencyScore = 5;
      }
    }

    // ── Factor 4: Transaction Tracking (15 points) ───────────────
    // How many days this month have transactions been recorded?
    const daysInMonth = now.getDate();
    const activeDays = new Set(
      monthTxns.map(t => t.date.toISOString().split('T')[0])
    ).size;
    const trackingRate = daysInMonth > 0 ? activeDays / daysInMonth : 0;
    let trackingScore = 0;
    if (trackingRate >= 0.8) trackingScore = 15;
    else if (trackingRate >= 0.5) trackingScore = 10;
    else if (trackingRate >= 0.2) trackingScore = 6;
    else if (monthTxns.length > 0) trackingScore = 3;
    else trackingScore = 0;

    // ── Factor 5: Income vs Expenses (10 points) ─────────────────
    let balanceScore = 0;
    if (income === 0 && expenses === 0) balanceScore = 5;
    else if (income >= expenses * 1.2) balanceScore = 10;
    else if (income >= expenses) balanceScore = 7;
    else if (income >= expenses * 0.8) balanceScore = 4;
    else balanceScore = 0;

    // ── Total Score ───────────────────────────────────────────────
    const score = savingsScore + budgetScore + consistencyScore + trackingScore + balanceScore;

    // ── Insights ──────────────────────────────────────────────────
    const insights = [];
    if (savingsRate >= 20) insights.push({ type: 'positive', message: `Saving ${savingsRate.toFixed(0)}% of income` });
    else if (income > 0) insights.push({ type: 'warning', message: 'Low savings rate this month' });
    if (budgets.length > 0 && budgetScore >= 20) insights.push({ type: 'positive', message: 'Staying within most budgets' });
    else if (budgets.length === 0) insights.push({ type: 'warning', message: 'No budgets set this month' });
    if (trackingScore >= 10) insights.push({ type: 'positive', message: 'Tracking expenses regularly' });
    else insights.push({ type: 'negative', message: 'Irregular expense tracking' });
    if (income >= expenses) insights.push({ type: 'positive', message: 'Income exceeds expenses' });
    else if (expenses > 0) insights.push({ type: 'negative', message: 'Spending more than earning' });

    // ── Recommendations ───────────────────────────────────────────
    const recommendations = [];
    if (savingsScore < 20) recommendations.push({
      title: 'Increase your savings rate',
      description: 'Aim to save at least 20% of your income each month. Try cutting food or transport costs.',
      points: 30 - savingsScore
    });
    if (budgets.length === 0) recommendations.push({
      title: 'Set monthly budgets',
      description: 'Create budgets for your top spending categories like Food, Transport and Entertainment.',
      points: 15
    });
    if (trackingScore < 10) recommendations.push({
      title: 'Track expenses daily',
      description: 'Record every transaction the same day it happens. Use M-Pesa SMS auto-capture to make it easier.',
      points: 15 - trackingScore
    });
    if (consistencyScore < 15) recommendations.push({
      title: 'Smooth out your spending',
      description: 'Avoid big spending spikes. Try to spread purchases evenly throughout the month.',
      points: 20 - consistencyScore
    });
    if (balanceScore < 7 && income > 0) recommendations.push({
      title: 'Reduce expenses',
      description: 'Your expenses are close to or exceeding your income. Identify and cut non-essential spending.',
      points: 10 - balanceScore
    });

    res.json({
      success: true,
      data: {
        score,
        factors: [
          {
            label: 'Savings Rate',
            score: savingsScore,
            maxScore: 30,
            description: `Saving ${savingsRate.toFixed(1)}% of income this month`,
            tip: 'Aim to save at least 20-30% of your monthly income. Reduce food and entertainment expenses to boost this score.'
          },
          {
            label: 'Budget Adherence',
            score: budgetScore,
            maxScore: 25,
            description: budgets.length === 0 ? 'No budgets set this month' : `${budgets.filter(b => b.spent <= b.limit).length}/${budgets.length} budgets on track`,
            tip: 'Set budgets for all major categories and stay within them. Each over-budget category reduces your score.'
          },
          {
            label: 'Spending Consistency',
            score: consistencyScore,
            maxScore: 20,
            description: 'How stable your daily spending pattern is',
            tip: 'Avoid big spending spikes on single days. Consistent, planned spending shows good financial discipline.'
          },
          {
            label: 'Transaction Tracking',
            score: trackingScore,
            maxScore: 15,
            description: `Recorded transactions on ${activeDays}/${daysInMonth} days this month`,
            tip: 'Log every transaction daily. Use M-Pesa SMS auto-capture to make tracking automatic and effortless.'
          },
          {
            label: 'Income vs Expenses',
            score: balanceScore,
            maxScore: 10,
            description: income > 0 ? `Income is ${income >= expenses ? 'greater than' : 'less than'} expenses` : 'No income recorded this month',
            tip: 'Always ensure your income exceeds your expenses. Record all income sources including HELB and allowances.'
          }
        ],
        insights,
        recommendations: recommendations.slice(0, 4),
        summary: { income, expenses, savingsRate: savingsRate.toFixed(1), budgetsSet: budgets.length }
      }
    });

  } catch (err) {
    console.error('Health score error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;