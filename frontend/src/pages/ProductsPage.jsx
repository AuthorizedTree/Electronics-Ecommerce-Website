
import { Link } from "react-router-dom";

function ProductsPage() {
    return (
        <section>
            <h1>Electronics Products</h1>

            <p>Browse our computer hardware catalog.</p>

            <Link to="/products/1">
                View Sample Product
            </Link>

            <p>
                <Link to="/">Return to Home</Link>
            </p>
        </section>
    );
}

export default ProductsPage;
