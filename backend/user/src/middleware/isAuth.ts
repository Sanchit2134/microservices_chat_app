import type { Request, Response, NextFunction } from "express";
import type { IUser } from "../models/Users.js";
import jwt, { type JwtPayload } from 'jsonwebtoken';

export interface AuthenticatedRequest extends Request {
    user?: IUser | null;
}
export const isAuth = async(req:AuthenticatedRequest, res:Response, next:NextFunction): Promise<void | Response>=>{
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
        if (typeof secret !== 'string' || secret.length === 0) {
            return res.status(500).json({ message: 'Server configuration error' });
        }
        const decoded = jwt.verify(token, secret) as JwtPayload;
        if(!decoded || !decoded.user){
            return res.status(401).json({ message: 'Invalid token' });
        }
        req.user = decoded.user;
        next();
    } catch (error) {
        res.status(401).json({ message: 'Please Login - Token verification failed' });
    }
}
