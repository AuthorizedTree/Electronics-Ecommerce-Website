
import * as productService from "../services/productService.js";

// Retrieve all products
export async function getProducts(req, res, next) {
    try {
        const products = await productService.getAllProducts();

        res.status(200).json({
            success: true,
            count: products.length,
            data: products
        });
    } catch (error) {
        next(error);
    }
}

// Retrieve a specific product
export async function getProduct(req, res, next) {
    try {
        const id = Number(req.params.id);

        // Validate product ID
        if (
            !Number.isSafeInteger(id) ||
            id <= 0 ||
            id > 2147483647
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const product = await productService.getProductById(id);

        // Check whether the product exists
        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.status(200).json({
            success: true,
            data: product
        });
    } catch (error) {
        next(error);
    }
}

// Retrieve all categories
export async function getCategories(req, res, next) {
    try {
        const categories = await productService.getAllCategories();

        res.status(200).json({
            success: true,
            count: categories.length,
            data: categories
        });
    } catch (error) {
        next(error);
    }
}
