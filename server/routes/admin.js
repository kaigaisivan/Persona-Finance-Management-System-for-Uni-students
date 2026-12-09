const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ADMIN_SECRET = process.env.ADMIN_JWT_SECRET;

// Admin auth middleware
const adminProtect = (req, res, next) => {
  if (!ADMIN_SECRET) return res.status(503).json({ success: false, message: 'Server misconfiguration' });
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'Not authorized' });
  try {
    jwt.verify(token, ADMIN_SECRET);
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid admin token' });
  }
};

// @route POST /api/admin/login
router.post('/login', (req, res) => {
  if (!ADMIN_USERNAME || !ADMIN_PASSWORD || !ADMIN_SECRET) return res.status(503).json({ success: false, message: 'Admin access not configured' });
  const { username, password } = req.body;
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    const token = jwt.sign({ role: 'admin' }, ADMIN_SECRET, { expiresIn: '8h' });
    res.json({ success: true, token });
  } else {
    res.status(401).json({ success: false, message: 'Invalid admin credentials' });
  }
});

// @route GET /api/admin/dashboard
router.get('/dashboard', adminProtect, async (req, res) => {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [totalUsers, totalTransactions, monthTransactions, todayTransactions, recentUsers] = await Promise.all([
      User.countDocuments(),
      Transaction.countDocuments(),
      Transaction.countDocuments({ date: { $gte: monthStart } }),
      Transaction.countDocuments({ date: { $gte: todayStart } }),
      User.find().sort('-createdAt').limit(5).select('name email createdAt')
    ]);

    const volumeData = await Transaction.aggregate([
      { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);

    const income = volumeData.find(v => v._id === 'income')?.total || 0;
    const expenses = volumeData.find(v => v._id === 'expense')?.total || 0;

    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const monthlyTrend = await Transaction.aggregate([
      { $match: { date: { $gte: sixMonthsAgo } } },
      { $group: { _id: { month: { $month: '$date' }, year: { $year: '$date' }, type: '$type' }, total: { $sum: '$amount' } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const topCategories = await Transaction.aggregate([
      { $match: { type: 'expense' } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
      { $limit: 5 }
    ]);

    res.json({ success: true, data: { stats: { totalUsers, totalTransactions, monthTransactions, todayTransactions, income, expenses }, recentUsers, monthlyTrend, topCategories } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── USERS CRUD ────────────────────────────────────────────────────

// POST create user
router.post('/users', adminProtect, async (req, res) => {
  try {
    const { name, email, password, phone, currency, monthlyBudgetLimit, savingsGoal } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const user = await User.create({
      name, email, password, phone,
      currency: currency || 'KES',
      monthlyBudgetLimit: monthlyBudgetLimit || 0,
      savingsGoal: savingsGoal || 0
    });

    const userObj = user.toObject();
    delete userObj.password;
    res.status(201).json({ success: true, data: userObj, message: 'User created successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET all users
router.get('/users', adminProtect, async (req, res) => {
  try {
    const users = await User.find().sort('-createdAt').select('-password');
    const usersWithStats = await Promise.all(users.map(async (user) => {
      const [txnCount, lastTxn] = await Promise.all([
        Transaction.countDocuments({ user: user._id }),
        Transaction.findOne({ user: user._id }).sort('-date').select('date amount type')
      ]);
      return { ...user.toObject(), txnCount, lastActivity: lastTxn?.date || user.createdAt };
    }));
    res.json({ success: true, data: usersWithStats });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET single user
router.get('/users/:id', adminProtect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT update user
router.put('/users/:id', adminProtect, async (req, res) => {
  try {
    const { name, email, phone, currency, monthlyBudgetLimit, savingsGoal, password } = req.body;
    const updateData = { name, email, phone, currency, monthlyBudgetLimit, savingsGoal };

    if (password && password.length >= 6) {
      updateData.password = await bcrypt.hash(password, 12);
    }

    const user = await User.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true }).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user, message: 'User updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE user
router.delete('/users/:id', adminProtect, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    await Transaction.deleteMany({ user: req.params.id });
    await Budget.deleteMany({ user: req.params.id });
    res.json({ success: true, message: 'User and all their data deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── TRANSACTIONS CRUD ─────────────────────────────────────────────

// GET all transactions
router.get('/transactions', adminProtect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;
    const [transactions, total] = await Promise.all([
      Transaction.find().sort('-date').skip(skip).limit(limit).populate('user', 'name email'),
      Transaction.countDocuments()
    ]);
    res.json({ success: true, data: transactions, pagination: { page, pages: Math.ceil(total / limit), total } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST create transaction for a user
router.post('/transactions', adminProtect, async (req, res) => {
  try {
    const { userId, type, amount, category, description, paymentMethod, date } = req.body;
    const transaction = await Transaction.create({
      user: userId, type, amount, category, description, paymentMethod,
      date: date ? new Date(date) : new Date()
    });
    res.status(201).json({ success: true, data: transaction, message: 'Transaction created' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT update transaction
router.put('/transactions/:id', adminProtect, async (req, res) => {
  try {
    const { type, amount, category, description, paymentMethod, date } = req.body;
    const transaction = await Transaction.findByIdAndUpdate(
      req.params.id,
      { type, amount, category, description, paymentMethod, date: date ? new Date(date) : undefined },
      { new: true, runValidators: true }
    ).populate('user', 'name email');
    if (!transaction) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, data: transaction, message: 'Transaction updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE transaction
router.delete('/transactions/:id', adminProtect, async (req, res) => {
  try {
    await Transaction.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Transaction deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── ANALYTICS ─────────────────────────────────────────────────────

router.get('/analytics', adminProtect, async (req, res) => {
  try {
    const [categoryBreakdown, paymentMethods, dailyVolume, userActivity] = await Promise.all([
      Transaction.aggregate([
        { $match: { type: 'expense' } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } }
      ]),
      Transaction.aggregate([
        { $group: { _id: '$paymentMethod', count: { $sum: 1 }, total: { $sum: '$amount' } } },
        { $sort: { count: -1 } }
      ]),
      Transaction.aggregate([
        { $match: { date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      Transaction.aggregate([
        { $group: { _id: '$user', txnCount: { $sum: 1 }, totalSpent: { $sum: '$amount' } } },
        { $sort: { txnCount: -1 } },
        { $limit: 5 },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: '$user' },
        { $project: { 'user.name': 1, 'user.email': 1, txnCount: 1, totalSpent: 1 } }
      ])
    ]);
    res.json({ success: true, data: { categoryBreakdown, paymentMethods, dailyVolume, userActivity } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;