
import { SlidersHorizontal } from "lucide-react";

function ProductFilters({
    categories = [],
    selectedCategory = "",
    onCategoryChange,
    inStockOnly = false,
    onStockChange,
    onClearFilters,
    totalProducts = 0
}) {
    return (
        <aside className="product-filters">

            <div className="filter-heading">
                <h2>
                    <SlidersHorizontal size={20} />
                    Filters
                </h2>

                <button
                    type="button"
                    className="clear-filters-button"
                    onClick={onClearFilters}
                >
                    Clear All
                </button>
            </div>

            {/* Category filters */}
            <div className="filter-section">

                <h3>Categories</h3>

                <label className="filter-option">

                    <input
                        type="radio"
                        name="category"
                        checked={selectedCategory === ""}
                        onChange={() => onCategoryChange("")}
                    />

                    <span>All Products</span>

                    <span className="filter-count">
                        {totalProducts}
                    </span>

                </label>

                {categories.map((category) => (
                    <label
                        key={category.id}
                        className="filter-option"
                    >
                        <input
                            type="radio"
                            name="category"
                            checked={
                                selectedCategory === category.name
                            }
                            onChange={() =>
                                onCategoryChange(category.name)
                            }
                        />

                        <span>{category.name}</span>

                        <span className="filter-count">
                            {category._count?.products ?? 0}
                        </span>

                    </label>
                ))}

            </div>

            {/* Availability filters */}
            <div className="filter-section">

                <h3>Availability</h3>

                <label className="filter-option">

                    <input
                        type="checkbox"
                        checked={inStockOnly}
                        onChange={(event) =>
                            onStockChange(event.target.checked)
                        }
                    />

                    <span>In Stock Only</span>

                </label>

            </div>

        </aside>
    );
}

export default ProductFilters;
