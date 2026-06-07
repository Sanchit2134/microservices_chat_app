import type { Request, Response } from "express";
import { generateToken } from "../config/generateToken.js";
import { publishToQueue } from "../config/rabbitmq.js";
import TryCatch from "../config/TryCatch.js";
import { redisClient } from "../index.js";
import { User, type IUser } from "../models/Users.js";

export interface AuthenticatedRequest extends Request {
    user?: IUser | null;
}

export const loginUser = TryCatch(async(req, res)=>{
    const { email } = req.body;
    if (!email) {
        return res.status(400).json({ message: 'Email is required in the request body.' });
    }
    const rateLimitKey = `otp:ratelimit:${email}`;
    const rateLimit = await redisClient.get(rateLimitKey);
    if(rateLimit){
        res.status(429).json({message: 'Too many requests. Please try again later.'});
        return;
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();  
    const otpKey = `otp:${email}`;
    await redisClient.set(otpKey, otp, {
        EX: 300
    });
    await redisClient.set(rateLimitKey, 'true', {
        EX: 60
    });

    const message = {
        to: email,
        subject: 'Your OTP Code',
        body: `Your OTP code is ${otp}. It will expire in 5 minutes.`
    }
    await publishToQueue("send-otp", message);
    res.status(200).json({message: 'OTP sent to email'})
})

export const verifyUser = TryCatch(async(req,res)=>{
    const {email, otp:enteredOtp} = req.body;
    if(!email || !enteredOtp) {
        return res.status(400).json({ message: 'Email and OTP are required.' });
    }
    const otpKey = `otp:${email}`;
    const storedOtp = await redisClient.get(otpKey);
    if(!storedOtp || storedOtp !== enteredOtp){ 
        return res.status(400).json({ message: 'Invalid or expired OTP.' });
    }
    await redisClient.del(otpKey);
    let user = await User.findOne({email});
    if(!user){
        const name = email.slice(0,8)
        user = await User.create({email, name});
    }
    const token = generateToken(user);
    res.status(200).json({ message: 'User verified successfully', user, token });
 
}) 

export const myProfile = TryCatch(async(req: AuthenticatedRequest, res: Response)=>{
    const user = req.user;
    if(user){
        res.status(200).json({ user });
    } 
})

export const updateName = TryCatch(async(req: AuthenticatedRequest, res: Response)=>{
    const user = await User.findById(req.user?._id);
    if(!user){
        return res.status(404).json({ message: 'User not found' });
    }
    user.name = req.body.name;
    await user.save();
    const token = generateToken(user);
    res.status(200).json({ message: 'Name updated successfully', user, token });
})

export const getUserById = TryCatch(async(req: Request, res: Response)=>{
    const user = await User.findById(req.params.id);
    if(!user){
        return res.status(404).json({ message: 'User not found' });
    }
    return res.status(200).json({ user });
})

export const getAllUsers = TryCatch(async(req: Request, res: Response)=>{
    const users = await User.find();
    if(!users){
        return res.status(404).json({ message: 'No users found' });
    }
    res.status(200).json({ users });
})