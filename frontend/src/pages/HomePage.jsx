
import { Link } from "react-router-dom";

function HomePage() {
    return (
        <section>
            <h1>Electronics E-Commerce</h1>

            <p>
                AI-Powered Computer Hardware Marketplace
            </p>

            <Link to="/products">
                Browse Products
            </Link>
        </section>
    );
}

export default HomePage;
