"use client"

import { ReactNode, useContext, useEffect, useState, createContext, useCallback } from "react";
import Cookies from 'js-cookie'
import axios, { AxiosError } from "axios";
import toast from "react-hot-toast";

export const user_service = 'http://localhost:5000'
export const chat_service = 'http://localhost:5002'

export interface User{
    _id: string;
    name: string;
    email: string;
}

export interface Chat{
    _id: string;
    users: string[];
    latestMessages?: {
        text: string;
        sender: string;
    };
    latestMessage?: {
        text: string;
        sender: string;
    };
    createdAt: string;
    updatedAt: string;
    unseenCount?: number;
    unCount?: number;
}

export interface Chats{
    _id: string;
    user: User;
    chat: Chat;
}

interface AppContextType{
    user: User | null;
    loading: boolean;
    isAuth: boolean;
    setUser: React.Dispatch<React.SetStateAction<User | null>>;
    setIsAuth: React.Dispatch<React.SetStateAction<boolean>>;
    logoutUser: () => void;
    fetchUsers: () => Promise<void>;
    fetchChats: () => Promise<void>;
    chats: Chats[] | null;
    users: User[] | null;
    setChats: React.Dispatch<React.SetStateAction<Chats[] | null>>;
}

const AppContext = createContext<AppContextType | undefined>(undefined)

interface AppProviderProps {
    children: ReactNode
}

export const AppProvider: React.FC<AppProviderProps> =  ({children})=>{
    const [user, setUser] = useState<User|null>(null)
    const [isAuth, setIsAuth] = useState(true)
    const [loading, setLoading] = useState(true)
    const [chats, setChats] = useState<Chats[] | null>(null)
    const [users, setUsers] = useState<User[] | null>(null)

    const fetchUsers = useCallback(async () => {
        const token = Cookies.get("token")
        try {
            const {data} = await axios.get(`${user_service}/api/v1/users/all`,{
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            setUsers(data.users)
        } catch (error) {
            const err = error as AxiosError<{ message: string }>;
            toast.error(err.response?.data?.message || err.message || "Failed to fetch users");
        }
    }, [])

    const fetchUser = useCallback(async () => {
        try {
            const token = Cookies.get("token")
            if (!token) {
                setLoading(false);
                setIsAuth(false);
                return;
            }
            const {data} = await axios.get(`${user_service}/api/v1/me`,{
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            setUser(data.user)
            setIsAuth(true)
            setLoading(false)
        } catch {
            setIsAuth(false)
            setLoading(false)
        }
    }, [])

    const logoutUser = ()=>{
        Cookies.remove("token")
        setUser(null)
        setIsAuth(false)
        toast.success("Logged out successfully")
    }

    const fetchChats = useCallback(async () => {
        const token = Cookies.get("token")
        try {
            const {data} = await axios.get(`${chat_service}/api/v1/chats`,{
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            setChats(data.chats)
        } catch (error) {
            const err = error as AxiosError<{ message: string }>;
            toast.error(err.response?.data?.message || err.message || "Failed to fetch chats");
        }
    }, [])

    useEffect(()=>{
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchUser()
        fetchUsers() 
        fetchChats()
    },[fetchUser, fetchUsers, fetchChats])

    return <AppContext.Provider value={{user, setUser, isAuth, setIsAuth, loading, logoutUser, fetchUsers, fetchChats, chats, users, setChats}}>
        {children}
    </AppContext.Provider>
}

export const useAppData = (): AppContextType =>{
    const context  = useContext(AppContext)
    if(!context){
        throw new Error("useAppData must be used within AppProvider")
    }
    return context;
}