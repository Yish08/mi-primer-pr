import mongoose from "mongoose";
import Product from "../models/Product.js";
import Category from "../models/Category.js";

// api/products/search?q=iPhone&category=Apple&minPrice=5000&maxPrice=20000&inStock=true&sort=name&order=asc&page=2&limit=5
const searchProducts = async (req, res, next) => {
  try {
    const {
      q,
      category,
      minPrice,
      maxPrice,
      inStock,
      sort,
      order,
      page = 1,
      limit = 10,
    } = req.query;

    let filters = {};
    if (typeof q === "string" && q.trim()) {
      const searchText = q.trim();
      filters.$or = [
        { name: mongoose.trusted({ $regex: searchText, $options: "i" }) },
        { description: mongoose.trusted({ $regex: searchText, $options: "i" }) },
      ];
    }
    if (category) {
      const children = await Category.find({ parentCategory: category }).select(
        "_id",
      );
      filters.category = children.length
        ? mongoose.trusted({ $in: [category, ...children.map((c) => c._id)] })
        : category;
    }

    if (minPrice || maxPrice) {
      const priceFilter = {};
      if (minPrice) {
        const parsedMin = parseFloat(minPrice);
        if (Number.isFinite(parsedMin)) priceFilter.$gte = parsedMin;
      }
      if (maxPrice) {
        const parsedMax = parseFloat(maxPrice);
        if (Number.isFinite(parsedMax)) priceFilter.$lte = parsedMax;
      }
      if (Object.keys(priceFilter).length > 0) {
        filters.price = mongoose.trusted(priceFilter);
      }
    }

    if (inStock === "true") filters.stock = mongoose.trusted({ $gt: 0 });
    else if (inStock === "false") filters.stock = mongoose.trusted({ $lte: 0 });

    let sortOptions = {};

    if (sort) {
      const sortOrder = order === "desc" ? -1 : 1;
      sortOptions[sort] = sortOrder;
    } else {
      sortOptions.createdAt = -1;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const products = await Product.find(filters)
      .populate("category")
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    const totalProducts = await Product.countDocuments(filters);
    const totalPages = Math.ceil(totalProducts / parseInt(limit));

    res.json({
      products,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalResults: totalProducts,
        hasNext: parseInt(page) < totalPages,
        hasPrev: parseInt(page) > 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getProducts = async (req, res, next) => {
  try {
    const products = await Product.find().populate("category");
    res.status(200).json(products);
  } catch (error) {
    next(error);
  }
};

const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    // Populate anidado para que el breadcrumb muestre la jerarquia completa
    const product = await Product.findById(id).populate({
      path: "category",
      populate: { path: "parentCategory" },
    });
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.status(200).json(product);
  } catch (error) {
    next(error);
  }
};

const createProduct = async (req, res, next) => {
  try {
    const { name, description, price, stock, imagesUrl, category } = req.body;
    const newProduct = await Product.create({
      name,
      description,
      price,
      stock,
      imagesUrl,
      category,
    });
    await newProduct.populate("category");
    res.status(201).json(newProduct);
  } catch (error) {
    next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, price, stock, imagesUrl, category } = req.body;
    const updatedProduct = await Product.findByIdAndUpdate(
      id,
      { name, description, price, stock, imagesUrl, category },
      { new: true }
    ).populate("category");
    if (!updatedProduct) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.status(200).json(updatedProduct);
  } catch (error) {
    next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

export {
  searchProducts,
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
