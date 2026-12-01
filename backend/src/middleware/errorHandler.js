
export default function errorHandler(error, req, res, next) {
    // Log the error on the backend
    console.error(error);

    // Check whether a response has already been sent
    if (res.headersSent) {
        return next(error);
    }

    // Return a standardized error response
    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
}
