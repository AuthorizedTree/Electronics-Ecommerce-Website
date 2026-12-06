
import { Router } from "express";

import authenticate from
    "../middleware/authenticate.js";

import {
    authorize
} from "../middleware/authorize.js";

import {
    ROLES
} from "../config/roles.js";

import {
    customerAccess,
    sellerAccess,
    adminAccess
} from "../controllers/accessController.js";

export function createAccessRouter({
    authenticateRequest = authenticate
} = {}) {

    const router = Router();

    // All authenticated account types
    router.get(
        "/customer",

        authenticateRequest,

        authorize(
            ROLES.CUSTOMER,
            ROLES.SELLER,
            ROLES.ADMIN
        ),

        customerAccess
    );

    // Seller and administrator accounts
    router.get(
        "/seller",

        authenticateRequest,

        authorize(
            ROLES.SELLER,
            ROLES.ADMIN
        ),

        sellerAccess
    );

    // Administrator accounts only
    router.get(
        "/admin",

        authenticateRequest,

        authorize(ROLES.ADMIN),

        adminAccess
    );

    return router;
}

export default createAccessRouter;
