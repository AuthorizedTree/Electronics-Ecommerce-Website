
export const mockProducts = [
    {
        id: 1,
        name: "AMD Ryzen 7 9800X3D",
        brand: "AMD",
        description: "High-performance gaming processor",
        sku: "CPU-AMD-9800X3D",
        price: "479.99",
        stock: 25,
        imageUrl: null,
        categoryId: 1,

        category: {
            id: 1,
            name: "Processors"
        },

        specifications: {
            socket: "AM5",
            cores: 8,
            threads: 16
        }
    },
    {
        id: 2,
        name: "NVIDIA GeForce RTX 5070",
        brand: "NVIDIA",
        description: "Blackwell graphics card",
        sku: "GPU-NVIDIA-5070",
        price: "549.99",
        stock: 15,
        imageUrl: null,
        categoryId: 2,

        category: {
            id: 2,
            name: "Graphics Cards"
        },

        specifications: {
            vram: 12,
            memoryType: "GDDR7"
        }
    },
    {
        id: 3,
        name: "Corsair Vengeance 32GB DDR5",
        brand: "Corsair",
        description: "High-speed desktop memory",
        sku: "RAM-CORSAIR-32GB",
        price: "109.99",
        stock: 50,
        imageUrl: null,
        categoryId: 3,

        category: {
            id: 3,
            name: "Memory"
        },

        specifications: {
            capacity: 32,
            memoryType: "DDR5",
            speed: 6000
        }
    },
    {
        id: 4,
        name: "Samsung 990 PRO 2TB",
        brand: "Samsung",
        description: "High-performance NVMe SSD",
        sku: "SSD-SAMSUNG-990",
        price: "169.99",
        stock: 0,
        imageUrl: null,
        categoryId: 4,

        category: {
            id: 4,
            name: "Storage"
        },

        specifications: {
            capacity: "2TB",
            interface: "PCIe 4.0"
        }
    }
];

export const mockCategories = [
    {
        id: 1,
        name: "Processors",
        _count: { products: 1 }
    },
    {
        id: 2,
        name: "Graphics Cards",
        _count: { products: 1 }
    },
    {
        id: 3,
        name: "Memory",
        _count: { products: 1 }
    },
    {
        id: 4,
        name: "Storage",
        _count: { products: 1 }
    },
    {
        id: 5,
        name: "Motherboards",
        _count: { products: 0 }
    },
    {
        id: 6,
        name: "Power Supplies",
        _count: { products: 0 }
    }
];
