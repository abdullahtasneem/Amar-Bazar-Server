const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const Product = require('./models/Product');

app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    appName: 'Amar Bazar API',
    mongoConnected: !!app.locals.isMongoConnected,
    timestamp: new Date().toISOString()
  });
});

// Seed products to MongoDB if connected
async function seedProductsIfEmpty() {
  try {
    const count = await Product.countDocuments();
    if (count === 0) {
      const filePath = path.join(__dirname, 'data/products.json');
      const productsData = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      await Product.insertMany(productsData);
      console.log('🌱 Successfully seeded 10 Amar Bazar products into MongoDB!');
    }
  } catch (err) {
    console.error('Error seeding products:', err.message);
  }
}

// Connect to MongoDB
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/amar_bazar';

mongoose
  .connect(MONGO_URI, {
    serverSelectionTimeoutMS: 3000 // Quick timeout so it doesn't hang if Mongo isn't running
  })
  .then(async () => {
    app.locals.isMongoConnected = true;
    console.log('✅ Connected to MongoDB successfully!');
    await seedProductsIfEmpty();
  })
  .catch((err) => {
    app.locals.isMongoConnected = false;
    console.log('ℹ️ MongoDB not detected. Running seamlessly in Local JSON Storage mode!');
    console.log('   (To connect MongoDB later, install MongoDB or provide MONGO_URI in backend/.env)');
  })
  .finally(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Amar Bazar Backend Server running on http://localhost:${PORT}`);
    });
  });
