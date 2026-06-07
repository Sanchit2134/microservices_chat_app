import mongoose, { Schema, Document } from "mongoose";
const schema = new Schema({
    chatId: { type: String, ref: 'Chat', required: true },
    sender: { type: String, required: true },
    text: { type: String },
    image: { url: String, publicId: String },
    messageType: { type: String, enum: ['text', 'image'], default: 'text' },
    seen: { type: Boolean, default: false },
    seenAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
});
export const Message = mongoose.model("Message", schema);
//# sourceMappingURL=Messages.js.map