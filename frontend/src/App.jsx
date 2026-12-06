import RegisterPage from "./pages/RegisterPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import { Routes, Route } from "react-router-dom";

import ProtectedRoute from "./components/auth/ProtectedRoute.jsx";

import AccountPage from "./pages/AccountPage.jsx";
import AccessDeniedPage from "./pages/AccessDeniedPage.jsx";
import SellerDashboardPage from "./pages/SellerDashboardPage.jsx";
import AdminDashboardPage from "./pages/AdminDashboardPage.jsx";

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


                {/* Public access denied page */}
                <Route
                    path="/access-denied"
                    element={<AccessDeniedPage />}
                />

                {/* Protected account pages */}
                <Route
                    element={
                        <ProtectedRoute
                            allowedRoles={[
                                "CUSTOMER",
                                "SELLER",
                                "ADMIN"
                            ]}
                        />
                    }
                >

                    <Route
                        path="/account"
                        element={<AccountPage />}
                    />

                </Route>

                {/* Seller-protected pages */}
                <Route
                    element={
                        <ProtectedRoute
                            allowedRoles={[
                                "SELLER",
                                "ADMIN"
                            ]}
                        />
                    }
                >

                    <Route
                        path="/seller/dashboard"
                        element={<SellerDashboardPage />}
                    />

                </Route>

                {/* Administrator-protected pages */}
                <Route
                    element={
                        <ProtectedRoute
                            allowedRoles={["ADMIN"]}
                        />
                    }
                >

                    <Route
                        path="/admin/dashboard"
                        element={<AdminDashboardPage />}
                    />

                </Route>


            </Route>
        </Routes>
    );
}

export default App;
