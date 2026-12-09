const nodemailer = require('nodemailer');

// Create transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Verify connection
const verifyConnection = async () => {
  try {
    await transporter.verify();
    console.log('✅ Email service connected successfully');
    return true;
  } catch (err) {
    console.error('❌ Email service failed:', err.message);
    return false;
  }
};

// Send daily summary email
const sendDailySummary = async (user, data) => {
  const { totalSpent, totalReceived, breakdown, dailyAverage, date } = data;
  const net = totalReceived - totalSpent;
  const dayName = new Date(date).toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  // Build breakdown rows
  const breakdownRows = breakdown.length > 0
    ? breakdown.map(b => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;color:#334155;">${b.category}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:right;color:#dc2626;font-weight:600;">-KES ${b.amount.toLocaleString()}</td>
        </tr>`).join('')
    : `<tr><td colspan="2" style="padding:16px;text-align:center;color:#94a3b8;">No expenses today 🎉</td></tr>`;

  // Generate tip
  let tip = '';
  if (totalSpent === 0) {
    tip = '🎉 Amazing! You had zero expenses today. Keep it up!';
  } else if (totalSpent > dailyAverage * 1.5) {
    tip = `⚠️ You spent ${((totalSpent / dailyAverage - 1) * 100).toFixed(0)}% more than your daily average of KES ${dailyAverage.toLocaleString()}. Try to cut back tomorrow.`;
  } else if (totalSpent < dailyAverage * 0.8) {
    tip = `✅ Great job! You spent less than your daily average of KES ${dailyAverage.toLocaleString()}. You're saving well!`;
  } else {
    tip = `📊 Your spending today is close to your daily average of KES ${dailyAverage.toLocaleString()}. You're on track!`;
  }

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:'Segoe UI',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px;">

    <!-- Header -->
    <div style="background:linear-gradient(135deg,#16a34a,#22c55e);border-radius:16px;padding:28px;margin-bottom:20px;text-align:center;">
      <div style="font-size:28px;font-weight:900;color:white;letter-spacing:-0.5px;">PFMS</div>
      <div style="font-size:13px;color:rgba(255,255,255,0.8);margin-top:4px;">Personal Finance Management System</div>
      <div style="font-size:16px;font-weight:700;color:white;margin-top:12px;">📊 Daily Spending Summary</div>
      <div style="font-size:13px;color:rgba(255,255,255,0.8);margin-top:4px;">${dayName}</div>
    </div>

    <!-- Greeting -->
    <div style="background:white;border-radius:12px;padding:20px;margin-bottom:16px;border:1px solid #e2e8f0;">
      <p style="color:#334155;font-size:15px;margin:0;">Hi <strong>${user.name}</strong>! 👋 Here's your spending summary for today.</p>
    </div>

    <!-- Stats -->
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:16px;">
      <div style="background:white;border-radius:12px;padding:16px;text-align:center;border:1px solid #e2e8f0;border-top:3px solid #ef4444;">
        <div style="font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">Spent</div>
        <div style="font-size:20px;font-weight:800;color:#dc2626;">KES ${totalSpent.toLocaleString()}</div>
      </div>
      <div style="background:white;border-radius:12px;padding:16px;text-align:center;border:1px solid #e2e8f0;border-top:3px solid #22c55e;">
        <div style="font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">Received</div>
        <div style="font-size:20px;font-weight:800;color:#16a34a;">KES ${totalReceived.toLocaleString()}</div>
      </div>
      <div style="background:white;border-radius:12px;padding:16px;text-align:center;border:1px solid #e2e8f0;border-top:3px solid ${net >= 0 ? '#22c55e' : '#ef4444'};">
        <div style="font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">Net</div>
        <div style="font-size:20px;font-weight:800;color:${net >= 0 ? '#16a34a' : '#dc2626'};">${net >= 0 ? '+' : ''}KES ${net.toLocaleString()}</div>
      </div>
    </div>

    <!-- Breakdown -->
    <div style="background:white;border-radius:12px;padding:20px;margin-bottom:16px;border:1px solid #e2e8f0;">
      <div style="font-size:14px;font-weight:700;color:#1e293b;margin-bottom:12px;">💸 Spending Breakdown</div>
      <table style="width:100%;border-collapse:collapse;">
        <thead>
          <tr>
            <th style="padding:8px 12px;text-align:left;font-size:11px;color:#64748b;text-transform:uppercase;background:#f8fafc;">Category</th>
            <th style="padding:8px 12px;text-align:right;font-size:11px;color:#64748b;text-transform:uppercase;background:#f8fafc;">Amount</th>
          </tr>
        </thead>
        <tbody>${breakdownRows}</tbody>
      </table>
    </div>

    <!-- Tip -->
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:16px;margin-bottom:16px;">
      <div style="font-size:13px;color:#166534;">${tip}</div>
    </div>

    <!-- Footer -->
    <div style="text-align:center;padding:16px;">
      <p style="font-size:12px;color:#94a3b8;margin:0;">
        You're receiving this because you have daily summaries enabled in PFMS.<br>
        <a href="http://localhost:3000/profile" style="color:#22c55e;">Manage notification settings</a>
      </p>
    </div>

  </div>
</body>
</html>`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || `PFMS Finance Manager <${process.env.EMAIL_USER}>`,
    to: user.email,
    subject: `📊 PFMS Daily Summary — ${new Date(date).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' })} | Spent KES ${totalSpent.toLocaleString()}`,
    html
  });

  console.log(`✅ Daily summary sent to ${user.email}`);
};

