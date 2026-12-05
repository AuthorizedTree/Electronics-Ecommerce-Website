import { sortProducts } from "../utils/productSort";

import { filterProducts } from "../utils/productFilters";

import { searchProducts } from "../utils/productSearch";

import { useEffect, useState } from "react";

import {
    Link,
    useSearchParams
} from "react-router-dom";

import {
    ChevronRight,
    ChevronDown,
    ChevronUp,
    LoaderCircle,
    AlertCircle,
    SlidersHorizontal,
    X
} from "lucide-react";

import {
    getAllProducts,
    getAllCategories
} from "../services/productService";

import ProductGrid from "../components/products/ProductGrid";
import ProductFilters from "../components/products/ProductFilters";

import "../styles/ProductsPage.css";

function ProductsPage() {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [searchParams, setSearchParams] =
        useSearchParams();

    const selectedCategory =
        searchParams.get("category") || "";

    const searchQuery =
        searchParams.get("search") || "";

    const inStockOnly =
        searchParams.get("inStock") === "true";

    const sortOption =
        searchParams.get("sort") || "default";

    const searchedProducts = searchProducts(
        products,
        searchQuery
    );

    const filteredProducts = filterProducts(
        searchedProducts,
        {
            category: selectedCategory,
            inStockOnly: inStockOnly
        }
    );

    const sortedProducts = sortProducts(
        filteredProducts,
        sortOption
    );

    const [filtersOpen, setFiltersOpen] = useState(false);

    // Retrieve database information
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
                        "Failed to load products."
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

    // Update an individual URL parameter
    function updateParameter(name, value) {
        setSearchParams((previous) => {
            const next = new URLSearchParams(previous);

            if (!value || value === "default") {
                next.delete(name);
            } else {
                next.set(name, value);
            }

            return next;
        });
    }

    function handleCategoryChange(category) {
        updateParameter("category", category);
    }

    function handleStockChange(checked) {
        updateParameter(
            "inStock",
            checked ? "true" : ""
        );
    }

    function handleSortChange(event) {
        updateParameter("sort", event.target.value);
    }

    function handleClearFilters() {
        setSearchParams({});
    }

    if (loading) {
        return (
            <div
                className="catalog-status"
                role="status"
            >
                <LoaderCircle
                    size={40}
                    className="loading-spinner"
                />

                <h2>Loading Products</h2>

                <p>Retrieving our hardware catalog...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div
                className="catalog-status catalog-error"
                role="alert"
            >
                <AlertCircle size={40} />

                <h2>Unable to Load Products</h2>

                <p>{error}</p>

                <button
                    type="button"
                    onClick={() => window.location.reload()}
                >
                    Try Again
                </button>
            </div>
        );
    }

    return (
        <div className="products-page">

            {/* Breadcrumb navigation */}
            <nav
                className="catalog-breadcrumb"
                aria-label="Breadcrumb"
            >
                <Link to="/">Home</Link>

                <ChevronRight size={15} />

                <span>Products</span>
            </nav>

            {/* Page heading */}
            <div className="catalog-heading">

                <h1>Electronics Products</h1>

                <p>
                    Discover high-performance hardware
                    for your next computer build.
                </p>

            </div>

            {/* Catalog layout */}
            <div className="catalog-layout">

                <div className="catalog-filter-panel">

                    <button
                        type="button"
                        className="mobile-filter-toggle"
                        onClick={() =>
                            setFiltersOpen((previous) => !previous)
                        }
                        aria-expanded={filtersOpen}
                        aria-controls="catalog-filter-content"
                    >
                        <SlidersHorizontal size={20} />

                        <span>
                            {filtersOpen
                                ? "Hide Filters"
                                : "Show Filters"}
                        </span>

                        {filtersOpen ? (
                            <ChevronUp size={18} />
                        ) : (
                            <ChevronDown size={18} />
                        )}
                    </button>

                    <div
                        id="catalog-filter-content"
                        className={`catalog-filter-content ${
                            filtersOpen ? "is-open" : ""
                        }`}
                    >
                        <ProductFilters
                            categories={categories}
                            selectedCategory={selectedCategory}
                            onCategoryChange={handleCategoryChange}
                            inStockOnly={inStockOnly}
                            onStockChange={handleStockChange}
                            onClearFilters={handleClearFilters}
                            totalProducts={products.length}
                        />

                        <button
                            type="button"
                            className="mobile-apply-filters"
                            onClick={() => setFiltersOpen(false)}
                        >
                            Show {sortedProducts.length} Results
                        </button>

                    </div>

                </div>

                <section className="catalog-content">

                    {/* Results toolbar */}
                    <div className="catalog-toolbar">

                        <p className="catalog-results">
                            Showing {sortedProducts.length} of
                            {" "}{products.length} products
                        </p>

                        <div className="catalog-sort">

                            <label htmlFor="product-sort">
                                Sort by:
                            </label>

                            <select
                                id="product-sort"
                                value={sortOption}
                                onChange={handleSortChange}
                            >
                                <option value="default">
                                    Default
                                </option>

                                <option value="price-asc">
                                    Price: Low to High
                                </option>

                                <option value="price-desc">
                                    Price: High to Low
                                </option>

                                <option value="name-asc">
                                    Name: A to Z
                                </option>

                                <option value="name-desc">
                                    Name: Z to A
                                </option>

                                <option value="stock-desc">
                                    Stock: High to Low
                                </option>
                            </select>

                        </div>

                    </div>

                    {/* Current search and filters */}
                    {(searchQuery ||
                        selectedCategory ||
                        inStockOnly) && (
                        <div className="active-filters">

                            {searchQuery && (
                                <button
                                    type="button"
                                    className="active-search-filter"
                                    onClick={() => updateParameter("search", "")}
                                    aria-label={`Remove search: ${searchQuery}`}
                                >
                                    Search: {searchQuery}
                                    <X size={14} />
                                </button>
                            )}

                            {selectedCategory && (
                                <button
                                    type="button"
                                    className="active-search-filter"
                                    onClick={() =>
                                        updateParameter("category", "")
                                    }
                                    aria-label={`Remove category: ${selectedCategory}`}
                                >
                                    {selectedCategory}
                                    <X size={14} />
                                </button>
                            )}

                            {inStockOnly && (
                                <button
                                    type="button"
                                    className="active-search-filter"
                                    onClick={() =>
                                        updateParameter("inStock", "")
                                    }
                                    aria-label="Remove stock filter"
                                >
                                    In Stock Only
                                    <X size={14} />
                                </button>
                            )}

                        </div>
                    )}

                    <ProductGrid products={sortedProducts} />

                </section>

            </div>

        </div>
    );
}

export default ProductsPage;
