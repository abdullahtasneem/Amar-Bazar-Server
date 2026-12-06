const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const Order = require('../models/Order');

const ordersFilePath = path.join(__dirname, '../data/orders.json');

const getOrdersFromFile = () => {
  if (!fs.existsSync(ordersFilePath)) {
    fs.writeFileSync(ordersFilePath, JSON.stringify([], null, 2));
    return [];
  }
  try {
    const data = fs.readFileSync(ordersFilePath, 'utf-8');
    return JSON.parse(data || '[]');
  } catch (err) {
    return [];
  }
};

const saveOrderToFile = (order) => {
  const orders = getOrdersFromFile();
  orders.unshift(order);
  fs.writeFileSync(ordersFilePath, JSON.stringify(orders, null, 2));
};

// Generate human-friendly Bangladeshi Order ID (AB-XXXXX)
const generateOrderId = () => {
  const randomNum = Math.floor(10000 + Math.random() * 90000);
  return `AB-${randomNum}`;
};

// POST /api/orders (Create New Order)
router.post('/', async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      customerAddress,
      deliveryArea,
      items,
      orderNotes
    } = req.body;

    // Basic Validation
    if (!customerName || !customerPhone || !customerAddress) {
      return res.status(400).json({
        success: false,
        message: 'নাম, মোবাইল নাম্বার এবং সম্পূর্ণ ঠিকানা আবশ্যক।'
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'কার্টে কমপক্ষে একটি পণ্য থাকতে হবে।'
      });
    }

    // Delivery calculation: Dhaka inside ৳70, outside ৳130
    const deliveryCharge = deliveryArea === 'outside_dhaka' ? 130 : 70;
    
    // Subtotal calculation
    const subtotal = items.reduce((sum, item) => sum + (Number(item.price) * Number(item.quantity)), 0);
    const totalAmount = subtotal + deliveryCharge;
    const orderId = generateOrderId();

    const orderData = {
      orderId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerAddress: customerAddress.trim(),
      deliveryArea: deliveryArea || 'inside_dhaka',
      deliveryCharge,
      items,
      subtotal,
      totalAmount,
      paymentMethod: 'Cash on Delivery (ক্যাশ অন ডেলিভারি)',
      orderNotes: orderNotes ? orderNotes.trim() : '',
      status: 'Pending',
      createdAt: new Date().toISOString()
    };

    // Save in MongoDB if connected
    if (req.app.locals.isMongoConnected) {
      try {
        const newOrder = new Order(orderData);
        await newOrder.save();
      } catch (dbErr) {
        console.warn('MongoDB save failed, saving to local file fallback:', dbErr.message);
        saveOrderToFile(orderData);
      }
    } else {
      // Save to local JSON file
      saveOrderToFile(orderData);
    }

    res.status(201).json({
      success: true,
      message: 'আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে!',
      data: orderData
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({
      success: false,
      message: 'অর্ডার প্রক্রিয়াকরণে ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      error: error.message
    });
  }
});

// GET /api/orders
router.get('/', async (req, res) => {
  try {
    let orders = [];
    if (req.app.locals.isMongoConnected) {
      orders = await Order.find().sort({ createdAt: -1 }).lean();
    }
    if (!orders || orders.length === 0) {
      orders = getOrdersFromFile();
    }
    res.json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, message: 'অর্ডার তালিকা আনতে সমস্যা হয়েছে', error: error.message });
  }
});

// GET /api/orders/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let order = null;
    if (req.app.locals.isMongoConnected) {
      order = await Order.findOne({ orderId: id }).lean();
    }
    if (!order) {
      const orders = getOrdersFromFile();
      order = orders.find(o => o.orderId === id);
    }
    if (!order) {
      return res.status(404).json({ success: false, message: 'অর্ডারটি পাওয়া যায়নি' });
    }
    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: 'সার্ভার ত্রুটি', error: error.message });
  }
});

module.exports = router;
