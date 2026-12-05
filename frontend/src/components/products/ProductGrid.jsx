
import ProductCard from "./ProductCard";

import "../../styles/ProductCard.css";

function ProductGrid({ products = [] }) {
    if (products.length === 0) {
        return (
            <div className="product-grid-empty">
                <h3>No Products Found</h3>

                <p>
                    No products match your current selection.
                </p>
            </div>
        );
    }

    return (
        <div className="product-grid">

            {products.map((product) => (
                <ProductCard
                    key={product.id}
                    product={product}
                />
            ))}

        </div>
    );
}

export default ProductGrid;
