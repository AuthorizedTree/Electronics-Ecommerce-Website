
import {
    describe,
    it,
    expect
} from "vitest";

import {
    searchProducts
} from "../../utils/productSearch";

import { mockProducts } from "../mockProducts";

describe("searchProducts", () => {

    it("returns all products for an empty query", () => {
        const results = searchProducts(
            mockProducts,
            ""
        );

        expect(results).toHaveLength(4);
    });

    it("searches by product name", () => {
        const results = searchProducts(
            mockProducts,
            "RTX 5070"
        );

        expect(results).toHaveLength(1);
        expect(results[0].id).toBe(2);
    });

    it("searches by brand", () => {
        const results = searchProducts(
            mockProducts,
            "Samsung"
        );

        expect(results).toHaveLength(1);
        expect(results[0].brand).toBe("Samsung");
    });

    it("supports case-insensitive searches", () => {
        const results = searchProducts(
            mockProducts,
            "nViDiA"
        );

        expect(results).toHaveLength(1);
        expect(results[0].id).toBe(2);
    });

    it("searches product descriptions", () => {
        const results = searchProducts(
            mockProducts,
            "Blackwell"
        );

        expect(results).toHaveLength(1);
        expect(results[0].id).toBe(2);
    });

    it("searches product categories", () => {
        const results = searchProducts(
            mockProducts,
            "Graphics Cards"
        );

        expect(results).toHaveLength(1);
        expect(results[0].id).toBe(2);
    });

    it("searches hardware specifications", () => {
        const results = searchProducts(
            mockProducts,
            "AM5"
        );

        expect(results).toHaveLength(1);
        expect(results[0].id).toBe(1);
    });

    it("supports multiple search keywords", () => {
        const results = searchProducts(
            mockProducts,
            "NVIDIA 12GB"
        );

        expect(results).toHaveLength(1);
        expect(results[0].id).toBe(2);
    });

    it("ignores unnecessary whitespace", () => {
        const results = searchProducts(
            mockProducts,
            "   AMD   "
        );

        expect(results).toHaveLength(1);
        expect(results[0].id).toBe(1);
    });

    it("returns no results for unknown products", () => {
        const results = searchProducts(
            mockProducts,
            "xyz123"
        );

        expect(results).toEqual([]);
    });

    it("handles an empty product array", () => {
        expect(
            searchProducts([], "AMD")
        ).toEqual([]);
    });
});
