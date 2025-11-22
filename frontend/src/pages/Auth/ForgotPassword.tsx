import React from 'react'

const ForgotPassword: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="glass-effect rounded-2xl p-8 w-full max-w-md">
        <h1 className="text-3xl font-bold text-gradient-gold text-center mb-8">
          Reset Password
        </h1>
        <p className="text-gray-300 text-center mb-8">
          Enter your email address and we'll send you a link to reset your password.
        </p>
        <form className="space-y-6">
          <div>
            <input
              type="email"
              placeholder="Email address"
              className="input-glass w-full"
            />
          </div>
          <button type="submit" className="btn-primary w-full">
            Send Reset Link
          </button>
        </form>
        <p className="text-center text-gray-400 mt-6">
          Remember your password?{' '}
          <a href="/login" className="text-luxury-gold hover:underline">
            Sign in
          </a>
        </p>
      </div>
    </div>
  )
}

export default ForgotPassword