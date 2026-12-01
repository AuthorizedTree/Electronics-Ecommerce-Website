
import express from "express";

import {
    getProducts,
    getProduct
} from "../controllers/productController.js";

const router = express.Router();

// Retrieve all products
router.get("/", getProducts);

// Retrieve a specific product by ID
router.get("/:id", getProduct);

export default router;
