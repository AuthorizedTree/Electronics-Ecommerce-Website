
import { useParams, Link } from "react-router-dom";

function ProductDetailsPage() {
    const { id } = useParams();

    return (
        <section>
            <h1>Product Details</h1>

            <p>Product ID: {id}</p>

            <Link to="/products">
                Back to Products
            </Link>
        </section>
    );
}

export default ProductDetailsPage;
