const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { sendDailySummaries, sendDailySummaries: sendNow } = require('../services/scheduler');
const { verifyConnection } = require('../services/emailService');

router.use(protect);

// @route PUT /api/notifications/settings
// Enable or disable daily summary
router.put('/settings', async (req, res) => {
  try {
    const { dailySummaryEnabled, summaryTime } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { dailySummaryEnabled, summaryTime },
      { new: true }
    );

    res.json({
      success: true,
      message: dailySummaryEnabled
        ? `Daily summary enabled at ${summaryTime || '21:00'}`
        : 'Daily summary disabled',
      user
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route POST /api/notifications/test
// Send a test summary right now
router.post('/test', async (req, res) => {
  try {
    // Temporarily enable for this user and send
    const Transaction = require('../models/Transaction');
    const { sendDailySummary } = require('../services/emailService');

    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    const todayTxns = await Transaction.find({
      user: req.user._id,
      date: { $gte: start, $lte: end }
    });

    const monthTxns = await Transaction.find({
      user: req.user._id,
      type: 'expense',
      date: { $gte: monthStart, $lte: end }
    });

    const totalSpent = todayTxns.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const totalReceived = todayTxns.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);

    const categoryMap = {};
    todayTxns.filter(t => t.type === 'expense').forEach(t => {
      categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;
    });
    const breakdown = Object.entries(categoryMap)
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => ({ category, amount }));

    const daysElapsed = today.getDate();
    const monthTotal = monthTxns.reduce((s, t) => s + t.amount, 0);
    const dailyAverage = daysElapsed > 0 ? Math.round(monthTotal / daysElapsed) : 0;

    await sendDailySummary(req.user, {
      totalSpent, totalReceived, breakdown, dailyAverage, date: today
    });

    res.json({ success: true, message: `Test summary sent to ${req.user.email}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route GET /api/notifications/verify
// Verify email connection
router.get('/verify', async (req, res) => {
  const ok = await verifyConnection();
  res.json({ success: ok, message: ok ? '✅ Email connected' : '❌ Email connection failed' });
});

module.exports = router;