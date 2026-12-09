const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

router.use(protect);

const defaultCategories = {
  expense: [
    { name: 'Food & Meals', icon: '🍽️', color: '#FF6B6B' },
    { name: 'Transport', icon: '🚌', color: '#4ECDC4' },
    { name: 'Rent & Housing', icon: '🏠', color: '#45B7D1' },
    { name: 'Tuition & Fees', icon: '🎓', color: '#96CEB4' },
    { name: 'Books & Stationery', icon: '📚', color: '#FFEAA7' },
    { name: 'Clothing', icon: '👔', color: '#DDA0DD' },
    { name: 'Entertainment', icon: '🎮', color: '#98D8C8' },
    { name: 'Health & Medical', icon: '💊', color: '#F7DC6F' },
    { name: 'Communication', icon: '📱', color: '#82E0AA' },
    { name: 'Personal Care', icon: '💅', color: '#F1948A' },
    { name: 'M-Pesa Charges', icon: '💸', color: '#85C1E9' },
    { name: 'Savings', icon: '🏦', color: '#A9CCE3' },
    { name: 'Other', icon: '📦', color: '#BDC3C7' }
  ],
  income: [
    { name: 'HELB Loan', icon: '🏛️', color: '#27AE60' },
    { name: 'Allowance', icon: '👨‍👩‍👧', color: '#2ECC71' },
    { name: 'Scholarship', icon: '🏆', color: '#F39C12' },
    { name: 'Part-time Job', icon: '💼', color: '#3498DB' },
    { name: 'Freelancing', icon: '💻', color: '#9B59B6' },
    { name: 'Business', icon: '🛒', color: '#1ABC9C' },
    { name: 'Other Income', icon: '💰', color: '#E74C3C' }
  ]
};

// @route GET /api/categories
router.get('/', (req, res) => {
  res.json({ success: true, data: defaultCategories });
});

module.exports = router;
