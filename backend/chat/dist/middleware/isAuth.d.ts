import type { Request, NextFunction, Response } from "express";
interface IUser {
    _id: string;
    name: string;
    email: string;
}
export interface AuthenticatedRequest extends Request {
    user?: IUser | null;
}
export declare const isAuth: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void | Response>;
export {};
//# sourceMappingURL=isAuth.d.ts.map