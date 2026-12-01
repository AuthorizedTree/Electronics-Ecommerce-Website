
import prisma from "../config/database.js";

// Retrieve all products
export async function getAllProducts() {
    return prisma.product.findMany({
        include: {
            category: true
        },
        orderBy: {
            id: "asc"
        }
    });
}

// Retrieve a specific product by its ID
export async function getProductById(id) {
    return prisma.product.findUnique({
        where: {
            id
        },
        include: {
            category: true
        }
    });
}

// Retrieve all product categories
export async function getAllCategories() {
    return prisma.category.findMany({
        orderBy: {
            name: "asc"
        },
        include: {
            _count: {
                select: {
                    products: true
                }
            }
        }
    });
}