// Send budget alert email
const sendBudgetAlert = async (user, budget, percentage) => {
  const isOverBudget = percentage >= 100;
  const color = isOverBudget ? '#dc2626' : '#d97706';
  const emoji = isOverBudget ? '🚨' : '⚠️';
  const title = isOverBudget ? 'Budget Exceeded!' : 'Budget Warning!';

  const html = `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#f8fafc;font-family:'Segoe UI',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px;">
    <div style="background:${color};border-radius:16px;padding:28px;margin-bottom:20px;text-align:center;">
      <div style="font-size:32px;">${emoji}</div>
      <div style="font-size:20px;font-weight:800;color:white;margin-top:8px;">${title}</div>
      <div style="font-size:14px;color:rgba(255,255,255,0.9);margin-top:6px;">${budget.category} Budget</div>
    </div>
    <div style="background:white;border-radius:12px;padding:24px;border:1px solid #e2e8f0;">
      <p style="color:#334155;font-size:15px;">Hi <strong>${user.name}</strong>,</p>
      <p style="color:#64748b;font-size:14px;">
        ${isOverBudget
          ? `You have <strong style="color:#dc2626;">exceeded</strong> your ${budget.category} budget for this month.`
          : `You have used <strong style="color:#d97706;">${percentage.toFixed(0)}%</strong> of your ${budget.category} budget.`
        }
      </p>
      <div style="background:#f8fafc;border-radius:8px;padding:16px;margin:16px 0;">
        <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
          <span style="color:#64748b;font-size:13px;">Budget Limit</span>
          <span style="font-weight:700;color:#1e293b;">KES ${budget.limit.toLocaleString()}</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
          <span style="color:#64748b;font-size:13px;">Amount Spent</span>
          <span style="font-weight:700;color:#dc2626;">KES ${budget.spent.toLocaleString()}</span>
        </div>
        <div style="display:flex;justify-content:space-between;">
          <span style="color:#64748b;font-size:13px;">${isOverBudget ? 'Over By' : 'Remaining'}</span>
          <span style="font-weight:700;color:${isOverBudget ? '#dc2626' : '#16a34a'};">
            KES ${Math.abs(budget.limit - budget.spent).toLocaleString()}
          </span>
        </div>
      </div>
      <a href="http://localhost:3000/budgets" style="display:block;background:#22c55e;color:white;text-align:center;padding:12px;border-radius:8px;text-decoration:none;font-weight:700;">View My Budgets</a>
    </div>
  </div>
</body>
</html>`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || `PFMS Finance Manager <${process.env.EMAIL_USER}>`,
    to: user.email,
    subject: `${emoji} PFMS Budget Alert — ${budget.category} at ${percentage.toFixed(0)}%`,
    html
  });

  console.log(`✅ Budget alert sent to ${user.email} for ${budget.category}`);
};

module.exports = { verifyConnection, sendDailySummary, sendBudgetAlert };