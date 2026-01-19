export default function AuthLayout({ children }) {
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden p-4 sm:p-6 lg:p-8 bg-background-light dark:bg-background-dark">
      {/* Background Gradient */}
      <div className="absolute inset-0 z-0">
        <div className="absolute bottom-0 left-[-20%] right-0 top-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-tr from-primary/30 to-primary/10 blur-3xl"></div>
        <div className="absolute bottom-[-10%] right-[-20%] top-0 h-[500px] w-[500px] rounded-full bg-gradient-to-tr from-primary/10 to-primary/5 blur-3xl"></div>
      </div>
      
      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        {/* Logo */}
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
            <span className="material-symbols-outlined text-3xl text-white">chat_bubble</span>
          </div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-white">ChatApp</h1>
        </div>
        
        {/* Form Container */}
        <div className="w-full rounded-lg bg-white/50 p-6 shadow-2xl shadow-slate-900/10 backdrop-blur-lg dark:bg-slate-800/20 sm:p-8">
          <div className="flex flex-col items-center">
            {children}
          </div>
        </div>
        
        {/* Footer spacing for secondary links (rendered in children) */}
      </div>
    </div>
  )
}
