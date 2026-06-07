import express from 'express';
import { getAllUsers, getUserById, loginUser, myProfile, updateName, verifyUser } from '../controllers/users.js';
import { isAuth } from '../middleware/isAuth.js';
const router = express.Router();
router.post("/login", loginUser);
router.post("/verify", verifyUser);
router.get("/me", isAuth, myProfile);
router.get("/user/all", isAuth, getAllUsers);
router.get("/users/all", isAuth, getAllUsers);
router.get("/user/:id", isAuth, getUserById);
router.post("/update/user", isAuth, updateName);
export default router;
//# sourceMappingURL=user.js.map