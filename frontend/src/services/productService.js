
import api from "./api";

// Retrieve all products
export async function getAllProducts() {
    const response = await api.get("/products");

    return response.data.data;
}

// Retrieve an individual product
export async function getProductById(id) {
    const response = await api.get(`/products/${id}`);

    return response.data.data;
}

// Retrieve all product categories
export async function getAllCategories() {
    const response = await api.get("/categories");

    return response.data.data;
}
