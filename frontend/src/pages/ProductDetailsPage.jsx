import { useEffect, useState } from "react";

import {
    Link,
    useParams
} from "react-router-dom";

import {
    Cpu,
    Gpu,
    MemoryStick,
    HardDrive,
    CircuitBoard,
    Zap,
    Package,
    ChevronRight,
    ArrowLeft,
    ShoppingCart,
    Heart,
    CheckCircle,
    XCircle,
    LoaderCircle,
    AlertCircle,
    Minus,
    Plus
} from "lucide-react";

import {
    getProductById,
    getAllProducts
} from "../services/productService";

import ProductGrid from "../components/products/ProductGrid";

import "../styles/ProductDetailsPage.css";

const categoryIcons = {
    Processors: Cpu,
    "Graphics Cards": Gpu,
    Memory: MemoryStick,
    Storage: HardDrive,
    Motherboards: CircuitBoard,
    "Power Supplies": Zap
};

// Convert specification keys into readable labels
function formatSpecificationName(name) {
    return name
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]/g, " ")
        .replace(/\b\w/g, (character) =>
            character.toUpperCase()
        );
}

// Convert specification values into readable text
function formatSpecificationValue(value) {
    if (value === null || value === undefined) {
        return "Not specified";
    }

    if (typeof value === "boolean") {
        return value ? "Yes" : "No";
    }

    if (Array.isArray(value)) {
        return value
            .map(formatSpecificationValue)
            .join(", ");
    }

    if (typeof value === "object") {
        return Object.entries(value)
            .map(([key, item]) =>
                `${formatSpecificationName(key)}: ${
                    formatSpecificationValue(item)
                }`
            )
            .join(", ");
    }

    return String(value);
}

// Format product prices
function formatPrice(price) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD"
    }).format(Number(price));
}

// Reset page state when the product ID changes
function ProductDetailsPage() {
    const { id } = useParams();

    return (
        <ProductDetails
            key={id}
            id={id}
        />
    );
}

