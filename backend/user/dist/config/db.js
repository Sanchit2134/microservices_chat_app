import mongoose from "mongoose";
export const connectDB = async () => {
    const url = process.env.MONGO_URI;
    if (!url) {
        console.error("MONGO_URI is not defined in environment variables");
        return;
    }
    try {
        await mongoose.connect(url);
        console.log("Connected to MongoDB");
    }
    catch (error) {
        console.error("Error connecting to MongoDB:", error);
    }
};
//# sourceMappingURL=db.js.map