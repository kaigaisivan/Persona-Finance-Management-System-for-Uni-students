const cron = require('node-cron');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const { sendDailySummary } = require('./emailService');

// Send daily summary to all users who have notifications enabled
const sendDailySummaries = async () => {
  try {
    console.log('📧 Running daily summary job...');

    // Get all users with notifications enabled
    const users = await User.find({ dailySummaryEnabled: true });

    if (users.length === 0) {
      console.log('No users have daily summaries enabled');
      return;
    }

    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

    // Get daily average for the month so far
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    for (const user of users) {
      try {
        // Get today's transactions
        const todayTxns = await Transaction.find({
          user: user._id,
          date: { $gte: start, $lte: end }
        });

        // Get this month's transactions for average
        const monthTxns = await Transaction.find({
          user: user._id,
          type: 'expense',
          date: { $gte: monthStart, $lte: end }
        });

        const totalSpent = todayTxns
          .filter(t => t.type === 'expense')
          .reduce((s, t) => s + t.amount, 0);

        const totalReceived = todayTxns
          .filter(t => t.type === 'income')
          .reduce((s, t) => s + t.amount, 0);

        // Category breakdown
        const categoryMap = {};
        todayTxns.filter(t => t.type === 'expense').forEach(t => {
          categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;
        });
        const breakdown = Object.entries(categoryMap)
          .sort((a, b) => b[1] - a[1])
          .map(([category, amount]) => ({ category, amount }));

        // Calculate daily average this month
        const daysElapsed = today.getDate();
        const monthTotal = monthTxns.reduce((s, t) => s + t.amount, 0);
        const dailyAverage = daysElapsed > 0 ? Math.round(monthTotal / daysElapsed) : 0;

        await sendDailySummary(user, {
          totalSpent,
          totalReceived,
          breakdown,
          dailyAverage,
          date: today
        });

      } catch (err) {
        console.error(`Failed to send summary to ${user.email}:`, err.message);
      }
    }

    console.log(`✅ Daily summaries sent to ${users.length} users`);
  } catch (err) {
    console.error('Daily summary job error:', err.message);
  }
};

// Start the scheduler
const startScheduler = () => {
  // Get time from env or default to 9:00 PM
  const summaryTime = process.env.DAILY_SUMMARY_TIME || '21:00';
  const [hour, minute] = summaryTime.split(':');

  // Schedule daily summary
  cron.schedule(`${minute} ${hour} * * *`, sendDailySummaries, {
    timezone: 'Africa/Nairobi'
  });

  console.log(`⏰ Daily summary scheduled for ${summaryTime} EAT`);
};

module.exports = { startScheduler, sendDailySummaries };