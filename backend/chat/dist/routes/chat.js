import { Router } from "express";
import { isAuth } from "../middleware/isAuth.js";
import { createChat, getAllChats, getMessagesByChat, sendMessage } from "../controllers/Chats.js";
import { upload } from "../middleware/multer.js";
const router = Router();
router.post("/chat/new", isAuth, createChat);
router.get('/chat/all', isAuth, getAllChats);
router.get('/chats', isAuth, getAllChats);
router.post('/message', isAuth, upload.single('image'), sendMessage);
router.get('/message/:chatId', isAuth, getMessagesByChat);
router.get('/messages/:chatId', isAuth, getMessagesByChat);
export default router;
//# sourceMappingURL=chat.js.map