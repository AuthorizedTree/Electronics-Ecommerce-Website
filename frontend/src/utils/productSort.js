export function sortProducts(products, sortOption = "default") {
    // Create a copy to avoid modifying the original array
    const sortedProducts = [...products];

    switch (sortOption) {
        case "price-asc":
            return sortedProducts.sort(
                (a, b) => Number(a.price) - Number(b.price)
            );

        case "price-desc":
            return sortedProducts.sort(
                (a, b) => Number(b.price) - Number(a.price)
            );

        case "name-asc":
            return sortedProducts.sort(
                (a, b) => a.name.localeCompare(b.name)
            );

        case "name-desc":
            return sortedProducts.sort(
                (a, b) => b.name.localeCompare(a.name)
            );

        case "stock-desc":
            return sortedProducts.sort(
                (a, b) => b.stock - a.stock
            );

        case "default":
        default:
            return sortedProducts;
    }
}
