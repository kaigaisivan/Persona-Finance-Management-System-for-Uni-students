const express = require('express');
const router = express.Router();
const axios = require('axios');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/auth');

// Sandbox or production base URL
const MPESA_BASE_URL = process.env.MPESA_ENV === 'production'
  ? 'https://api.safaricom.co.ke'
  : 'https://sandbox.safaricom.co.ke';

// Get M-Pesa OAuth access token
const getAccessToken = async () => {
  const auth = Buffer.from(
    `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
  ).toString('base64');

  const res = await axios.get(
    `${MPESA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
    { headers: { Authorization: `Basic ${auth}` } }
  );
  return res.data.access_token;
};

// Generate timestamp in YYYYMMDDHHmmss format
const getTimestamp = () => {
  return new Date()
    .toISOString()
    .replace(/[-:T.Z]/g, '')
    .slice(0, 14);
};

// @route POST /api/mpesa/stkpush
// Send STK Push prompt to user's phone
router.post('/stkpush', protect, async (req, res) => {
  try {
    const { phone, amount, description } = req.body;

    if (!phone || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Phone number and amount are required'
      });
    }

    // Format phone: remove leading 0 or +254, ensure it starts with 254
    let formattedPhone = phone.toString().replace(/\s/g, '');
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '254' + formattedPhone.slice(1);
    } else if (formattedPhone.startsWith('+')) {
      formattedPhone = formattedPhone.slice(1);
    }

    const token = await getAccessToken();
    const timestamp = getTimestamp();
    const password = Buffer.from(
      `${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
    ).toString('base64');

    const response = await axios.post(
      `${MPESA_BASE_URL}/mpesa/stkpush/v1/processrequest`,
      {
        BusinessShortCode: process.env.MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.round(amount),
        PartyA: formattedPhone,
        PartyB: process.env.MPESA_SHORTCODE,
        PhoneNumber: formattedPhone,
        CallBackURL: process.env.MPESA_CALLBACK_URL,
        AccountReference: 'PFMS',
        TransactionDesc: description || 'PFMS Payment'
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    res.json({
      success: true,
      message: 'STK Push sent! Check your phone for the M-Pesa prompt.',
      checkoutRequestId: response.data.CheckoutRequestID,
      data: response.data
    });

  } catch (err) {
    console.error('STK Push error:', err.response?.data || err.message);
    res.status(500).json({
      success: false,
      message: err.response?.data?.errorMessage || 'Failed to send STK Push. Check your M-Pesa credentials.'
    });
  }
});

// @route POST /api/mpesa/callback
// Safaricom calls this automatically after every transaction
router.post('/callback', async (req, res) => {
  try {
    const { Body } = req.body;
    console.log('📱 M-Pesa Callback received:', JSON.stringify(Body, null, 2));

    if (Body?.stkCallback?.ResultCode === 0) {
      // Payment was SUCCESSFUL
      const items = Body.stkCallback.CallbackMetadata.Item;

      const amount = items.find(i => i.Name === 'Amount')?.Value;
      const mpesaCode = items.find(i => i.Name === 'MpesaReceiptNumber')?.Value;
      const phone = items.find(i => i.Name === 'PhoneNumber')?.Value?.toString();
      const transactionDate = items.find(i => i.Name === 'TransactionDate')?.Value;

      console.log(`✅ M-Pesa Payment: KES ${amount} | Code: ${mpesaCode} | Phone: ${phone}`);

      // Try to find user by phone number
      const User = require('../models/User');
      const user = await User.findOne({ phone });

      if (user) {
        // Auto-save as expense transaction
        await Transaction.create({
          user: user._id,
          type: 'expense',
          amount: Number(amount),
          category: 'M-Pesa Charges',
          description: `M-Pesa | Receipt: ${mpesaCode}`,
          paymentMethod: 'mpesa',
          date: new Date(),
          tags: ['mpesa', 'auto-imported']
        });
        console.log(`💾 Transaction saved for user: ${user.name}`);
      } else {
        console.log(`⚠️ No user found with phone: ${phone}`);
      }

    } else {
      // Payment FAILED or CANCELLED
      console.log(`❌ M-Pesa payment failed: ${Body?.stkCallback?.ResultDesc}`);
    }

    // Always respond with 200 to Safaricom
    res.json({ ResultCode: 0, ResultDesc: 'Accepted' });

  } catch (err) {
    console.error('Callback error:', err.message);
    res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  }
});

// @route GET /api/mpesa/token
// Test your credentials — returns access token if working
router.get('/token', protect, async (req, res) => {
  try {
    const token = await getAccessToken();
    res.json({
      success: true,
      message: '✅ M-Pesa credentials are working!',
      token: token.substring(0, 20) + '...' // Only show part of token for security
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: '❌ M-Pesa credentials failed: ' + (err.response?.data?.errorMessage || err.message)
    });
  }
});

// @route POST /api/mpesa/query
// Check the status of an STK Push request
router.post('/query', protect, async (req, res) => {
  try {
    const { checkoutRequestId } = req.body;
    const token = await getAccessToken();
    const timestamp = getTimestamp();
    const password = Buffer.from(
      `${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
    ).toString('base64');

    const response = await axios.post(
      `${MPESA_BASE_URL}/mpesa/stkpushquery/v1/query`,
      {
        BusinessShortCode: process.env.MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    res.json({ success: true, data: response.data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
