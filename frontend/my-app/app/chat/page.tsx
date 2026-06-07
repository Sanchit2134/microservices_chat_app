"use client"

import { redirect, useRouter } from "next/navigation"
import { chat_service, useAppData, User } from "../context/AppContext"
import React, { useEffect, useState, useCallback } from "react"
import Loading from "../components/Loading"
import ChatSidebar from "../components/ChatSidebar"
import Cookies from 'js-cookie'
import axios, { AxiosError } from "axios"
import toast from "react-hot-toast"
import ChatHeader from "../components/ChatHeader"
import ChatMessages from "../components/ChatMessages"
import MessageInput from "../components/MessageInput"
import { SocketData } from "../context/SocketContext"

export interface Message {
  _id: string;
  chatId: string;
  sender: string;
  text: string;
  image?: {
    url: string;
    publicId: string;
  };
  messageType: "text" | "image";
  seen: boolean;
  seenAt: string;
  createdAt: string;
  updatedAt: string;
}

const ChatApp = () => {
  const {onlineUsers, socket} = SocketData()
  console.log('onlineUsers', onlineUsers)
  const { loading, isAuth, logoutUser, chats, user: loggedInUser, users, fetchChats, setChats } = useAppData()
  const [selectedUser, setSelectedUser] = useState<string | null>(null)
  const [message, setMessage] = useState("")
  const [sidebarOpen, setSideBarOpen] = useState(false)
  const [messages, setMessages] = useState<Message[] | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [showAllUser, setShowAllUser] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [typingTimeOut, setTypingTimeOut] = useState<ReturnType<typeof setTimeout> | null>(null)
  const router = useRouter()

  useEffect(() => {
    if (!isAuth && !loading) redirect("/login")
  }, [isAuth, router, loading])

  const fetchMessages = useCallback(async () => {
    const token = Cookies.get("token")
    try {
      const {data} = await axios.get(`${chat_service}/api/v1/messages/${selectedUser}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )
      setMessages(data.messages)
      setUser(data.user)
      await fetchChats()
    } catch {
      toast.error("Failed to load messages")
    }
  }, [selectedUser, fetchChats])

  useEffect(() => {
    if (selectedUser) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchMessages()
    }
  }, [selectedUser, fetchMessages])

  const handleLogout = () => logoutUser()

  const moveChatToTop = useCallback((chatId: string, newMessage: { text: string; sender: string }, updatedUnseenCount=true)=>{
    setChats((prev)=>{
      if(!prev) return null;
      const updatedChats = [...prev]
      const chatIndex = updatedChats.findIndex(
        (chat)=>chat.chat._id === chatId
      );
      if(chatIndex !== -1){
        const [moveChat] = updatedChats.splice(chatIndex, 1)
        const updatedChat = {
          ...moveChat,
          chat:{
            ...moveChat.chat,
            latestMessage:{
              text: newMessage.text,
              sender: newMessage.sender
            },
            updatedAt: new Date().toString(),
            unseenCount: updatedUnseenCount && newMessage.sender!==loggedInUser?._id ? (moveChat.chat.unseenCount || 0) + 1 : moveChat.chat.unseenCount || 0 
          }
        }
        updatedChats.unshift(updatedChat)
      }
      return updatedChats
    })
  }, [setChats, loggedInUser?._id])

  const resetUnseenCount = useCallback((chatId: string)=>{
    setChats((prev)=>{
      if(!prev) return null;
      return  prev.map((chat)=>{
        if(chat.chat._id === chatId){
          return{
            ...chat,
            chat: {
              ...chat.chat,
              unseenCount: 0
            }
          }
        }
        return chat;
      })
    })
  }, [setChats])

  async function createChat(u: User) {
    try {
      const token = Cookies.get("token")
      const {data} = await axios.post(`${chat_service}/api/v1/chat/new`,
        {
          userId: loggedInUser?._id,
          otherUserId: u._id
        },{
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )
      setSelectedUser(data.chatId)
      setShowAllUser(false)
      await fetchChats()
    } catch {
      toast.error("Failed to create chat")
    }
  }

  const handleMessageSend = async(e: React.FormEvent<HTMLFormElement>, imageFile: File | null)=>{
    e.preventDefault()
    if(!message.trim() && !imageFile) return
    if(!selectedUser) return

    //socket work
    if(typingTimeOut){
      clearTimeout(typingTimeOut)
      setTypingTimeOut(null)
    }

    socket?.emit("stopTyping",{
      chatId: selectedUser,
      userId: loggedInUser?._id
    })

    const token = Cookies.get("token")
    try {
      const formData = new FormData()
      formData.append("chatId", selectedUser)
      if(message.trim()){
        formData.append("text",message)
      }
      if(imageFile){
        formData.append("image", imageFile)
      }
      const {data} = await axios.post(`${chat_service}/api/v1/message`, formData,{
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });
      setMessages((prev)=>{
        const currentMessage = prev || []
        const messageExist = currentMessage.some(
          (msg) => msg._id === data.message._id
        )
        if(!messageExist){
          return [...currentMessage, data.message]
        }
        return currentMessage
      });
      setMessage("")
      const displayText = imageFile ? "image" : message
      moveChatToTop(selectedUser!,
        {
          text:displayText,
          sender: data.sender
        },
        false
      )
    } catch (error) {
        const err = error as AxiosError<{ message: string }>;
        toast.error(err.response?.data?.message || err.message || "Failed to send message");
    }
  }

  const handleTyping = (value: string)=>{
    setMessage(value)
    if(!selectedUser || !socket) return
    //socket setup
    if(value.trim()){
      socket.emit("typing",{
          chatId: selectedUser,
          userId: loggedInUser?._id
      })
    }
    if(typingTimeOut){
      clearTimeout(typingTimeOut)
    }
    const timeout = setTimeout(()=>{
      socket.emit("stopTyping",{
        chatId: selectedUser,
        userId: loggedInUser?._id
      });
    },2000)
    setTypingTimeOut(timeout)
  }

  useEffect(()=>{
    socket?.on("newMessage",(message)=>{
      console.log('Recieved new Message', message);
      if(selectedUser === message.chatId){
        setMessages((prev)=>{ 
        const currentMessage = prev || []
        const messageExists =  currentMessage.some((msg)=>msg._id === message._id)
        if(!messageExists){
          return [...currentMessage, message]
        }
        return currentMessage
      });
      moveChatToTop(message.chatId, message, false)
      }
      else{
        moveChatToTop(message.chatId, message, true)
      }
    });

    socket?.on("messageSeen",(data)=>{
      console.log("message seen by:", data);
      if(selectedUser === data.chatId){
        setMessages((prev)=>{
          if(!prev) return null
          return prev.map((msg)=>{
            if(msg.sender === loggedInUser?._id && data.messageIds && data.messageIds.includes(msg._id)){
              return {
                ...msg,
                seen: true,
                seenAt: new Date().toString()
              }
            }else if(msg.sender === loggedInUser?._id && !data.messageIds){
              return{
                ...msg,
                seen: true,
                seenAt: new Date().toString() 
              }
            }
            return msg
          })
        })
      }
    })

    if (!socket) return;
    socket.on("userTyping",(data)=>{
      console.log("recieved user typing", data)
      if(data.chatId === selectedUser && data.userId !== loggedInUser?._id){
        setIsTyping(true)
      }
    })
    socket.on("userStoppedTyping",(data)=>{
      console.log("recieved user stopped typing", data)
      if(data.chatId === selectedUser && data.userId !== loggedInUser?._id){
        setIsTyping(false)
      }
    });
    return ()=>{
      socket.off("newMessage");
      socket.off("messageSeen")
      socket?.off("userTyping");
      socket?.off("userStoppedTyping");
    }
  },[socket, setChats, selectedUser, loggedInUser?._id, moveChatToTop])

  useEffect(()=>{
    if(selectedUser){
      fetchChats()
      setTimeout(() => {
        setIsTyping(false)
      }, 0)
      resetUnseenCount(selectedUser)
      socket?.emit("joinChat", selectedUser)
      return ()=>{
        socket?.emit("leaveChat", selectedUser);
        setMessages(null)
      }
    }

  },[selectedUser, socket, fetchChats, resetUnseenCount])

  useEffect(()=>{
    return ()=>{
      if(typingTimeOut){
        clearTimeout(typingTimeOut)
      }
    }
  },[typingTimeOut])

  if (loading) return <Loading />

  return (
    <div className="min-h-screen flex bg-gray-900 text-white relative overflow-hidden">
      <ChatSidebar 
      sidebarOpen={sidebarOpen} 
      setSidebarOpen={setSideBarOpen} 
      showAllUser={showAllUser} 
      setShowAllUser={setShowAllUser}
      users={users} 
      loggedInUser={loggedInUser} 
      chats={chats} 
      selectedUser={selectedUser} 
      setSelectedUser={setSelectedUser}
      createChat={createChat} 
      handleLogout={handleLogout}
      onlineUsers={onlineUsers}
      />
      <div className="flex-1 flex flex-col justify-between p-4 backdrop-blur-xl bg-white/5 border-l border-white/10">
        <ChatHeader user={user} 
        setSidebarOpen={setSideBarOpen}
        isTyping={isTyping}
        onlineUsers={onlineUsers}
        />
        <ChatMessages selectedUser={selectedUser} 
        messages={messages}
        loggedInUser={loggedInUser}
        />
        <MessageInput selectedUser= {selectedUser} 
        message={message} 
        setMessage={handleTyping}
        handleMessageSend={handleMessageSend}
        />
      </div>
    </div>
  )
}

export default ChatApp