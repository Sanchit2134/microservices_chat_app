import express from 'express';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { createClient } from 'redis';
import { connectRabbitMQ } from './config/rabbitmq.js';
import userRoutes from './routes/user.js';
import verifyRoutes from './routes/user.js';
import cors from 'cors';
dotenv.config();
export const redisClient = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379'
});
redisClient.on('error', (err) => console.error('Redis Client Error:', err));
redisClient.connect().then(() => console.log('connect to redis')).catch((err) => console.error('failed to connect to redis', err));
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use("/api/v1", userRoutes);
app.use("/api/v1", verifyRoutes);
const port = process.env.PORT || 3000;
connectDB();
connectRabbitMQ();
app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
//# sourceMappingURL=index.js.map