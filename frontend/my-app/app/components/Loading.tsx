const Loading = () => {
  return (
    <div className='fixed inset-0 bg-gray-900 flex items-center justify-center min-h-screen'>
      <div className='h-12 w-12 rounded-full border-4 border-white border-t-transparent animate-spin'></div>
    </div>
  )
}

export default Loading 