import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();
const secretKey = process.env.JWT_SECRET_KEY;
export const generateToken = (user) => {
    return jwt.sign({ user }, secretKey, { expiresIn: '1d' });
};
//# sourceMappingURL=generateToken.js.map