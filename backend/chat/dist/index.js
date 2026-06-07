import express from "express";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import cors from "cors";
dotenv.config();
connectDB();
const port = process.env.PORT;
const app = express();
app.use(express.json());
app.use(cors());
app.listen(port, () => {
    console.log(`Chat service is running on port ${port}`);
});
//# sourceMappingURL=index.js.map