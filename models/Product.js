const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    englishName: { type: String },
    slug: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true },
    regularPrice: { type: Number },
    unit: { type: String, required: true },
    rating: { type: Number, default: 5 },
    reviewsCount: { type: Number, default: 0 },
    stock: { type: Boolean, default: true },
    badge: { type: String },
    image: { type: String, required: true },
    shortDescription: { type: String },
    description: { type: String },
    benefits: [{ type: String }],
    origin: { type: String }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Product || mongoose.model('Product', productSchema);
