import express from "express";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import cors from "cors";
import { app, server } from "./config/socket.js";

dotenv.config();
connectDB();

const port = process.env.PORT;
app.use(express.json());
app.use(cors());
server.listen(port,()=>{
    console.log(`Chat service is running on port ${port}`); 
})  