import express, { json } from 'express';
import dotenv from 'dotenv';
import amqp from 'amqplib';
import nodemailer from 'nodemailer';
dotenv.config();
const app = express();
export const startSendOtpConsumer = async () => {
    try {
        const hostname = process.env.RABBITMQ_HOST;
        const username = process.env.RABBITMQ_USERNAME;
        const password = process.env.RABBITMQ_PASSWORD;
        if (!hostname || !username || !password) {
            throw new Error('Missing RabbitMQ environment variables');
        }
        const connection = await amqp.connect({
            protocol: 'amqp',
            hostname,
            port: 5672,
            username,
            password,
        });
        const channel = await connection.createChannel();
        const queueName = 'send-otp';
        await channel.assertQueue(queueName, { durable: true });
        console.log("👌 mail service is running");
        channel.consume(queueName, async (msg) => {
            if (msg) {
                try {
                    const { to, subject, body } = JSON.parse(msg.content.toString());
                    const transporter = nodemailer.createTransport({
                        host: "smtp.gmail.com",
                        port: 465,
                        auth: {
                            user: process.env.USER,
                            pass: process.env.PASSWORD,
                        }
                    });
                    await transporter.sendMail({
                        from: "Chat App",
                        to,
                        subject,
                        text: body
                    });
                    console.log(`OTP email sent to ${to}`);
                    channel.ack(msg);
                }
                catch (error) {
                    console.error('Error sending OTP email:', error);
                }
            }
        });
    }
    catch (error) {
        console.error('Error connecting to RabbitMQ:', error);
    }
};
app.listen(process.env.PORT, () => {
    console.log(`Mail service is running on port ${process.env.PORT}`);
});
//# sourceMappingURL=consumer.js.map