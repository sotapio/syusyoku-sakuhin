import { verifyToken } from '../utils/auth.js';
export const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
    if (!token)
        return res.status(401).json({ error: 'Access denied' });
    try {
        const payload = verifyToken(token);
        req.user = payload;
        next();
    }
    catch (err) {
        res.status(403).json({ error: 'Invalid token' });
    }
};
