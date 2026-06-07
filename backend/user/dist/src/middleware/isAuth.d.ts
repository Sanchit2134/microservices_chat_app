import type { Request, Response, NextFunction } from "express";
import type { IUser } from "../models/Users.js";
export interface AuthenticatedRequest extends Request {
    user?: IUser | null;
}
export declare const isAuth: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void | Response>;
//# sourceMappingURL=isAuth.d.ts.map