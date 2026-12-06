import RegisterPage from "./pages/RegisterPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import { Routes, Route } from "react-router-dom";

import Layout from "./components/layout/Layout";

import HomePage from "./pages/HomePage";
import ProductsPage from "./pages/ProductsPage";
import ProductDetailsPage from "./pages/ProductDetailsPage";
import NotFoundPage from "./pages/NotFoundPage";

import "./App.css";

function App() {
    return (
        <Routes>
            <Route path="/" element={<Layout />}>

                <Route
                    index
                    element={<HomePage />}
                />

                <Route
                    path="products"
                    element={<ProductsPage />}
                />

                <Route
                    path="products/:id"
                    element={<ProductDetailsPage />}
                />

                <Route
                    path="*"
                    element={<NotFoundPage />}
                />

                <Route 
                    path="/register" 
                    element={<RegisterPage />} 
                />

                <Route
                    path="/login"
                    element={<LoginPage />}
                />

            </Route>
        </Routes>
    );
}

export default App;
