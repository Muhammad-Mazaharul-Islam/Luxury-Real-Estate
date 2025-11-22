import React from 'react'

const Header: React.FC = () => {
  return (
    <header className="navbar-glass h-16 flex items-center justify-between px-6">
      <div className="text-xl font-bold text-gradient-gold">
        Luxury Estate
      </div>
      <nav className="hidden md:flex space-x-6">
        <a href="/" className="hover:text-luxury-gold transition-colors">Home</a>
        <a href="/properties" className="hover:text-luxury-gold transition-colors">Properties</a>
        <a href="/search" className="hover:text-luxury-gold transition-colors">Search</a>
        <a href="/about" className="hover:text-luxury-gold transition-colors">About</a>
        <a href="/contact" className="hover:text-luxury-gold transition-colors">Contact</a>
      </nav>
    </header>
  )
}

export default Header