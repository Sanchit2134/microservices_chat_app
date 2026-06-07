import type { Request, NextFunction, Response } from "express";
import jwt, { type JwtPayload } from 'jsonwebtoken';

// Shape of `req.user` injected by the auth middleware.
// Keep this as a plain object type (not a Mongoose `Document`) to avoid `_id` type mismatch.
interface IUser{
    _id: string,
    name: string,
    email: string,
}

export interface AuthenticatedRequest extends Request{
    // `user` is injected by auth middleware; keep it optional for type compatibility
    // with plain Express `Request` handlers (e.g. wrappers like `TryCatch`).
    user?: IUser | null;
}

export const isAuth = async(req:AuthenticatedRequest, res:Response, next:NextFunction): Promise<void | Response>=>{
    try {
        const authHeader = req.headers.authorization;
        if(!authHeader || !authHeader.startsWith('Bearer ')){
            return res.status(401).json({message: 'Please Login - No auth header'});
        }
        const token = authHeader.split(' ')[1];
        if(!token){
            return res.status(401).json({message: 'Please Login - Token missing'});
        }
        const secret = process.env.JWT_SECRET_KEY;
        if (!secret) {
            // Missing env var is a server misconfiguration, not an auth failure.
            return res.status(500).json({ message: 'Server misconfigured: JWT_SECRET_KEY is missing' });
        }

        const decodedValue = jwt.verify(token, secret) as JwtPayload & { user?: IUser | null };
        if(!decodedValue || !decodedValue.user){
            return res.status(401).json({message: 'Invalid token'});
        }
        req.user = decodedValue.user;
        next();
    } catch (error) {
        res.status(401).json({ message: 'Please Login - Token verification failed' });
    }
}