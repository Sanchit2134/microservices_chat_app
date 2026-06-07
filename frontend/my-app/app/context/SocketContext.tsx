"use client"

import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { chat_service, useAppData } from "./AppContext";

interface ProvideProps {
    children: ReactNode
}

interface SocketContextType {
    socket: Socket | null;
    onlineUsers: string[];
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider = ({ children }: ProvideProps) => {
    const [socket, setSocket] = useState<Socket | null>(null)
    const { user } = useAppData();
    const [onlineUsers, setOnlineUsers] = useState<string[]>([])

    useEffect(() => {
        if (!user?._id) return
        const newSocket = io(chat_service, {
            query: {
                userId: user._id
            }
        })
        setSocket(newSocket)
        newSocket.on('getOnlineUser', (users: string[]) => {
            setOnlineUsers(users)
        })
        return () => {
            newSocket.disconnect()
        }
    }, [user?._id])

    return (
        <SocketContext.Provider value={{ socket, onlineUsers }}>
            {children}
        </SocketContext.Provider>
    );
}

export const SocketData = () => {
    const context = useContext(SocketContext);
    if (!context) {
        throw new Error("SocketData must be used within a SocketProvider");
    }
    return context;
}