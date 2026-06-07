import jwt, {} from 'jsonwebtoken';
export const isAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'Please Login - No auth header' });
        }
        const token = authHeader.split(' ')[1];
        if (!token) {
            return res.status(401).json({ message: 'Please Login - Token missing' });
        }
        const secret = process.env.JWT_SECRET_KEY;
        if (!secret) {
            // Missing env var is a server misconfiguration, not an auth failure.
            return res.status(500).json({ message: 'Server misconfigured: JWT_SECRET_KEY is missing' });
        }
        const decodedValue = jwt.verify(token, secret);
        if (!decodedValue || !decodedValue.user) {
            return res.status(401).json({ message: 'Invalid token' });
        }
        req.user = decodedValue.user;
        next();
    }
    catch (error) {
        res.status(401).json({ message: 'Please Login - Token verification failed' });
    }
};
//# sourceMappingURL=isAuth.js.map