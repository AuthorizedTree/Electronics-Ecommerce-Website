
import { useEffect, useState } from "react";

import {
    getAllProducts,
    getAllCategories
} from "../services/productService";

import ProductGrid from "../components/products/ProductGrid";

function ProductsPage() {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let active = true;

        async function fetchData() {
            try {
                const [productData, categoryData] =
                    await Promise.all([
                        getAllProducts(),
                        getAllCategories()
                    ]);

                if (active) {
                    setProducts(productData);
                    setCategories(categoryData);
                }
            } catch (error) {
                if (active) {
                    setError(
                        error.response?.data?.message ||
                        "Failed to load product information."
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        fetchData();

        return () => {
            active = false;
        };
    }, []);

    if (loading) {
        return <p>Loading products...</p>;
    }

    if (error) {
        return (
            <section>
                <h1>Unable to Load Products</h1>
                <p>{error}</p>
            </section>
        );
    }

    return (
        <section>

            <h1>Electronics Products</h1>

            <p>
                Browse {products.length} products across
                {" "}{categories.length} categories.
            </p>

            <ProductGrid products={products} />

        </section>
    );
}

export default ProductsPage;
