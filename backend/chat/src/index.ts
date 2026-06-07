import express from "express";
import type { Request, Response, NextFunction } from "express";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import cors from "cors";
import { app, server } from "./config/socket.js";
import chatRoutes from "./routes/chat.js";
import multer from "multer";

dotenv.config();
connectDB();

const port = process.env.PORT;
app.use(express.json());
app.use(cors());
app.use("/api/v1", chatRoutes);

// Custom error handling middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({ message: `Upload error: ${err.message}` });
    }
    if (err) {
        return res.status(err.status || 500).json({ message: err.message || "Internal server error" });
    }
    next();
});

server.listen(port,()=>{
    console.log(`Chat service is running on port ${port}`); 
})  