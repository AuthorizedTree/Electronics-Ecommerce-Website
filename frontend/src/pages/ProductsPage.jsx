
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    getAllProducts,
    getAllCategories
} from "../services/productService";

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
                Successfully retrieved {products.length}
                {" "}products from PostgreSQL.
            </p>

            <h2>Available Categories</h2>

            <ul>
                {categories.map((category) => (
                    <li key={category.id}>
                        {category.name}
                        {" "}({category._count.products})
                    </li>
                ))}
            </ul>

            <h2>Available Products</h2>

            {products.map((product) => (
                <div
                    key={product.id}
                    style={{
                        padding: "20px",
                        marginBottom: "16px",
                        backgroundColor: "#1e293b",
                        borderRadius: "8px",
                        border: "1px solid #334155"
                    }}
                >
                    <h3>{product.name}</h3>

                    <p>Brand: {product.brand}</p>

                    <p>
                        Category: {product.category.name}
                    </p>

                    <p>
                        Price: ${Number(product.price).toFixed(2)}
                    </p>

                    <p>Stock: {product.stock}</p>

                    <Link to={`/products/${product.id}`}>
                        View Product
                    </Link>
                </div>
            ))}

        </section>
    );
}

export default ProductsPage;
