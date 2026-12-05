
import { useState } from "react";
import { Link } from "react-router-dom";

import {
    Cpu,
    Gpu,
    MemoryStick,
    HardDrive,
    CircuitBoard,
    Zap,
    Package,
    Heart,
    ShoppingCart,
    CheckCircle,
    XCircle
} from "lucide-react";

import "../../styles/ProductCard.css";

const categoryIcons = {
    Processors: Cpu,
    "Graphics Cards": Gpu,
    Memory: MemoryStick,
    Storage: HardDrive,
    Motherboards: CircuitBoard,
    "Power Supplies": Zap
};

function ProductCard({ product }) {
    const [failedImageUrl, setFailedImageUrl] = useState(null);

    const categoryName =
        product.category?.name || "Electronics";

    const Icon = categoryIcons[categoryName] || Package;

    const inStock = product.stock > 0;

    const formattedPrice = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD"
    }).format(Number(product.price));

    return (
        <article className="product-card">

            {/* Product image */}
            <div className="product-card-image">

                <span className="product-card-category">
                    {categoryName}
                </span>

                <button
                    type="button"
                    className="product-wishlist-button"
                    aria-label={`Add ${product.name} to wishlist`}
                    title="Wishlist coming soon"
                    disabled
                >
                    <Heart size={20} />
                </button>

                <Link
                    to={`/products/${product.id}`}
                    className="product-image-link"
                    aria-label={`View ${product.name}`}
                >
                    {product.imageUrl &&
                    failedImageUrl !== product.imageUrl ? (
                        <img
                            src={product.imageUrl}
                            alt={product.name}
                            loading="lazy"
                            onError={() =>
                                setFailedImageUrl(product.imageUrl)
                            }
                        />
                    ) : (
                        <Icon
                            size={85}
                            strokeWidth={1}
                            aria-hidden="true"
                        />
                    )}
                </Link>

            </div>

            {/* Product information */}
            <div className="product-card-info">

                <span className="product-card-brand">
                    {product.brand}
                </span>

                <Link
                    to={`/products/${product.id}`}
                    className="product-card-title"
                >
                    <h3>{product.name}</h3>
                </Link>

                <p className="product-card-description">
                    {product.description}
                </p>

                {/* Stock availability */}
                <div
                    className={`product-card-stock ${
                        inStock ? "in-stock" : "out-of-stock"
                    }`}
                >
                    {inStock ? (
                        <>
                            <CheckCircle size={15} />
                            <span>
                                {product.stock} in stock
                            </span>
                        </>
                    ) : (
                        <>
                            <XCircle size={15} />
                            <span>Out of stock</span>
                        </>
                    )}
                </div>

                {/* Product price */}
                <div className="product-card-price">
                    {formattedPrice}
                </div>

                {/* Product actions */}
                <div className="product-card-actions">

                    <button
                        type="button"
                        className="product-cart-button"
                        disabled
                        title="Shopping cart coming soon"
                    >
                        <ShoppingCart size={18} />

                        {inStock
                            ? "Add to Cart"
                            : "Unavailable"}
                    </button>

                    <Link
                        to={`/products/${product.id}`}
                        className="product-details-button"
                    >
                        View Details
                    </Link>

                </div>

            </div>

        </article>
    );
}

export default ProductCard;
