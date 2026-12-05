import { useEffect, useState } from "react";

import ProductGrid from "../components/products/ProductGrid";

import { getAllProducts } from "../services/productService";

import { Link } from "react-router-dom";

import {
    Cpu,
    Gpu,
    MemoryStick,
    HardDrive,
    CircuitBoard,
    Zap,
    ArrowRight,
    Sparkles,
    Truck,
    ShieldCheck,
    Headphones,
    CheckCircle
} from "lucide-react";

import "../styles/HomePage.css";

const categories = [
    {
        name: "Processors",
        description: "High-performance CPUs",
        icon: Cpu
    },
    {
        name: "Graphics Cards",
        description: "Gaming and AI graphics",
        icon: Gpu
    },
    {
        name: "Memory",
        description: "DDR4 and DDR5 RAM",
        icon: MemoryStick
    },
    {
        name: "Storage",
        description: "SSDs and hard drives",
        icon: HardDrive
    },
    {
        name: "Motherboards",
        description: "Build your foundation",
        icon: CircuitBoard
    },
    {
        name: "Power Supplies",
        description: "Reliable system power",
        icon: Zap
    }
];




const benefits = [
    {
        title: "Fast Shipping",
        description: "Convenient delivery options",
        icon: Truck
    },
    {
        title: "Secure Payments",
        description: "Protected checkout experience",
        icon: ShieldCheck
    },
    {
        title: "Customer Support",
        description: "Help with your hardware needs",
        icon: Headphones
    }
];


function HomePage() {
    const [featuredProducts, setFeaturedProducts] =
        useState([]);

    const [productsLoading, setProductsLoading] =
        useState(true);

    const [productsError, setProductsError] =
        useState(null);

    useEffect(() => {
        let active = true;

        async function fetchFeaturedProducts() {
            try {
                const products = await getAllProducts();

                if (active) {
                    setFeaturedProducts(products.slice(0, 4));
                }
            } catch (error) {
                if (active) {
                    setProductsError(
                        error.response?.data?.message ||
                        "Unable to load featured products."
                    );
                }
            } finally {
                if (active) {
                    setProductsLoading(false);
                }
            }
        }

        fetchFeaturedProducts();

        return () => {
            active = false;
        };
    }, []);

    return (

        <div className="homepage">

            {/* Hero section */}
            <section className="hero-section">

                <div className="hero-content">

                    <span className="hero-label">
                        NEXT-GENERATION HARDWARE
                    </span>

                    <h1>
                        Build Beyond
                        <span> Limits.</span>
                    </h1>

                    <p>
                        Discover powerful computer components
                        for gaming, productivity, professional
                        workstations and AI computing.
                    </p>

                    <Link
                        to="/products"
                        className="hero-button"
                    >
                        Shop Hardware
                        <ArrowRight size={20} />
                    </Link>

                </div>

                <div className="hero-visual">
                    <Cpu size={200} strokeWidth={0.8} />
                </div>

            </section>

            {/* Hardware categories */}
            <section className="home-section">

                <div className="section-heading">
                    <div>
                        <h2>Shop by Category</h2>
                        <p>
                            Find the right components for your build.
                        </p>
                    </div>
                </div>

                <div className="category-grid">

                    {categories.map((category) => {
                        const Icon = category.icon;

                        return (
                            <Link
                                key={category.name}
                                to={`/products?category=${
                                    encodeURIComponent(category.name)
                                }`}
                                className="category-card"
                            >
                                <div className="category-icon">
                                    <Icon size={36} />
                                </div>

                                <h3>{category.name}</h3>

                                <p>{category.description}</p>

                                <ArrowRight
                                    size={18}
                                    className="category-arrow"
                                />
                            </Link>
                        );
                    })}

                </div>

            </section>

            {/* Featured products */}
            <section className="home-section">

                <div className="section-heading">

                    <div>
                        <h2>Featured Products</h2>
                        <p>
                            Explore our featured computer hardware.
                        </p>
                    </div>

                    <Link
                        to="/products"
                        className="view-all-link"
                    >
                        View All
                        <ArrowRight size={18} />
                    </Link>

                </div>

                <div className="featured-grid">

                    {productsLoading ? (
                        <p role="status">
                            Loading featured products...
                        </p>
                    ) : productsError ? (
                        <p role="alert">
                            {productsError}
                        </p>
                    ) : (
                        <ProductGrid products={featuredProducts} />
                    )}

                </div>

            </section>

            {/* Future AI PC builder */}
            <section className="ai-section">

                <div className="ai-content">

                    <span className="ai-label">
                        <Sparkles size={18} />
                        AI-POWERED SHOPPING
                    </span>

                    <h2>Build Smarter with AI</h2>

                    <p>
                        Our intelligent shopping agents will
                        help you discover compatible hardware,
                        compare products and create custom PC
                        configurations within your budget.
                    </p>

                    <div className="ai-features">

                        <span>
                            <CheckCircle size={18} />
                            Hardware recommendations
                        </span>

                        <span>
                            <CheckCircle size={18} />
                            Compatibility validation
                        </span>

                        <span>
                            <CheckCircle size={18} />
                            Budget optimization
                        </span>

                    </div>

                    <button
                        type="button"
                        className="ai-button"
                        disabled
                    >
                        <Sparkles size={18} />
                        AI PC Builder — Coming Soon
                    </button>

                </div>

                <div className="ai-visual">
                    <Sparkles size={140} strokeWidth={0.8} />
                </div>

            </section>

            {/* Store benefits */}
            <section className="benefits-grid">

                {benefits.map((benefit) => {
                    const Icon = benefit.icon;

                    return (
                        <div
                            key={benefit.title}
                            className="benefit-card"
                        >
                            <Icon size={32} />

                            <div>
                                <h3>{benefit.title}</h3>
                                <p>{benefit.description}</p>
                                <small>Planned feature</small>
                            </div>
                        </div>
                    );
                })}

            </section>

        </div>
    );
}

export default HomePage;
