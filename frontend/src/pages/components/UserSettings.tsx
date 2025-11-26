import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useSelector } from 'react-redux'
import { RootState } from '@/store'
import { 
  UserCircleIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  BellIcon,
  ShieldCheckIcon,
  KeyIcon
} from '@heroicons/react/24/outline'

const UserSettings: React.FC = () => {
  const { user } = useSelector((state: RootState) => state.auth)
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    country: 'Bangladesh',
  })

  const [notifications, setNotifications] = useState({
    emailBookings: true,
    emailPromotions: false,
    smsBookings: false,
    pushNotifications: true,
  })

  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || `${user.first_name} ${user.last_name}`.trim() || user.username || '',
        email: user.email || '',
        phone: user.phone || user.phone_number || '',
        address: user.profile?.address || '',
        city: user.profile?.city || '',
        country: user.profile?.country || 'Bangladesh',
      })
    }
  }, [user])

  const handleSaveProfile = async () => {
    try {
      // TODO: Implement full backend integration
      // Convert frontend format back to Django format
      const [firstName, ...lastNameParts] = profile.name.split(' ')
      const updateData = {
        first_name: firstName,
        last_name: lastNameParts.join(' '),
        email: profile.email,
        phone_number: profile.phone,
        // Profile fields would be nested
        profile: {
          address: profile.address,
          city: profile.city,
          country: profile.country,
        }
      }
      
      console.log('Saving profile:', updateData)
      // await dispatch(updateProfile(updateData))
      
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (error) {
      console.error('Failed to save profile:', error)
    }
  }

  const handleSaveNotifications = () => {
    // TODO: Save notification preferences to backend
    console.log('Saving notifications:', notifications)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gradient-gold">Account Settings</h1>
        <p className="text-gray-400 mt-2">Manage your profile and preferences</p>
      </div>

      {/* Profile Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-effect rounded-xl p-6 border border-white/10"
      >
        <div className="flex items-center gap-3 mb-6">
          <UserCircleIcon className="w-6 h-6 text-luxury-gold" />
          <h2 className="text-xl font-semibold text-white">Profile Information</h2>
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Full Name</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Email Address</label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Phone Number</label>
              <input
                type="tel"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                placeholder="+880..."
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">City</label>
              <input
                type="text"
                value={profile.city}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                placeholder="Dhaka"
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Address</label>
            <textarea
              value={profile.address}
              onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Country</label>
            <select
              value={profile.country}
              onChange={(e) => setProfile({ ...profile, country: e.target.value })}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold"
            >
              <option value="Bangladesh">Bangladesh</option>
              <option value="India">India</option>
              <option value="Pakistan">Pakistan</option>
              <option value="USA">United States</option>
              <option value="UK">United Kingdom</option>
            </select>
          </div>
          <div className="flex justify-end">
            <button
              onClick={handleSaveProfile}
              className="bg-luxury-gold hover:bg-luxury-gold/90 text-black font-semibold px-6 py-2 rounded-lg transition-colors"
            >
              {saved ? 'Saved!' : 'Save Changes'}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Notification Preferences */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-effect rounded-xl p-6 border border-white/10"
      >
        <div className="flex items-center gap-3 mb-6">
          <BellIcon className="w-6 h-6 text-luxury-gold" />
          <h2 className="text-xl font-semibold text-white">Notification Preferences</h2>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white font-medium">Email - Booking Updates</p>
              <p className="text-gray-400 text-sm">Receive booking confirmations and updates</p>
            </div>
            <button
              onClick={() => setNotifications({ ...notifications, emailBookings: !notifications.emailBookings })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                notifications.emailBookings ? 'bg-luxury-gold' : 'bg-gray-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  notifications.emailBookings ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white font-medium">Email - Promotions</p>
              <p className="text-gray-400 text-sm">Receive promotional offers and deals</p>
            </div>
            <button
              onClick={() => setNotifications({ ...notifications, emailPromotions: !notifications.emailPromotions })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                notifications.emailPromotions ? 'bg-luxury-gold' : 'bg-gray-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  notifications.emailPromotions ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white font-medium">SMS Notifications</p>
              <p className="text-gray-400 text-sm">Receive SMS alerts for bookings</p>
            </div>
            <button
              onClick={() => setNotifications({ ...notifications, smsBookings: !notifications.smsBookings })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                notifications.smsBookings ? 'bg-luxury-gold' : 'bg-gray-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  notifications.smsBookings ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white font-medium">Push Notifications</p>
              <p className="text-gray-400 text-sm">Receive browser push notifications</p>
            </div>
            <button
              onClick={() => setNotifications({ ...notifications, pushNotifications: !notifications.pushNotifications })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                notifications.pushNotifications ? 'bg-luxury-gold' : 'bg-gray-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  notifications.pushNotifications ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <div className="flex justify-end">
            <button
              onClick={handleSaveNotifications}
              className="bg-luxury-gold hover:bg-luxury-gold/90 text-black font-semibold px-6 py-2 rounded-lg transition-colors"
            >
              Save Preferences
            </button>
          </div>
        </div>
      </motion.div>

      {/* Security Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-effect rounded-xl p-6 border border-white/10"
      >
        <div className="flex items-center gap-3 mb-6">
          <ShieldCheckIcon className="w-6 h-6 text-luxury-gold" />
          <h2 className="text-xl font-semibold text-white">Security</h2>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
            <div className="flex items-center gap-3">
              <KeyIcon className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-white font-medium">Change Password</p>
                <p className="text-gray-400 text-sm">Update your password regularly</p>
              </div>
            </div>
            <button className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg transition-colors">
              Change
            </button>
          </div>
          <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
            <div className="flex items-center gap-3">
              <ShieldCheckIcon className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-white font-medium">Two-Factor Authentication</p>
                <p className="text-gray-400 text-sm">Add an extra layer of security</p>
              </div>
            </div>
            <button className="bg-luxury-gold/20 hover:bg-luxury-gold/30 text-luxury-gold px-4 py-2 rounded-lg transition-colors">
              Enable
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default UserSettings