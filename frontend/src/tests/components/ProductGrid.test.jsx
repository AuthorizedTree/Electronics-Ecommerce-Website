
import {
    describe,
    it,
    expect
} from "vitest";

import {
    render,
    screen
} from "@testing-library/react";

import { MemoryRouter } from "react-router-dom";

import ProductGrid from
    "../../components/products/ProductGrid";

import { mockProducts } from "../mockProducts";

describe("ProductGrid", () => {

    it("renders all provided products", () => {
        render(
            <MemoryRouter>
                <ProductGrid products={mockProducts} />
            </MemoryRouter>
        );

        expect(
            screen.getAllByRole("article")
        ).toHaveLength(4);
    });

    it("renders a single product", () => {
        render(
            <MemoryRouter>
                <ProductGrid
                    products={[mockProducts[0]]}
                />
            </MemoryRouter>
        );

        expect(
            screen.getAllByRole("article")
        ).toHaveLength(1);
    });

    it("displays an empty results message", () => {
        render(
            <MemoryRouter>
                <ProductGrid products={[]} />
            </MemoryRouter>
        );

        expect(
            screen.getByText("No Products Found")
        ).toBeInTheDocument();
    });

    it("handles missing product props", () => {
        render(
            <MemoryRouter>
                <ProductGrid />
            </MemoryRouter>
        );

        expect(
            screen.getByText("No Products Found")
        ).toBeInTheDocument();
    });
});
