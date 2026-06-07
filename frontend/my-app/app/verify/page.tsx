import { Suspense } from "react"
import VerifyOtp from "../components/verifyOtp"
import Loading from "../components/Loading"

const VerifyPage = () => {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <Suspense fallback={<Loading/>}>
        <VerifyOtp />
      </Suspense>
    </div>
  )
}

export default VerifyPage