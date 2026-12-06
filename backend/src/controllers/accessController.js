
export function customerAccess(req, res) {

    return res.status(200).json({
        success: true,
        message: "Customer access granted.",

        data: {
            userId: req.user.id,
            role: req.user.role,
            resource: "CUSTOMER"
        }
    });
}

export function sellerAccess(req, res) {

    return res.status(200).json({
        success: true,
        message: "Seller access granted.",

        data: {
            userId: req.user.id,
            role: req.user.role,
            resource: "SELLER"
        }
    });
}

export function adminAccess(req, res) {

    return res.status(200).json({
        success: true,
        message: "Administrator access granted.",

        data: {
            userId: req.user.id,
            role: req.user.role,
            resource: "ADMIN"
        }
    });
}
