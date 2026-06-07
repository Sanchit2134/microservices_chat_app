import axios from "axios";
import TryCatch from "../config/TryCatch.js";
import type { AuthenticatedRequest } from "../middleware/isAuth.js";
import type { Response } from "express";
import { Chat } from "../models/Chats.js";
import { Message } from "../models/Messages.js";

export const createChat = async(req:AuthenticatedRequest, res:Response)=>{
    const userId = req.user?._id;
    if(!userId){
        return res.status(401).json({message: "Unauthorized"});
    }

    const { otheruserId } = req.body as { otheruserId?: string };
    if(!otheruserId){
        return res.status(400).json({message: 'Other user ID is required'});
    }
    const existingChat = await Chat.findOne({users: {$all: [userId, otheruserId], $size: 2}});
    if(existingChat){
        return  res.status(200).json({message: 'Chat already exists', chat: existingChat._id});
    }
    const newChat = await Chat.create({users: [userId, otheruserId]});
    return res.status(201).json({message: 'Chat created successfully', chatId: newChat._id});
}

export const getAllChats = TryCatch(async(req:AuthenticatedRequest, res:Response)=>{
    const userId = req.user?._id;
    if(!userId){
        return res.status(400).json({message: 'User ID is required'});
    }
    const chats = await Chat.find({users: userId}).sort({updatedAt: -1});
    const chatWithUserData = await Promise.all(chats.map(async(chat)=>{
        const otherUserId = chat.users.find((id)=> id !== userId);
        if(!otherUserId){
            return null;
        }
        const unSeenCount = await Message.countDocuments({
            // `Message.chatId` is typed as `string` in `backend/chat/src/models/Messages.ts`,
            // but `chat._id` is an ObjectId coming from the `Chat` model.
            chatId: chat._id.toString(),
            sender: {$ne: userId.toString()},
            seen: false
        })
        try {
            const {data} = await axios.get(`${process.env.USER_SERVICE}/api/v1/user/${otherUserId}`)
            return {
                user: {id: otherUserId, name: 'Unknown'},
                chat: {
                    ...chat.toObject(),
                    latestMessage: chat.latestMessage || null,
                    unSeenCount
                }
            }
        } catch (error) {
            console.log('error')
        }
    }));
    return res.status(200).json({chats: chatWithUserData });
});

export const sendMessage = TryCatch(async(req:AuthenticatedRequest, res:Response)=>{
    const senderId = req.user?._id;
    if(!senderId){
        return res.status(401).json({message: 'Unauthorized'});
    }

    const { chatId, text } = req.body as { chatId?: string; text?: string };
    const imageFile = (req as any).file as { path: string; filename: string } | undefined;
    if(!chatId){
        return res.status(400).json({message: 'ChatId Required'});
    }
    if(!text && !imageFile){
        return res.status(400).json({message: 'Text or Image is required'});
    }
    const chat = await Chat.findById(chatId);
    if(!chat){
        return res.status(404).json({message: 'Chat not found'});
    }
    const isUserInChat = chat.users.some((id)=> id.toString() === senderId.toString());
    if(!isUserInChat){
        return res.status(403).json({message: 'You are not a member of this chat'});
    }
    const otherUserId = chat.users.find((id)=> id.toString() !== senderId.toString());
    if(!otherUserId){
        return res.status(401).json({message: 'Invalid chat participants'});
    }
    //socket setup
    let messageData: any = {
        chatId: chatId,
        sender: senderId,
        seen: false,
        seenAt: undefined
    }
    if(imageFile){
        messageData.image = {
            url: imageFile.path,
            publicId: imageFile.filename
        };
        messageData.messageType = "image";
        messageData.text = text || '';
    }
    else{
        messageData.text = text;
        messageData.messageType = "text";
    }
    const message = new Message(messageData);
    const savedMessage = await message.save();
    const latestMessageText = imageFile ? 'Sent an image' : text;
    await Chat.findByIdAndUpdate(chatId,{
        latestMessage: {
            text: latestMessageText,
            sender: senderId,
        },
        updatedAt: new Date()
    },{
        new: true
    }
)
//emit to sockets

res.status(201).json({message: savedMessage, sender: senderId});
})

export const getMessagesByChat = TryCatch(async(req:AuthenticatedRequest, res:Response)=>{
    const userId = req.user?._id;
    const {chatId} = req.params;
     if(!userId){
        return res.status(400).json({message: 'UnAuthorized'});
    }
    if(!chatId){
        return res.status(400).json({message: 'ChatId is required'});
    }

    const chat = await Chat.findById(chatId);
    if(!chat){
        return res.status(404).json({message: 'Chat not found'});
    }
    const isUserInChat = chat.users.some((id)=> id.toString() === userId.toString());
    if(!isUserInChat){
        return res.status(403).json({message: 'You are not a member of this chat'});
    }

    await Message.updateMany({
        chatId: chatId,
        sender: {$ne: userId},
        seen: false
    }, {
        seen: true,
        seenAt: new Date()
    })
    const messages = await Message.find({chatId: chatId}).sort({createdAt: 1});
    const otherUserId = chat.users.find((id)=> id.toString() !== userId.toString());
    try{
        if(!otherUserId){
            return res.status(404).json({message: 'Other user not found'});
        }
        const {data} = await axios.get(`${process.env.USER_SERVICE}/api/v1/user/${otherUserId}`)
        return res.status(200).json({
            messages,
            user: data
        })
    }
    catch(error){
        console.log(error)
        return res.status(500).json({message: "Failed to fetch other user"});
    }
})