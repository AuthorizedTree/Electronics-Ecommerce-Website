
export function filterProducts(
    products,
    {
        category = "",
        inStockOnly = false
    } = {}
) {
    return products.filter((product) => {
        // Filter by category
        const matchesCategory =
            !category ||
            product.category?.name === category;

        // Filter by stock availability
        const matchesStock =
            !inStockOnly ||
            product.stock > 0;

        // Both conditions must be satisfied
        return matchesCategory && matchesStock;
    });
}
