const express = require('express');
const router = express.Router();
const multer = require('multer');
const pdfParse = require('pdf-parse');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/auth');

// Store file in memory (no disk writes needed)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});

// Parse M-Pesa statement text into transactions
const parseMpesaStatement = (text) => {
  const transactions = [];
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  // M-Pesa statement date format: DD/MM/YYYY or D/M/YYYY
  // Common M-Pesa statement line patterns:
  // "OEK123ABC 01/03/2025 Sent to John Doe 0712345678 500.00 1,500.00"
  // "PIK456DEF 02/03/2025 Received from Jane 0722345678 1,000.00 2,500.00"
  // "QJZ789GHI 03/03/2025 Buy Goods Till 123456 200.00 2,300.00"
  // "RKA012JKL 04/03/2025 Pay Bill Account 200 300.00 2,000.00"
  // "SLB345MNO 05/03/2025 Airtime Purchase 100.00 1,900.00"
  // "TMP678PQR 06/03/2025 M-Shwari Deposit 500.00 1,400.00"
  // "UNQ901STU 07/03/2025 Withdrawal at Agent 400.00 1,000.00"

  const txnPattern = /([A-Z0-9]{10,})\s+(\d{1,2}\/\d{1,2}\/\d{4})\s+(.+?)\s+([\d,]+\.?\d*)\s+([\d,]+\.?\d*)\s*$/;

  for (const line of lines) {
    const match = line.match(txnPattern);
    if (!match) continue;

    const [, receipt, dateStr, description, amountStr] = match;

    // Parse amount
    const amount = parseFloat(amountStr.replace(/,/g, ''));
    if (isNaN(amount) || amount <= 0) continue;

    // Parse date
    const [day, month, year] = dateStr.split('/');
    const date = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`);
    if (isNaN(date.getTime())) continue;

    // Determine type and category from description
    const desc = description.toLowerCase();
    let type = 'expense';
    let category = 'M-Pesa Charges';

    if (desc.includes('received from') || desc.includes('deposit') || desc.includes('salary') || desc.includes('helb')) {
      type = 'income';
      category = desc.includes('helb') ? 'HELB Loan' : 'M-Pesa Transfer';
    } else if (desc.includes('sent to') || desc.includes('transfer to')) {
      type = 'expense';
      category = 'M-Pesa Transfer';
    } else if (desc.includes('buy goods') || desc.includes('till')) {
      type = 'expense';
      category = 'Shopping';
    } else if (desc.includes('pay bill') || desc.includes('paybill')) {
      type = 'expense';
      category = 'Utilities';
    } else if (desc.includes('airtime') || desc.includes('bundle')) {
      type = 'expense';
      category = 'Airtime & Bundles';
    } else if (desc.includes('withdrawal') || desc.includes('withdraw')) {
      type = 'expense';
      category = 'Cash Withdrawal';
    } else if (desc.includes('m-shwari') || desc.includes('mshwari')) {
      type = desc.includes('withdraw') ? 'income' : 'expense';
      category = 'Savings';
    } else if (desc.includes('fuliza')) {
      type = 'expense';
      category = 'Fuliza Loan';
    } else if (desc.includes('food') || desc.includes('restaurant') || desc.includes('hotel')) {
      type = 'expense';
      category = 'Food & Dining';
    } else if (desc.includes('transport') || desc.includes('fare') || desc.includes('uber') || desc.includes('bolt')) {
      type = 'expense';
      category = 'Transport';
    }

    transactions.push({
      receipt,
      date,
      description: description.trim(),
      amount,
      type,
      category,
      paymentMethod: 'mpesa',
      tags: ['mpesa', 'imported']
    });
  }

  return transactions;
};

// @route POST /api/import/mpesa/preview
// Parse PDF and return transactions for user to review before saving
router.post('/mpesa/preview', protect, upload.single('statement'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an M-Pesa statement PDF' });
    }

    // Extract text from PDF
    const pdfData = await pdfParse(req.file.buffer);
    const text = pdfData.text;

    if (!text || text.length < 100) {
      return res.status(400).json({
        success: false,
        message: 'Could not read the PDF. Make sure it is a valid M-Pesa statement.'
      });
    }

    // Parse transactions from text
    const parsed = parseMpesaStatement(text);

    if (parsed.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No transactions found. Make sure this is an M-Pesa statement PDF from Safaricom.',
        rawTextSample: text.substring(0, 500) // Help debug
      });
    }

    // Check for duplicates already in DB
    const receipts = parsed.map(t => t.receipt);
    const existing = await Transaction.find({
      user: req.user._id,
      'tags': 'imported',
      description: { $in: parsed.map(t => `M-Pesa | ${t.receipt}`) }
    }).select('description');

    const existingReceipts = new Set(
      existing.map(t => t.description.replace('M-Pesa | ', ''))
    );

    const preview = parsed.map(t => ({
      ...t,
      duplicate: existingReceipts.has(t.receipt)
    }));

    const summary = {
      total: preview.length,
      income: preview.filter(t => t.type === 'income').length,
      expenses: preview.filter(t => t.type === 'expense').length,
      duplicates: preview.filter(t => t.duplicate).length,
      totalIncome: preview.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0),
      totalExpenses: preview.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    };

    res.json({ success: true, preview, summary });

  } catch (err) {
    console.error('Import error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route POST /api/import/mpesa/confirm
// Save the selected transactions to DB
router.post('/mpesa/confirm', protect, async (req, res) => {
  try {
    const { transactions } = req.body;

    if (!transactions || transactions.length === 0) {
      return res.status(400).json({ success: false, message: 'No transactions to import' });
    }

    // Filter out duplicates and build transaction objects
    const toInsert = transactions
      .filter(t => !t.duplicate && t.selected !== false)
      .map(t => ({
        user: req.user._id,
        type: t.type,
        amount: t.amount,
        category: t.category,
        description: `M-Pesa | ${t.receipt} | ${t.description}`,
        paymentMethod: 'mpesa',
        date: new Date(t.date),
        tags: ['mpesa', 'imported']
      }));

    if (toInsert.length === 0) {
      return res.status(400).json({ success: false, message: 'All transactions are duplicates' });
    }

    await Transaction.insertMany(toInsert);

    res.json({
      success: true,
      message: `Successfully imported ${toInsert.length} transactions`,
      imported: toInsert.length
    });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;