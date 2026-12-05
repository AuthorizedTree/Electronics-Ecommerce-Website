
import {
    describe,
    it,
    expect
} from "vitest";

import {
    render,
    screen,
    fireEvent
} from "@testing-library/react";

import { MemoryRouter } from "react-router-dom";

import ProductCard from
    "../../components/products/ProductCard";

import { mockProducts } from "../mockProducts";

function renderProductCard(product) {
    return render(
        <MemoryRouter>
            <ProductCard product={product} />
        </MemoryRouter>
    );
}

describe("ProductCard", () => {

    it("displays the product name", () => {
        renderProductCard(mockProducts[0]);

        expect(
            screen.getByRole("heading", {
                name: "AMD Ryzen 7 9800X3D"
            })
        ).toBeInTheDocument();
    });

    it("displays the formatted price", () => {
        renderProductCard(mockProducts[0]);

        expect(
            screen.getByText("$479.99")
        ).toBeInTheDocument();
    });

    it("displays the correct category", () => {
        renderProductCard(mockProducts[0]);

        expect(
            screen.getByText("Processors")
        ).toBeInTheDocument();
    });

    it("displays stock availability", () => {
        renderProductCard(mockProducts[0]);

        expect(
            screen.getByText("25 in stock")
        ).toBeInTheDocument();
    });

    it("displays an out-of-stock indicator", () => {
        renderProductCard(mockProducts[3]);

        expect(
            screen.getByText("Out of stock")
        ).toBeInTheDocument();
    });

    it("links to the correct product page", () => {
        renderProductCard(mockProducts[0]);

        expect(
            screen.getByRole("link", {
                name: "View Details"
            })
        ).toHaveAttribute("href", "/products/1");
    });

    it("keeps the cart button disabled", () => {
        renderProductCard(mockProducts[0]);

        expect(
            screen.getByRole("button", {
                name: "Add to Cart"
            })
        ).toBeDisabled();
    });

    it("keeps the wishlist button disabled", () => {
        renderProductCard(mockProducts[0]);

        expect(
            screen.getByRole("button", {
                name: /add.*to wishlist/i
            })
        ).toBeDisabled();
    });

    it("renders an available product image", () => {
        const product = {
            ...mockProducts[0],
            imageUrl: "/images/processor.png"
        };

        renderProductCard(product);

        expect(
            screen.getByRole("img", {
                name: product.name
            })
        ).toHaveAttribute(
            "src",
            "/images/processor.png"
        );
    });

    it("removes a failed product image", () => {
        const product = {
            ...mockProducts[0],
            imageUrl: "/invalid-image.png"
        };

        renderProductCard(product);

        const image = screen.getByRole("img", {
            name: product.name
        });

        fireEvent.error(image);

        expect(
            screen.queryByRole("img", {
                name: product.name
            })
        ).not.toBeInTheDocument();
    });
});
