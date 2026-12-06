const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const Product = require('../models/Product');

// Fallback loader for products JSON
const getProductsFromFile = () => {
  const filePath = path.join(__dirname, '../data/products.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
};

// GET /api/products
router.get('/', async (req, res) => {
  try {
    const { category, search } = req.query;
    let products = [];

    // Try MongoDB first if connected
    if (req.app.locals.isMongoConnected) {
      const filter = {};
      if (category && category !== 'সব পণ্য' && category !== 'All') {
        filter.category = category;
      }
      if (search) {
        filter.$or = [
          { name: { $regex: search, $options: 'i' } },
          { englishName: { $regex: search, $options: 'i' } },
          { shortDescription: { $regex: search, $options: 'i' } }
        ];
      }
      products = await Product.find(filter).lean();
    }

    // Fallback to local JSON if DB is not connected or returned empty
    if (!products || products.length === 0) {
      let fileProducts = getProductsFromFile();
      if (category && category !== 'সব পণ্য' && category !== 'All') {
        fileProducts = fileProducts.filter(p => p.category === category);
      }
      if (search) {
        const query = search.toLowerCase();
        fileProducts = fileProducts.filter(
          p =>
            p.name.toLowerCase().includes(query) ||
            p.englishName.toLowerCase().includes(query) ||
            p.shortDescription.toLowerCase().includes(query)
        );
      }
      products = fileProducts;
    }

    res.json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ success: false, message: 'পণ্য লোড করতে সমস্যা হয়েছে', error: error.message });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let product = null;

    if (req.app.locals.isMongoConnected) {
      product = await Product.findOne({ $or: [{ id }, { slug: id }] }).lean();
    }

    if (!product) {
      const fileProducts = getProductsFromFile();
      product = fileProducts.find(p => p.id === id || p.slug === id);
    }

    if (!product) {
      return res.status(404).json({ success: false, message: 'পণ্যটি খুঁজে পাওয়া যায়নি' });
    }

    res.json({ success: true, data: product });
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ success: false, message: 'সার্ভার ত্রুটি', error: error.message });
  }
});

module.exports = router;
