
import {
    describe,
    it,
    expect
} from "vitest";

import {
    sortProducts
} from "../../utils/productSort";

import { mockProducts } from "../mockProducts";

describe("sortProducts", () => {

    it("preserves default product order", () => {
        const results = sortProducts(
            mockProducts,
            "default"
        );

        expect(
            results.map((product) => product.id)
        ).toEqual([1, 2, 3, 4]);
    });

    it("sorts prices from low to high", () => {
        const results = sortProducts(
            mockProducts,
            "price-asc"
        );

        expect(
            results.map((product) => product.id)
        ).toEqual([3, 4, 1, 2]);
    });

    it("sorts prices from high to low", () => {
        const results = sortProducts(
            mockProducts,
            "price-desc"
        );

        expect(
            results.map((product) => product.id)
        ).toEqual([2, 1, 4, 3]);
    });

    it("sorts names alphabetically", () => {
        const results = sortProducts(
            mockProducts,
            "name-asc"
        );

        expect(
            results.map((product) => product.id)
        ).toEqual([1, 3, 2, 4]);
    });

    it("sorts names in reverse alphabetical order", () => {
        const results = sortProducts(
            mockProducts,
            "name-desc"
        );

        expect(
            results.map((product) => product.id)
        ).toEqual([4, 2, 3, 1]);
    });

    it("sorts stock quantities from high to low", () => {
        const results = sortProducts(
            mockProducts,
            "stock-desc"
        );

        expect(
            results.map((product) => product.id)
        ).toEqual([3, 1, 2, 4]);
    });

    it("does not mutate the original array", () => {
        const originalOrder = mockProducts.map(
            (product) => product.id
        );

        sortProducts(mockProducts, "price-asc");

        expect(
            mockProducts.map((product) => product.id)
        ).toEqual(originalOrder);
    });

    it("handles unknown sorting options", () => {
        const results = sortProducts(
            mockProducts,
            "unknown"
        );

        expect(results).toEqual(mockProducts);
    });

    it("handles an empty product array", () => {
        expect(
            sortProducts([], "price-asc")
        ).toEqual([]);
    });
});
