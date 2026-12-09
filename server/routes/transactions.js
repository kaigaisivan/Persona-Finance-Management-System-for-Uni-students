const express = require('express');
const router = express.Router();
const { body, query, validationResult } = require('express-validator');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const { protect } = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(protect);

// Helper to update budget spent amount
const updateBudgetSpent = async (userId, category, month, year) => {
  const spent = await Transaction.aggregate([
    {
      $match: {
        user: userId,
        type: 'expense',
        category,
        $expr: {
          $and: [
            { $eq: [{ $month: '$date' }, month] },
            { $eq: [{ $year: '$date' }, year] }
          ]
        }
      }
    },
    { $group: { _id: null, total: { $sum: '$amount' } } }
  ]);

  await Budget.findOneAndUpdate(
    { user: userId, category, month, year },
    { spent: spent[0]?.total || 0 }
  );
};

// @route GET /api/transactions
router.get('/', async (req, res) => {
  try {
    const { type, category, startDate, endDate, page = 1, limit = 20, sort = '-date' } = req.query;

    const filter = { user: req.user._id };
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Transaction.countDocuments(filter);
    const transactions = await Transaction.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: transactions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route POST /api/transactions
router.post('/', [
  body('type').isIn(['income', 'expense']),
  body('amount').isFloat({ min: 0.01 }),
  body('category').notEmpty().trim(),
  body('date').isISO8601()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const transaction = await Transaction.create({
      ...req.body,
      user: req.user._id
    });

    // Update budget if it's an expense
    if (transaction.type === 'expense') {
      const date = new Date(transaction.date);
      await updateBudgetSpent(req.user._id, transaction.category, date.getMonth() + 1, date.getFullYear());
    }

    res.status(201).json({ success: true, data: transaction });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route PUT /api/transactions/:id
router.put('/:id', async (req, res) => {
  try {
    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    if (transaction.type === 'expense') {
      const date = new Date(transaction.date);
      await updateBudgetSpent(req.user._id, transaction.category, date.getMonth() + 1, date.getFullYear());
    }

    res.json({ success: true, data: transaction });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route DELETE /api/transactions/:id
router.delete('/:id', async (req, res) => {
  try {
    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    if (transaction.type === 'expense') {
      const date = new Date(transaction.date);
      await updateBudgetSpent(req.user._id, transaction.category, date.getMonth() + 1, date.getFullYear());
    }

    res.json({ success: true, message: 'Transaction deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route GET /api/transactions/summary/monthly
router.get('/summary/monthly', async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;

    const summary = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          $expr: { $eq: [{ $year: '$date' }, parseInt(year)] }
        }
      },
      {
        $group: {
          _id: { month: { $month: '$date' }, type: '$type' },
          total: { $sum: '$amount' }
        }
      },
      { $sort: { '_id.month': 1 } }
    ]);

    res.json({ success: true, data: summary });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route GET /api/transactions/summary/categories
router.get('/summary/categories', async (req, res) => {
  try {
    const { month, year, type = 'expense' } = req.query;
    const now = new Date();

    const matchFilter = {
      user: req.user._id,
      type,
      $expr: {
        $and: [
          { $eq: [{ $month: '$date' }, parseInt(month || now.getMonth() + 1)] },
          { $eq: [{ $year: '$date' }, parseInt(year || now.getFullYear())] }
        ]
      }
    };

    const categories = await Transaction.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);

    res.json({ success: true, data: categories });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
