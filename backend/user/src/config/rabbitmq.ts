import amqp from 'amqplib';
let channel: amqp.Channel;

export const connectRabbitMQ = async () => {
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
        channel = await connection.createChannel();
        console.log('Connected to RabbitMQ');   
    } 
        catch (error) {
        console.error('Error connecting to RabbitMQ:', error);
    }
}

export const publishToQueue = async (queueName: string, message: any) => {
    if (!channel) {
        console.error('RabbitMQ channel is not initialized');
        return;
    }
    await channel.assertQueue(queueName, { durable: true });
    channel.sendToQueue(queueName, Buffer.from(JSON.stringify(message)), { persistent: true });
}