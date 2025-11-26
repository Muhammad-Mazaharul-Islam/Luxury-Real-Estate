import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  UserIcon,
  MagnifyingGlassIcon,
  ShieldCheckIcon,
  EnvelopeIcon,
  PhoneIcon
} from '@heroicons/react/24/outline'

interface User {
  id: number
  username: string
  email: string
  first_name: string
  last_name: string
  is_active: boolean
  is_staff: boolean
  date_joined: string
}

const UsersManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('luxury-estate-token')
      const response = await fetch('http://localhost:8000/api/users/users/', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
      if (response.ok) {
        const data = await response.json()
        // Handle different response formats - ensure we always get an array
        let userList: User[] = []
        if (Array.isArray(data)) {
          userList = data
        } else if (data.results && Array.isArray(data.results)) {
          userList = data.results
        } else if (data.data && Array.isArray(data.data)) {
          userList = data.data
        }
        console.log('Fetched users:', userList.length, userList)
        setUsers(userList)
      } else {
        console.error('Failed to fetch users - Status:', response.status)
        const errorText = await response.text()
        console.error('Error response:', errorText)
        setUsers([])
      }
    } catch (error) {
      console.error('Failed to fetch users:', error)
      setUsers([]) // Set empty array on error
    } finally {
      setLoading(false)
    }
  }

  const filteredUsers = React.useMemo(() => {
    if (!Array.isArray(users)) return []
    
    if (!searchTerm) return users
    
    return users.filter(user =>
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${user.first_name} ${user.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [users, searchTerm])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gradient-gold">Users Management</h1>
          <p className="text-gray-400 mt-2">Manage all registered users</p>
        </div>
        <button
          onClick={fetchUsers}
          disabled={loading}
          className="px-4 py-2 bg-luxury-gold/20 hover:bg-luxury-gold/30 border border-luxury-gold/30 rounded-lg text-white transition-all"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <p className="text-sm text-gray-400">Total Users</p>
          <p className="text-2xl font-bold text-white mt-1">{Array.isArray(users) ? users.length : 0}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <p className="text-sm text-gray-400">Active Users</p>
          <p className="text-2xl font-bold text-green-400 mt-1">
            {Array.isArray(users) ? users.filter(u => u.is_active).length : 0}
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect rounded-xl p-4 border border-white/10"
        >
          <p className="text-sm text-gray-400">Admin Users</p>
          <p className="text-2xl font-bold text-luxury-gold mt-1">
            {Array.isArray(users) ? users.filter(u => u.is_staff).length : 0}
          </p>
        </motion.div>
      </div>

      {/* Search */}
      <div className="glass-effect rounded-xl p-4 border border-white/10">
        <div className="relative">
          <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search users by name, username, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold"
          />
        </div>
      </div>

      {/* Users Grid */}
      {loading ? (
        <div className="glass-effect rounded-xl border border-white/10 p-12 text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-luxury-gold"></div>
          <p className="text-gray-400 mt-4">Loading users...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredUsers.map((user) => (
            <motion.div
              key={user.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-effect rounded-xl p-6 border border-white/10 hover:border-luxury-gold/30 transition-all"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-luxury-gold to-amber-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                  {user.first_name?.[0] || user.username[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-semibold truncate">
                    {user.first_name && user.last_name 
                      ? `${user.first_name} ${user.last_name}`
                      : user.username
                    }
                  </h3>
                  <p className="text-sm text-gray-400 truncate">@{user.username}</p>
                  
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-2 text-sm text-gray-300">
                      <EnvelopeIcon className="w-4 h-4 text-gray-400" />
                      <span className="truncate">{user.email}</span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {user.is_staff && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-luxury-gold/20 text-luxury-gold border border-luxury-gold/30">
                          <ShieldCheckIcon className="w-3 h-3 inline mr-1" />
                          Admin
                        </span>
                      )}
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        user.is_active 
                          ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                          : 'bg-red-500/20 text-red-400 border border-red-500/30'
                      }`}>
                        {user.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    
                    <p className="text-xs text-gray-500 mt-2">
                      Joined {new Date(user.date_joined).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {filteredUsers.length === 0 && !loading && (
        <div className="glass-effect rounded-xl border border-white/10 p-12 text-center text-gray-400">
          <UserIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p>No users found</p>
        </div>
      )}
    </div>
  )
}

export default UsersManagement
