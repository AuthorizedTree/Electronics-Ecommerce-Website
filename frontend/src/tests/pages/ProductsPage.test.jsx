
import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import {
    render,
    screen,
    within
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { MemoryRouter } from "react-router-dom";

import ProductsPage from "../../pages/ProductsPage";

import {
    getAllProducts,
    getAllCategories
} from "../../services/productService";

import {
    mockProducts,
    mockCategories
} from "../mockProducts";

// Replace real API calls with mock functions
vi.mock("../../services/productService", () => ({
    getAllProducts: vi.fn(),
    getAllCategories: vi.fn()
}));

function renderProductsPage(url = "/products") {
    return render(
        <MemoryRouter initialEntries={[url]}>
            <ProductsPage />
        </MemoryRouter>
    );
}

describe("ProductsPage", () => {

    beforeEach(() => {
        vi.resetAllMocks();

        getAllProducts.mockResolvedValue(
            mockProducts
        );

        getAllCategories.mockResolvedValue(
            mockCategories
        );
    });

    it("loads products successfully", async () => {
        renderProductsPage();

        const cards =
            await screen.findAllByRole("article");

        expect(cards).toHaveLength(4);
    });

    it("displays a loading state", () => {
        getAllProducts.mockImplementation(
            () => new Promise(() => {})
        );

        renderProductsPage();

        expect(
            screen.getByText("Loading Products")
        ).toBeInTheDocument();
    });

    it("handles API failures", async () => {
        getAllProducts.mockRejectedValue(
            new Error("Network error")
        );

        renderProductsPage();

        expect(
            await screen.findByText(
                "Unable to Load Products"
            )
        ).toBeInTheDocument();
    });

    it("searches products using URL parameters", async () => {
        renderProductsPage(
            "/products?search=NVIDIA"
        );

        const cards =
            await screen.findAllByRole("article");

        expect(cards).toHaveLength(1);

        expect(
            within(cards[0]).getByRole("heading", {
                name: "NVIDIA GeForce RTX 5070"
            })
        ).toBeInTheDocument();
    });

    it("filters products by category", async () => {
        renderProductsPage(
            "/products?category=Memory"
        );

        const cards =
            await screen.findAllByRole("article");

        expect(cards).toHaveLength(1);

        expect(
            within(cards[0]).getByRole("heading", {
                name: "Corsair Vengeance 32GB DDR5"
            })
        ).toBeInTheDocument();
    });

    it("filters out unavailable products", async () => {
        renderProductsPage(
            "/products?inStock=true"
        );

        const cards =
            await screen.findAllByRole("article");

        expect(cards).toHaveLength(3);

        expect(
            screen.queryByText("Out of stock")
        ).not.toBeInTheDocument();
    });

    it("sorts products by price", async () => {
        renderProductsPage(
            "/products?sort=price-asc"
        );

        const cards =
            await screen.findAllByRole("article");

        expect(
            within(cards[0]).getByRole("heading", {
                name: "Corsair Vengeance 32GB DDR5"
            })
        ).toBeInTheDocument();
    });

    it("updates sorting through the dropdown", async () => {
        const user = userEvent.setup();

        renderProductsPage();

        await screen.findAllByRole("article");

        const sortDropdown =
            screen.getByLabelText("Sort by:");

        await user.selectOptions(
            sortDropdown,
            "price-desc"
        );

        const cards =
            screen.getAllByRole("article");

        expect(
            within(cards[0]).getByRole("heading", {
                name: "NVIDIA GeForce RTX 5070"
            })
        ).toBeInTheDocument();
    });

    it("combines search and category filtering", async () => {
        renderProductsPage(
            "/products?search=NVIDIA&category=Processors"
        );

        expect(
            await screen.findByText("No Products Found")
        ).toBeInTheDocument();
    });

    it("restores products when search is removed", async () => {
        const user = userEvent.setup();

        renderProductsPage(
            "/products?search=NVIDIA"
        );

        await screen.findAllByRole("article");

        await user.click(
            screen.getByRole("button", {
                name: "Remove search: NVIDIA"
            })
        );

        expect(
            screen.getAllByRole("article")
        ).toHaveLength(4);
    });
});
