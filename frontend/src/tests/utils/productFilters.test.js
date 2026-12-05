
import {
    describe,
    it,
    expect
} from "vitest";

import {
    filterProducts
} from "../../utils/productFilters";

import { mockProducts } from "../mockProducts";

describe("filterProducts", () => {

    it("returns all products without filters", () => {
        const results = filterProducts(mockProducts);

        expect(results).toHaveLength(4);
    });

    it("filters products by category", () => {
        const results = filterProducts(
            mockProducts,
            {
                category: "Graphics Cards"
            }
        );

        expect(results).toHaveLength(1);
        expect(results[0].id).toBe(2);
    });

    it("filters out unavailable products", () => {
        const results = filterProducts(
            mockProducts,
            {
                inStockOnly: true
            }
        );

        expect(results).toHaveLength(3);

        expect(
            results.every(
                (product) => product.stock > 0
            )
        ).toBe(true);
    });

    it("combines category and stock filters", () => {
        const results = filterProducts(
            mockProducts,
            {
                category: "Processors",
                inStockOnly: true
            }
        );

        expect(results).toHaveLength(1);
        expect(results[0].id).toBe(1);
    });

    it("returns no results for unavailable categories", () => {
        const results = filterProducts(
            mockProducts,
            {
                category: "Motherboards"
            }
        );

        expect(results).toEqual([]);
    });

    it("excludes out-of-stock category products", () => {
        const results = filterProducts(
            mockProducts,
            {
                category: "Storage",
                inStockOnly: true
            }
        );

        expect(results).toEqual([]);
    });

    it("handles an empty product array", () => {
        expect(
            filterProducts([])
        ).toEqual([]);
    });
});
