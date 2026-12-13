const adminMiddleware = (req, res, next) => {
    const adminSecret = req.headers["x-admin-secret"];

    if (!process.env.ADMIN_SECRET) {
        return res.status(500).json({
            success: false,
            message: "Admin authentication is not configured"
        });
    }

    if (!adminSecret || adminSecret !== process.env.ADMIN_SECRET) {
        return res.status(403).json({
            success: false,
            message: "Access denied: Admin only"
        });
    }

    next();
};

export default adminMiddleware;