
function normalizeText(value) {
    return String(value ?? "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

// Convert hardware specifications into searchable text
function flattenSpecifications(specifications) {
    if (!specifications) {
        return "";
    }

    if (typeof specifications !== "object") {
        return String(specifications);
    }

    return Object.entries(specifications)
        .map(([key, value]) => {
            if (value && typeof value === "object") {
                return `${key} ${flattenSpecifications(value)}`;
            }

            // Add units to known numerical specifications
            if (typeof value === "number") {
                const field = key.toLowerCase();

                if (field === "vram" || field === "capacity") {
                    return `${key} ${value}GB ${value} GB`;
                }

                if (field === "speed") {
                    return `${key} ${value}MHz ${value} MHz`;
                }

                if (field === "tdp") {
                    return `${key} ${value}W ${value} W`;
                }
            }

            return `${key} ${value ?? ""}`;
        })
        .join(" ");
}

// Search products using multiple keywords
export function searchProducts(products, query) {
    const normalizedQuery = normalizeText(query);

    if (!normalizedQuery) {
        return products;
    }

    const keywords = normalizedQuery.split(/\s+/);

    return products.filter((product) => {
        const searchableText = normalizeText([
            product.name,
            product.brand,
            product.description,
            product.sku,
            product.category?.name,
            flattenSpecifications(product.specifications)
        ].join(" "));

        return keywords.every((keyword) =>
            searchableText.includes(keyword)
        );
    });
}
