
import { useState } from "react";

import {
    Link,
    NavLink,
    useNavigate
} from "react-router-dom";

import {
    Cpu,
    Search,
    UserRound,
    Heart,
    ShoppingCart,
    Menu,
    X
} from "lucide-react";

import "../../styles/Navbar.css";

const categories = [
    { name: "CPUs", value: "Processors" },
    { name: "GPUs", value: "Graphics Cards" },
    { name: "Memory", value: "Memory" },
    { name: "Storage", value: "Storage" },
    { name: "Motherboards", value: "Motherboards" },
    { name: "Power Supplies", value: "Power Supplies" }
];

function Navbar() {
    const [searchQuery, setSearchQuery] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);

    const navigate = useNavigate();

    function handleSearch(event) {
        event.preventDefault();

        const query = searchQuery.trim();

        if (query) {
            navigate(
                `/products?search=${encodeURIComponent(query)}`
            );
        } else {
            navigate("/products");
        }

        setMenuOpen(false);
    }

    return (
        <header className="navbar">

            {/* Main navigation */}
            <div className="navbar-main">

                {/* Website logo */}
                <Link to="/" className="navbar-logo">
                    <Cpu size={32} />

                    <span>
                        Electronics<span className="logo-accent">
                            Hub
                        </span>
                    </span>
                </Link>

                {/* Search bar */}
                <form
                    className="navbar-search"
                    onSubmit={handleSearch}
                    role="search"
                >
                    <input
                        type="search"
                        placeholder="Search electronics..."
                        aria-label="Search electronics"
                        value={searchQuery}
                        onChange={(event) =>
                            setSearchQuery(event.target.value)
                        }
                    />

                    <button
                        type="submit"
                        aria-label="Search"
                    >
                        <Search size={21} />
                    </button>
                </form>

                {/* Account, wishlist and cart */}
                <div className="navbar-actions">

                    <button
                        className="navbar-action"
                        type="button"
                        disabled
                        title="Account coming soon"
                    >
                        <UserRound size={23} />
                        <span>Account</span>
                    </button>

                    <button
                        className="navbar-action"
                        type="button"
                        disabled
                        title="Wishlist coming soon"
                    >
                        <Heart size={23} />
                        <span>Wishlist</span>
                    </button>

                    <button
                        className="navbar-action"
                        type="button"
                        disabled
                        title="Shopping cart coming soon"
                    >
                        <div className="cart-icon">
                            <ShoppingCart size={23} />

                            <span className="cart-count">
                                0
                            </span>
                        </div>

                        <span>Cart</span>
                    </button>

                </div>

                {/* Mobile menu button */}
                <button
                    className="mobile-menu-button"
                    type="button"
                    aria-label={
                        menuOpen ? "Close menu" : "Open menu"
                    }
                    aria-expanded={menuOpen}
                    aria-controls="category-navigation"
                    onClick={() => setMenuOpen(!menuOpen)}
                >
                    {menuOpen ? <X /> : <Menu />}
                </button>

            </div>

            {/* Category navigation */}
            <nav
                id="category-navigation"
                aria-label="Product categories"
                className={`navbar-categories ${
                    menuOpen ? "open" : ""
                }`}
            >
                <div className="navbar-categories-inner">

                    <NavLink
                        to="/"
                        end
                        onClick={() => setMenuOpen(false)}
                    >
                        Home
                    </NavLink>

                    <Link
                        to="/products"
                        onClick={() => setMenuOpen(false)}
                    >
                        All Products
                    </Link>

                    {categories.map((category) => (
                        <Link
                            key={category.value}
                            to={`/products?category=${
                                encodeURIComponent(category.value)
                            }`}
                            onClick={() => setMenuOpen(false)}
                        >
                            {category.name}
                        </Link>
                    ))}

                </div>
            </nav>

        </header>
    );
}

export default Navbar;
