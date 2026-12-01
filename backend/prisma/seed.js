
import prisma from "../src/config/database.js";

async function main() {
    const categories = [
        {
            name: "Processors",
            description: "Desktop CPUs"
        },
        {
            name: "Graphics Cards",
            description: "Dedicated graphics processors"
        },
        {
            name: "Memory",
            description: "Desktop and laptop RAM"
        },
        {
            name: "Storage",
            description: "SSDs and hard drives"
        },
        {
            name: "Motherboards",
            description: "Desktop motherboards"
        },
        {
            name: "Power Supplies",
            description: "Computer power supplies"
        }
    ];

    for (const category of categories) {
        await prisma.category.upsert({
            where: { name: category.name },
            update: category,
            create: category
        });
    }

    const products = [
        {
            name: "AMD Ryzen 7 9800X3D",
            brand: "AMD",
            sku: "CPU-AMD-9800X3D",
            description: "High-performance gaming processor",
            price: 479.99,
            stock: 25,
            category: "Processors",
            specifications: {
                socket: "AM5",
                cores: 8,
                threads: 16,
                tdp: 120
            }
        },
        {
            name: "NVIDIA GeForce RTX 5070",
            brand: "NVIDIA",
            sku: "GPU-NVIDIA-5070",
            description: "Blackwell gaming graphics card",
            price: 549.99,
            stock: 15,
            category: "Graphics Cards",
            specifications: {
                vram: 12,
                memoryType: "GDDR7",
                interface: "PCIe 5.0",
                tdp: 250
            }
        },
        {
            name: "Corsair Vengeance 32GB DDR5",
            brand: "Corsair",
            sku: "RAM-CORSAIR-32GB",
            description: "32GB desktop memory kit",
            price: 109.99,
            stock: 50,
            category: "Memory",
            specifications: {
                capacity: 32,
                memoryType: "DDR5",
                speed: 6000,
                modules: 2,
                formFactor: "DIMM"
            }
        },
        {
            name: "Samsung 990 PRO 2TB",
            brand: "Samsung",
            sku: "SSD-SAMSUNG-990PRO-2TB",
            description: "High-performance NVMe SSD",
            price: 169.99,
            stock: 40,
            category: "Storage",
            specifications: {
                capacity: 2000,
                interface: "PCIe 4.0",
                formFactor: "M.2 2280"
            }
        }
    ];

    for (const product of products) {
        const { category, ...data } = product;

        const categoryRecord =
            await prisma.category.findUniqueOrThrow({
                where: { name: category }
            });

        const productData = {
            ...data,
            categoryId: categoryRecord.id
        };

        await prisma.product.upsert({
            where: { sku: product.sku },
            update: productData,
            create: productData
        });
    }

    console.log("Database seeding completed successfully.");
}

main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
