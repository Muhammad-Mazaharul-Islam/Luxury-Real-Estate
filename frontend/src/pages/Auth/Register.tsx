import React from 'react'

const Register: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="glass-effect rounded-2xl p-8 w-full max-w-md">
        <h1 className="text-3xl font-bold text-gradient-gold text-center mb-8">
          Join Luxury Estate
        </h1>
        <form className="space-y-6">
          <div>
            <input
              type="text"
              placeholder="Full name"
              className="input-glass w-full"
            />
          </div>
          <div>
            <input
              type="email"
              placeholder="Email address"
              className="input-glass w-full"
            />
          </div>
          <div>
            <input
              type="password"
              placeholder="Password"
              className="input-glass w-full"
            />
          </div>
          <button type="submit" className="btn-primary w-full">
            Create Account
          </button>
        </form>
        <p className="text-center text-gray-400 mt-6">
          Already have an account?{' '}
          <a href="/login" className="text-luxury-gold hover:underline">
            Sign in
          </a>
        </p>
      </div>
    </div>
  )
}

export default Register