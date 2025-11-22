# Luxury Real Estate Platform - Frontend

A modern, glassmorphic React frontend with 3D property previews and cutting-edge technology.

## 🌟 Features

### ✨ Glassmorphic UI Design
- Modern glass-like effects with backdrop blur
- Elegant transparency and shadows
- Responsive design for all devices
- Dark theme optimized for luxury real estate

### 🏠 3D Property Visualization
- Interactive 3D property models using Three.js
- 360° virtual tours
- Augmented Reality (AR) property viewing
- Real-time property updates

### 🔍 Advanced Search & Filtering
- Intelligent search algorithms
- Multi-criteria filtering
- Location-based search
- Price range and amenity filters

### 🎨 Modern Tech Stack
- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: TailwindCSS + Custom glassmorphic components
- **3D Graphics**: Three.js + React Three Fiber + Drei
- **Animations**: Framer Motion + React Spring
- **State Management**: Redux Toolkit + RTK Query
- **Real-time**: Socket.IO for live features

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm 9+
- Modern browser with WebGL support

### Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start development server**
   ```bash
   npm run dev
   ```

3. **Open your browser**
   - Navigate to `http://localhost:3000`

### Build for Production

```bash
npm run build
npm run preview
```

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── ui/             # Basic UI elements
│   ├── layout/         # Layout components (Header, Footer)
│   ├── property/       # Property-specific components
│   ├── 3d/            # 3D visualization components
│   ├── forms/         # Form components
│   └── common/        # Common utilities
├── pages/              # Page components
│   └── Auth/          # Authentication pages
├── contexts/          # React contexts (Theme, Auth, Socket)
├── hooks/             # Custom React hooks
├── services/          # API services
├── store/             # Redux store and slices
├── types/             # TypeScript type definitions
├── utils/             # Utility functions
├── assets/            # Static assets
│   ├── images/        # Images
│   ├── models/        # 3D models
│   └── icons/         # Icons
├── styles/            # Global styles
└── constants/         # App constants
```

## 🎨 Design System

### Glassmorphic Components
- **Glass Effects**: Multiple levels of transparency
- **Color Palette**: Luxury black, gold, and white
- **Typography**: Inter, Poppins, and Playfair Display fonts
- **Animations**: Smooth transitions and micro-interactions

### Custom CSS Classes
- `.glass-effect` - Basic glassmorphic effect
- `.glass-effect-strong` - Stronger glass effect
- `.text-gradient-gold` - Gold gradient text
- `.btn-primary` - Primary button styling
- `.card-glass` - Glass card component

## 🌐 API Integration

The frontend connects to the Laravel backend API:
- **Base URL**: `http://localhost:8000/api`
- **Authentication**: JWT Bearer tokens
- **Real-time**: WebSocket connection for live features

## 🔧 Configuration

### Environment Variables
Create a `.env` file:
```
VITE_API_URL=http://localhost:8000/api
VITE_SOCKET_URL=http://localhost:8000
VITE_APP_NAME=Luxury Real Estate Platform
```

### TailwindCSS Configuration
Custom theme configuration in `tailwind.config.js`:
- Luxury color palette
- Glassmorphic utilities
- Custom animations
- Responsive breakpoints

## 📱 Responsive Design

- **Desktop**: Full-featured experience with 3D visualizations
- **Tablet**: Optimized layouts with touch interactions
- **Mobile**: Mobile-first design with essential features

## 🎭 Animations & Interactions

- **Page Transitions**: Smooth route animations with Framer Motion
- **Property Cards**: Hover effects with 3D transforms
- **3D Models**: Interactive property visualizations
- **Loading States**: Elegant loading spinners and skeletons

## 🔒 Security Features

- JWT authentication integration
- Protected routes for authenticated users
- Input validation and sanitization
- Secure API communication

## 🎯 Performance Optimizations

- **Code Splitting**: Lazy-loaded page components
- **Image Optimization**: Progressive loading and WebP support
- **3D Optimization**: Efficient Three.js rendering
- **Bundle Optimization**: Vite-powered build system

## 🧪 Development Tools

- **TypeScript**: Full type safety
- **ESLint**: Code quality enforcement
- **Prettier**: Code formatting
- **React DevTools**: Component debugging

## 📦 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run lint` - Run ESLint
- `npm run preview` - Preview production build
- `npm run type-check` - TypeScript type checking

## 🚀 Deployment

The frontend is optimized for deployment on:
- **Vercel**: Recommended for React apps
- **Netlify**: Alternative hosting platform
- **Custom Server**: Nginx + static files

## 🤝 Contributing

1. Follow the existing code style
2. Write meaningful commit messages
3. Add TypeScript types for all components
4. Test on multiple devices and browsers

## 📄 License

This project is part of the Luxury Real Estate Platform.

---

**Built with ❤️ for luxury real estate experiences**