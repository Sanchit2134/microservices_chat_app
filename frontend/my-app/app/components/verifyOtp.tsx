"use client"

import axios, { AxiosError } from 'axios'
import { ArrowRight, ChevronLeft, Loader2, Lock } from 'lucide-react'
import { redirect, useRouter, useSearchParams } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'
import Cookies from 'js-cookie'
import { useAppData, user_service } from '../context/AppContext'
import Loading from './Loading'
import toast from 'react-hot-toast'

const VerifyOtp = () => {
    const {isAuth, setIsAuth, setUser, loading: userLoading, fetchUsers, fetchChats } = useAppData()
    const [loading, setLoading] = useState<boolean>(false)
    const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""])
    const [error, setError] = useState<string>("")
    const [resendLoading, setResendLoading] = useState<boolean>(false)
    const [timer, setTimer] = useState(60)
    const searchEmail = useSearchParams()
    const email: string = searchEmail.get("email") || ""
    const router = useRouter()
    const inputRef = useRef<Array<HTMLInputElement | null>>([])

    useEffect(()=>{
        if(timer>0){
            const interval = setInterval(()=>{
                setTimer((prev)=>prev-1)
            },1000)
            return ()=>clearInterval(interval)
        }
    },[timer])

    const handleInputChange = (index: number, value: string): void=>{
        if(value.length > 1)return;
        const newotp = [...otp]
        newotp[index] = value;
        setOtp(newotp);
        setError("")
        if(value && index < 5){
            inputRef.current[index + 1]?.focus()
        }
    }

    const handleKeyDown = (index: number, e:React.KeyboardEvent<HTMLInputElement>)=>{
        if(e.key === 'Backspace' && !otp[index] && index > 0){
            inputRef.current[index-1]?.focus()
        }
    }

    const handlePaste = (e:React.ClipboardEvent<HTMLInputElement>): void=>{
        e.preventDefault()
        const pasteData = e.clipboardData.getData("text")
        const digits = pasteData.replace(/\D/g,"").slice(0,6);
        if(digits.length === 6){
            const newOtp = digits.split("")
            setOtp(newOtp)
            inputRef.current[5]?.focus()
        }
    }

    const handleSubmit = async(e: React.FormEvent<HTMLFormElement>)=>{
        e.preventDefault()
        const otpString = otp.join('') 
        if(otpString.length !== 6){
            setError("Please Enter all 6 digits")
            return  
        } 
        setError("")
        setLoading(true)
        try {
            const {data} = await axios.post(`${user_service}/api/v1/verify`,{email, otp: otpString});
            toast.success(data.message)
            Cookies.set("token", data.token, {
                expires: 15,
                secure: false,
                path: "/"
            });
            setOtp(["", "", "", "", "", ""])
            inputRef.current[0]?.focus()
            setUser(data.user)
            setIsAuth(true)
            fetchUsers()
            fetchChats()
        } catch (error) {
            const err = error as AxiosError<{ message: string }>;
            setError(err.response?.data?.message || err.message || "Verification failed")
        }finally{
            setLoading(false)
        }
    }

    const handleResendOtp = async()=>{
        setResendLoading(true)
        setError("")
        try {
            const {data} = await axios.post(`${user_service}/api/v1/login`,{email})
            toast.success(data.message)
            setTimer(60)
        } catch (error) {
            const err = error as AxiosError<{ message: string }>;
            setError(err.response?.data?.message || err.message || "Failed to resend OTP")
        }finally{
            setResendLoading(false)
        }
    }
    if(userLoading) return <Loading/>
    if(isAuth) redirect("/chat")
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
            <div className="bg-gray-800 border border-gray-700 rounded-lg p-8">
                <div className="text-center mb-8">
                    <div className="mx-auto w-20 h-20 bg-blue-600 rounded-lg flex items-center justify-center mb-6 relative">
                        <button className='absolute top-2 left-2 p-2 text-gray-300 hover:text-white'
                            onClick={()=> router.push("/login")}>
                            <ChevronLeft/>
                        </button>
                        <Lock size={40} className="text-white"/>
                    </div>
                    <h1 className="text-4xl font-bold text-white mb-3">Verify your email</h1>
                    <p className="text-gray-300 text-lg">We have sent a 6-digit code</p>
                    <p className='text-blue-600 font-medium'>{email}</p>
                </div>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-200 mb-2">Email Address</label>
                        <div className="flex justify-between gap-2">
                            {otp.map((digit, index)=>(
                                <input
                                    key={index} 
                                    ref={(el:HTMLInputElement | null)=>{
                                        inputRef.current[index] = el
                                    }}
                                    type='text'
                                    maxLength={1}
                                    value={digit}
                                    onChange={e=>handleInputChange(index, e.target.value)}
                                    onKeyDown={e=>handleKeyDown(index,e)}
                                    onPaste={index===0? handlePaste: undefined}
                                    className='w-12 h-12 text-center text-xl font-bold border-2 border-gray-600 rounded-lg bg-gray-700 text-white'
                                />
                            ))}
                        </div>
                    </div>
                    {
                        error && <div className='bg-red-900/50 border border-red-700 rounded-lg p-3'>
                            <p className='text-red-300 text-sm text-center'>{error}</p>
                        </div>
                    }
                    <button 
                        type="submit" 
                        className="w-full bg-blue-600 text-white py-4 px-6  rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={loading}
                        >
                       {loading ? (
                        <div className="flex items-center justify-center gap-2">
                            <Loader2 className="animate-spin"/>
                            <span>Verifying...</span>
                        </div>
                       ) : ( 
                        <div className="flex items-center justify-center gap-2">
                            <span>Send Verification Code</span>
                            <ArrowRight className="w-5 h-5"/>
                        </div>
                    )}
                    </button>
                </form>
                <div className='mt-6 text-center'>
                    <p className='text-gray-400 text-sm mb-4'>Did not receive the code?</p>
                    {timer > 0 ? (
                        <p className='text-gray-400 text-sm'>Resend code in {timer} seconds</p>
                    ) : (
                        <button className='text-blue-400 hover:text-blue-300 font-medium text-sm disabled:opacity-50'
                         disabled={resendLoading}
                         onClick={handleResendOtp}
                         >
                            {resendLoading? "Sending..." : "Resend Code"}
                        </button>
                    )
                    }
                </div>
            </div>  
        </div>
    </div>
  )
}

export default VerifyOtp