const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const User = require('../models/User');

const parseMpesaSMS = (message) => {
  if (!message) return null;
  const msg = message.trim();
  const result = {
    type: null, amount: null, description: msg,
    category: 'M-Pesa Charges', paymentMethod: 'mpesa',
    receipt: null, date: new Date()
  };

  const receiptMatch = msg.match(/\b([A-Z0-9]{8,12})\b/);
  if (receiptMatch) result.receipt = receiptMatch[1];

  const amountMatch = msg.match(/[Kk][Ss][Hh]\.?\s*([\d,]+\.?\d*)/);
  if (!amountMatch) return null;
  result.amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  if (isNaN(result.amount) || result.amount <= 0) return null;

  const lower = msg.toLowerCase();

  if (lower.includes('you have received') || lower.includes('received ksh')) {
    result.type = 'income';
    const m = msg.match(/from\s+([A-Za-z\s]+?)(?:\s+\d{10,}|\s+on|\.)/i);
    result.description = m ? `Received from ${m[1].trim()}` : 'M-Pesa Received';
    result.category = 'M-Pesa Transfer'; return result;
  }
  if (lower.includes('received from')) {
    result.type = 'income';
    const m = msg.match(/received from\s+([A-Za-z0-9\s]+?)(?:\s+on|\.|$)/i);
    result.description = m ? `Received from ${m[1].trim()}` : 'M-Pesa Received';
    result.category = 'M-Pesa Transfer'; return result;
  }
  if (lower.includes('helb')) {
    result.type = 'income'; result.description = 'HELB Disbursement';
    result.category = 'HELB Loan'; return result;
  }
  if (lower.includes('reversal') || lower.includes('refund')) {
    result.type = 'income'; result.description = 'M-Pesa Reversal/Refund';
    result.category = 'M-Pesa Transfer'; return result;
  }
  if (lower.includes('sent to')) {
    result.type = 'expense';
    const m = msg.match(/sent to\s+([A-Za-z\s]+?)(?:\s+\d{10,}|\s+on|\.)/i);
    result.description = m ? `Sent to ${m[1].trim()}` : 'M-Pesa Sent';
    result.category = 'M-Pesa Transfer'; return result;
  }
  if (lower.includes('buy goods') || lower.includes('till number')) {
    result.type = 'expense';
    const m = msg.match(/till\s+(?:number\s+)?(\d+)/i);
    result.description = m ? `Buy Goods - Till ${m[1]}` : 'Buy Goods Payment';
    result.category = 'Shopping'; return result;
  }
  if (lower.includes('pay bill') || lower.includes('paybill')) {
    result.type = 'expense';
    const m = msg.match(/to\s+([A-Z\s]+?)(?:\s+Account|\s+Acc|\.|$)/i);
    result.description = m ? `Paybill - ${m[1].trim()}` : 'Paybill Payment';
    result.category = 'Utilities'; return result;
  }
  if (lower.includes('airtime') || lower.includes('bundle') || lower.includes('data')) {
    result.type = 'expense';
    result.description = lower.includes('bundle') ? 'Data Bundle Purchase' : 'Airtime Purchase';
    result.category = 'Airtime & Bundles'; return result;
  }
  if (lower.includes('withdraw') || lower.includes('agent')) {
    result.type = 'expense'; result.description = 'Cash Withdrawal';
    result.category = 'Cash Withdrawal'; return result;
  }
  if (lower.includes('m-shwari') || lower.includes('mshwari')) {
    result.type = lower.includes('withdraw') ? 'income' : 'expense';
    result.description = lower.includes('withdraw') ? 'M-Shwari Withdrawal' : 'M-Shwari Deposit';
    result.category = 'Savings'; return result;
  }
  if (lower.includes('fuliza')) {
    result.type = lower.includes('repay') ? 'expense' : 'income';
    result.description = lower.includes('repay') ? 'Fuliza Repayment' : 'Fuliza Advance';
    result.category = 'Fuliza Loan'; return result;
  }
  if (lower.includes('confirmed')) {
    result.type = lower.includes('paid') || lower.includes('sent') ? 'expense' : 'income';
    result.description = 'M-Pesa Transaction'; return result;
  }
  return null;
};

const findMpesaText = (req) => {
  const body = req.body || {};
  const query = req.query || {};

  console.log('=== DEBUG ===');
  console.log('Body:', JSON.stringify(body));
  console.log('Query:', JSON.stringify(query));

  // Collect ALL string values
  const allValues = [
    ...Object.values(body),
    ...Object.values(query)
  ].filter(v => typeof v === 'string');

  console.log('All values:', allValues);

  // *** KEY FIX: pick the longest value containing Ksh+number ***
  // This ensures we get the full SMS and not just "MPESA"
  const withAmount = allValues.filter(v => /[Kk][Ss][Hh]\s*[\d,]/.test(v) || v.includes('Confirmed'));
  
  if (withAmount.length > 0) {
    // Sort by length descending — longest = most detailed = real SMS
    withAmount.sort((a, b) => b.length - a.length);
    const best = withAmount[0];
    // Strip "From : MPESA(...)" prefix
    return best.replace(/^From\s*:\s*[^\n]*\n?/i, '').trim();
  }

  // Fallback: longest string overall
  allValues.sort((a, b) => b.length - a.length);
  return allValues[0] || '';
};

router.post('/mpesa', async (req, res) => {
  try {
    const smsText = findMpesaText(req);
    console.log('📱 SMS text found:', smsText);

    if (!smsText || smsText.length < 10) {
      return res.json({ success: false, message: 'No SMS text found' });
    }

    const parsed = parseMpesaSMS(smsText);
    if (!parsed) {
      console.log('Could not parse:', smsText);
      return res.json({ success: false, message: 'Could not parse transaction' });
    }

    // Primary: find user by hardcoded ID (Simon kaigai)
    const PRIMARY_USER_ID = '69b430e7811a388f0b58b6ac';
    let user = await User.findById(PRIMARY_USER_ID);

    // Fallback: most recently updated user
    if (!user) {
      user = await User.findOne().sort('-updatedAt');
    }

    if (!user) return res.json({ success: false, message: 'No user found' });
    console.log(`Saving to user: ${user.name}`);

    if (parsed.receipt) {
      const existing = await Transaction.findOne({
        user: user._id,
        description: { $regex: parsed.receipt, $options: 'i' }
      });
      if (existing) {
        console.log('Duplicate ignored:', parsed.receipt);
        return res.json({ success: false, message: 'Duplicate' });
      }
    }

    await Transaction.create({
      user: user._id,
      type: parsed.type,
      amount: parsed.amount,
      category: parsed.category,
      description: parsed.receipt
        ? `${parsed.description} | Ref: ${parsed.receipt}`
        : parsed.description,
      paymentMethod: 'mpesa',
      date: parsed.date,
      tags: ['mpesa', 'sms-auto']
    });

    console.log(`✅ Saved: ${parsed.type} KES ${parsed.amount} - ${parsed.description}`);
    res.json({ success: true, message: 'Transaction saved' });

  } catch (err) {
    console.error('SMS error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/test', (req, res) => {
  res.json({ success: true, message: '✅ SMS webhook is working!' });
});

module.exports = router;