function ProductDetails({ id }) {
    const [product, setProduct] = useState(null);

    const [relatedProducts, setRelatedProducts] =
        useState([]);

    const [quantity, setQuantity] = useState(1);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState(null);

    const [notFound, setNotFound] = useState(false);

    const [imageError, setImageError] =
        useState(false);

    const [relatedError, setRelatedError] =
        useState(false);

    // Retrieve individual product information
    useEffect(() => {
        let active = true;

        async function fetchProduct() {
            try {
                const productData =
                    await getProductById(id);

                if (!active) {
                    return;
                }

                if (!productData) {
                    setNotFound(true);
                    return;
                }

                setProduct(productData);
                setLoading(false);

                // Retrieve products from the same category
                try {
                    const allProducts =
                        await getAllProducts();

                    const related = allProducts.filter(
                        (item) =>
                            item.id !== productData.id &&
                            item.categoryId ===
                                productData.categoryId
                    );

                    if (active) {
                        setRelatedProducts(
                            related.slice(0, 4)
                        );
                    }
                } catch {
                    if (active) {
                        setRelatedError(true);
                    }
                }

            } catch (error) {
                if (!active) {
                    return;
                }

                if (error.response?.status === 404) {
                    setNotFound(true);
                } else {
                    setError(
                        error.response?.data?.message ||
                        "Unable to load product information."
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        fetchProduct();

        return () => {
            active = false;
        };
    }, [id]);

    // Loading state
    if (loading) {
        return (
            <div
                className="details-status"
                role="status"
            >
                <LoaderCircle
                    size={44}
                    className="details-spinner"
                />

                <h2>Loading Product</h2>

                <p>
                    Retrieving hardware information...
                </p>
            </div>
        );
    }

    // Product not found
    if (notFound) {
        return (
            <div className="details-status">

                <Package size={48} />

                <h2>Product Not Found</h2>

                <p>
                    The requested product does not exist.
                </p>

                <Link
                    to="/products"
                    className="details-back-button"
                >
                    <ArrowLeft size={18} />
                    Browse Products
                </Link>

            </div>
        );
    }

    // API error
    if (error || !product) {
        return (
            <div
                className="details-status details-error"
                role="alert"
            >
                <AlertCircle size={48} />

                <h2>Unable to Load Product</h2>

                <p>
                    {error ||
                        "Product information is unavailable."}
                </p>

                <button
                    type="button"
                    className="details-back-button"
                    onClick={() =>
                        window.location.reload()
                    }
                >
                    Try Again
                </button>

                <Link to="/products">
                    Return to Catalog
                </Link>

            </div>
        );
    }

    const categoryName =
        product.category?.name || "Electronics";

    const Icon =
        categoryIcons[categoryName] || Package;

    const inStock = product.stock > 0;

    const subtotal =
        Number(product.price) * quantity;

    const specifications = Object.entries(
        product.specifications || {}
    );

    function decreaseQuantity() {
        setQuantity((previous) =>
            Math.max(1, previous - 1)
        );
    }

    function increaseQuantity() {
        setQuantity((previous) =>
            Math.min(product.stock, previous + 1)
        );
    }

    return (
        <div className="product-details-page">

            {/* Breadcrumb navigation */}
            <nav
                className="details-breadcrumb"
                aria-label="Breadcrumb"
            >
                <Link to="/">Home</Link>

                <ChevronRight size={15} />

                <Link to="/products">
                    Products
                </Link>

                <ChevronRight size={15} />

                <Link
                    to={`/products?category=${
                        encodeURIComponent(categoryName)
                    }`}
                >
                    {categoryName}
                </Link>

                <ChevronRight size={15} />

                <span aria-current="page">
                    {product.name}
                </span>

            </nav>

            {/* Main product section */}
            <section className="details-main">

                {/* Product image */}
                <div className="details-gallery">

                    <div className="details-image">

                        {product.imageUrl &&
                        !imageError ? (
                            <img
                                src={product.imageUrl}
                                alt={product.name}
                                onError={() =>
                                    setImageError(true)
                                }
                            />
                        ) : (
                            <Icon
                                size={180}
                                strokeWidth={0.8}
                                aria-hidden="true"
                            />
                        )}

                    </div>

                    <div className="details-thumbnails">

                        <div className="details-thumbnail">

                            {product.imageUrl &&
                            !imageError ? (
                                <img
                                    src={product.imageUrl}
                                    alt={product.name}
                                />
                            ) : (
                                <Icon
                                    size={40}
                                    aria-hidden="true"
                                />
                            )}

                        </div>

                    </div>

                </div>

                {/* Product information */}
                <div className="details-info">

                    <span className="details-brand">
                        {product.brand}
                        {" · "}
                        {categoryName}
                    </span>

                    <h1>{product.name}</h1>

                    <p className="details-sku">
                        SKU: {product.sku}
                    </p>

                    {/* Stock availability */}
                    <div
                        className={`details-stock ${
                            inStock
                                ? "in-stock"
                                : "out-of-stock"
                        }`}
                    >
                        {inStock ? (
                            <>
                                <CheckCircle size={18} />

                                <span>
                                    {product.stock} in stock
                                </span>
                            </>
                        ) : (
                            <>
                                <XCircle size={18} />

                                <span>Out of stock</span>
                            </>
                        )}
                    </div>

                    {/* Price */}
                    <div className="details-price">
                        {formatPrice(product.price)}
                    </div>

                    <p className="details-description">
                        {product.description}
                    </p>

                    <div className="details-purchase">

                        {/* Quantity selector */}
                        <div className="quantity-section">

                            <span id="quantity-label">
                                Quantity
                            </span>

                            <div
                                className="quantity-control"
                                role="group"
                                aria-labelledby="quantity-label"
                            >
                                <button
                                    type="button"
                                    onClick={decreaseQuantity}
                                    disabled={
                                        !inStock ||
                                        quantity <= 1
                                    }
                                    aria-label="Decrease quantity"
                                >
                                    <Minus size={18} />
                                </button>

                                <span aria-live="polite">
                                    {inStock ? quantity : 0}
                                </span>

                                <button
                                    type="button"
                                    onClick={increaseQuantity}
                                    disabled={
                                        !inStock ||
                                        quantity >= product.stock
                                    }
                                    aria-label="Increase quantity"
                                >
                                    <Plus size={18} />
                                </button>

                            </div>

                        </div>

                        {/* Subtotal */}
                        <div className="details-subtotal">

                            <span>Subtotal</span>

                            <strong>
                                {formatPrice(
                                    inStock ? subtotal : 0
                                )}
                            </strong>

                        </div>

                        {/* Purchase buttons */}
                        <div className="details-actions">

                            <button
                                type="button"
                                className="details-cart-button"
                                disabled
                                title="Shopping cart coming soon"
                            >
                                <ShoppingCart size={20} />

                                {inStock
                                    ? "Add to Cart"
                                    : "Out of Stock"}
                            </button>

                            <button
                                type="button"
                                className="details-wishlist-button"
                                disabled
                                title="Wishlist coming soon"
                            >
                                <Heart size={20} />

                                Add to Wishlist
                            </button>

                        </div>

                        <small className="details-notice">
                            Shopping cart and wishlist
                            functionality are coming soon.
                        </small>

                    </div>

                </div>

            </section>

            {/* Technical specifications */}
            <section className="details-specifications">

                <h2>Technical Specifications</h2>

                <div className="specifications-table-wrapper">

                    <table className="specifications-table">

                        <tbody>

                            <tr>
                                <th scope="row">
                                    Manufacturer
                                </th>

                                <td>{product.brand}</td>
                            </tr>

                            <tr>
                                <th scope="row">
                                    Category
                                </th>

                                <td>{categoryName}</td>
                            </tr>

                            <tr>
                                <th scope="row">
                                    SKU
                                </th>

                                <td>{product.sku}</td>
                            </tr>

                            {specifications.map(
                                ([key, value]) => (
                                    <tr key={key}>

                                        <th scope="row">
                                            {formatSpecificationName(
                                                key
                                            )}
                                        </th>

                                        <td>
                                            {formatSpecificationValue(
                                                value
                                            )}
                                        </td>

                                    </tr>
                                )
                            )}

                        </tbody>

                    </table>

                </div>

            </section>

            {/* Product overview */}
            <section className="details-overview">

                <h2>Product Overview</h2>

                <p>{product.description}</p>

            </section>

            {/* Related products */}
            {relatedProducts.length > 0 && (
                <section className="details-related">

                    <div className="details-section-heading">

                        <h2>Related Products</h2>

                        <Link
                            to={`/products?category=${
                                encodeURIComponent(categoryName)
                            }`}
                        >
                            View All
                        </Link>

                    </div>

                    <ProductGrid
                        products={relatedProducts}
                    />

                </section>
            )}

            {relatedError && (
                <p role="status">
                    Related products are currently unavailable.
                </p>
            )}

            <Link
                to="/products"
                className="details-return-link"
            >
                <ArrowLeft size={18} />

                Back to All Products
            </Link>

        </div>
    );
}

export default ProductDetailsPage;
