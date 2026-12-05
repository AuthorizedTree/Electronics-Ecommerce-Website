import { Link } from "react-router-dom";

import {
    Cpu,
    Mail,
    ShieldCheck
} from "lucide-react";

import { FaGithub } from "react-icons/fa";

import "../../styles/Footer.css";

const categories = [
    "Processors",
    "Graphics Cards",
    "Memory",
    "Storage",
    "Motherboards",
    "Power Supplies"
];

const customerService = [
    "Contact Us",
    "Shipping Information",
    "Returns & Refunds",
    "Frequently Asked Questions"
];

const company = [
    "About Us",
    "Privacy Policy",
    "Terms of Service",
    "AI Shopping Assistant"
];

function Footer() {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="footer">

            <div className="footer-container">

                <div className="footer-grid">

                    {/* Website branding */}
                    <div className="footer-brand">

                        <Link to="/" className="footer-logo">
                            <Cpu size={30} />

                            <span>
                                Electronics
                                <span className="footer-logo-accent">
                                    Hub
                                </span>
                            </span>
                        </Link>

                        <p>
                            Your destination for high-performance
                            computer hardware and AI-powered
                            shopping.
                        </p>

                        <div className="footer-socials">

                            <a
                                href="https://github.com/AuthorizedTree/Electronics-Ecommerce-Website"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="GitHub repository"
                            >
                                <FaGithub size={22} />
                            </a>

                            <span
                                className="footer-disabled"
                                title="Contact information coming soon"
                            >
                                <Mail size={22} />
                            </span>

                        </div>

                    </div>

                    {/* Product categories */}
                    <div className="footer-column">

                        <h3>Shop by Category</h3>

                        <ul>
                            {categories.map((category) => (
                                <li key={category}>
                                    <Link
                                        to={`/products?category=${
                                            encodeURIComponent(category)
                                        }`}
                                    >
                                        {category}
                                    </Link>
                                </li>
                            ))}
                        </ul>

                    </div>

                    {/* Customer service */}
                    <div className="footer-column">

                        <h3>Customer Service</h3>

                        <ul>
                            {customerService.map((item) => (
                                <li key={item}>
                                    <span
                                        className="footer-disabled"
                                        title="Coming soon"
                                    >
                                        {item}
                                    </span>
                                </li>
                            ))}
                        </ul>

                    </div>

                    {/* Company information */}
                    <div className="footer-column">

                        <h3>Company</h3>

                        <ul>
                            {company.map((item) => (
                                <li key={item}>
                                    <span
                                        className="footer-disabled"
                                        title="Coming soon"
                                    >
                                        {item}
                                    </span>
                                </li>
                            ))}
                        </ul>

                    </div>

                </div>

                {/* Bottom footer */}
                <div className="footer-bottom">

                    <p>
                        &copy; {currentYear} ElectronicsHub.
                        All rights reserved.
                    </p>

                    <div className="footer-security">
                        <ShieldCheck size={18} />
                        <span>Secure shopping — coming soon</span>
                    </div>

                </div>

            </div>

        </footer>
    );
}

export default Footer;
