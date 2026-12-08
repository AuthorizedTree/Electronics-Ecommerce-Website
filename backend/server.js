import {
    getSessionCleanupConfig
} from "./src/config/sessionCleanup.js";

import {
    createSessionCleanupJob
} from "./src/jobs/sessionCleanupJob.js";

import {
    createGracefulShutdown
} from "./src/utils/gracefulShutdown.js";

import {
    getCsrfConfig
} from "./src/config/csrf.js";

import {
    createCsrfProtection
} from "./src/middleware/csrfProtection.js";

import cookieParser from "cookie-parser";
import {
    createSecurityHeaders
} from "./src/middleware/securityHeaders.js";
import sessionRoutes from "./src/routes/sessionRoutes.js";

import {
    getAuthConfig
} from "./src/config/auth.js";

import express from "express";
import cors from "cors";
import dotenv from "dotenv";

// Database connection
import prisma from "./src/config/database.js";

// API routes
import productRoutes from "./src/routes/productRoutes.js";
import categoryRoutes from "./src/routes/categoryRoutes.js";
import createAuthRouter from "./src/routes/authRoutes.js";
import createAccessRouter from "./src/routes/accessRoutes.js";
import createUserRouter from "./src/routes/userRoutes.js";

// Middleware
import errorHandler from "./src/middleware/errorHandler.js";

dotenv.config();

getAuthConfig();

const csrfConfig =
    getCsrfConfig();

const sessionCleanupConfig =
    getSessionCleanupConfig();

const app = express();

app.disable("x-powered-by");

const PORT = process.env.PORT || 5000;

const sessionCleanupJob =
    createSessionCleanupJob({

        config: sessionCleanupConfig

    });

// ==============================
// Middleware
// ==============================

// Security headers
app.use(createSecurityHeaders());

// Cross-origin requests
app.use(cors({

    origin: csrfConfig.trustedOrigin,

    credentials: true,

    methods: [
        "GET",
        "HEAD",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        csrfConfig.headerName
    ],

    exposedHeaders: [
        "Retry-After",
        "RateLimit",
        "RateLimit-Policy"
    ]

}));

// Centralized CSRF protection
app.use(
    "/api",
    createCsrfProtection({
        config: csrfConfig
    })
);

// Request body parsing
app.use(express.json({
    limit: "100kb"
}));

// Authentication cookie parsing
app.use(cookieParser());

// ==============================
// Root endpoint
// ==============================

app.get("/", (req, res) => {
    res.send("Electronics E-Commerce Backend");
});

// ==============================
// Health check endpoint
// ==============================

app.get("/api/health", async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;

        res.status(200).json({
            status: "success",
            message: "Backend is operational",
            database: "Connected"
        });
    } catch (error) {
        console.error(error);

        res.status(503).json({
            status: "error",
            message: "Database connection failed",
            database: "Disconnected"
        });
    }
});

// ==============================
// API routes
// ==============================

app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/auth", sessionRoutes);

app.use("/api/auth", createAuthRouter());
app.use("/api/access", createAccessRouter());
app.use("/api/users", createUserRouter());

// ==============================
// Error-handling middleware
// ==============================

app.use(errorHandler);

// ==============================
// Start Express server
// ==============================

const server = app.listen(PORT, () => {

    console.log(
        `Backend running at http://localhost:${PORT}`
    );

    if (!applicationShutdown.isShuttingDown()) {

        sessionCleanupJob.start();
    }
});


// ==============================
// Graceful shutdown
// ==============================

const applicationShutdown =
    createGracefulShutdown({

        server,

        cleanupJob: sessionCleanupJob,

        db: prisma

    });


// Handle Ctrl + C.
process.on("SIGINT", () => {

    void applicationShutdown.shutdown(
        "SIGINT"
    );
});


// Handle termination requests.
process.on("SIGTERM", () => {

    void applicationShutdown.shutdown(
        "SIGTERM"
    );
});


// Handle HTTP server startup/runtime errors.
server.on("error", () => {

    console.error(
        "[Server] HTTP server encountered an error."
    );

    void applicationShutdown.shutdown(
        "SERVER_ERROR"
    ).then(() => {

        process.exitCode = 1;
    });
});

