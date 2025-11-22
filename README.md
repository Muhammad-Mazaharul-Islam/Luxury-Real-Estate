# Luxury Real Estate Platform

A modern, premium real estate platform featuring immersive 3D property visualization, advanced search capabilities, and cutting-edge glassmorphic UI design.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-19.2.0-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-blue.svg)
![Vite](https://img.shields.io/badge/Vite-7.2.4-purple.svg)

## 🌟 Features

### 🏠 Property Management
- **3D Property Visualization** - Immersive Three.js-powered property tours
- **Advanced Search Filters** - Location, price, features, and more
- **Interactive Maps** - Leaflet integration for property locations
- **Real-time Updates** - Live property status and pricing

### 🎨 Modern UI/UX
- **Glassmorphic Design** - Modern, elegant user interface
- **Responsive Layout** - Optimized for all devices
- **Smooth Animations** - Framer Motion-powered interactions
- **Dark Theme** - Premium dark mode design

### ⚡ Performance
- **React 19** - Latest React features and optimizations
- **Vite Build System** - Lightning-fast development and builds
- **Code Splitting** - Lazy loading for optimal performance
- **WebGL Optimization** - Efficient 3D rendering

### 🔧 Technical Stack
- **Frontend**: React 19, TypeScript, Vite
- **3D Graphics**: Three.js, React Three Fiber, React Three Drei
- **Styling**: Tailwind CSS, Framer Motion
- **State Management**: Redux Toolkit, React Query
- **Real-time**: Socket.io
- **Maps**: Leaflet, React Leaflet

## 🚀 Quick Start

### Prerequisites
- Node.js 18.0.0 or higher
- npm 9.0.0 or higher

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/Muhammad-Mazaharul-Islam/Luxury-Real-Estate.git
cd Luxury-Real-Estate
```

2. **Install frontend dependencies**
```bash
cd frontend
npm install
```

3. **Start development server**
```bash
npm run dev
```

4. **Open browser**
Navigate to `http://localhost:3000`

## 📁 Project Structure

```
Luxury-Real-Estate/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── 3d/              # Three.js components
│   │   │   ├── forms/           # Form components
│   │   │   ├── property/        # Property-related components
│   │   │   └── ui/              # UI components
│   │   ├── contexts/            # React contexts
│   │   ├── pages/               # Page components
│   │   ├── store/               # Redux store
│   │   ├── styles/              # CSS styles
│   │   └── utils/               # Utility functions
│   ├── public/                  # Static assets
│   └── package.json
└── README.md
```

## 🛠️ Development

### Available Scripts

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run TypeScript checks
npm run type-check

# Lint code
npm run lint

# Format code
npm run format
```

### Environment Setup

Create a `.env.local` file in the frontend directory:

```env
VITE_API_URL=http://localhost:8000
VITE_SOCKET_URL=ws://localhost:8000
```

## 🎯 Key Components

### 3D Visualization
- **SafeCanvas** - Error-safe Three.js canvas wrapper
- **PropertyModel** - 3D property model renderer
- **LoadingIndicator** - 3D loading animations

### UI Components
- **PropertyCard** - Property listing cards
- **SearchFilters** - Advanced search interface
- **CanvasErrorBoundary** - Error handling for 3D components

### State Management
- **Redux Toolkit** - Application state management
- **React Query** - Server state and caching
- **Socket Context** - Real-time communication

## 🔥 Performance Features

### Optimizations
- **Code Splitting** - Lazy loading of components
- **WebGL Context Management** - Efficient GPU resource usage
- **Error Boundaries** - Graceful error handling
- **Memory Management** - Proper cleanup of 3D resources

### Browser Support
- Modern browsers with WebGL support
- Mobile-responsive design
- Progressive Web App features

## 🐛 Error Handling

The platform includes comprehensive error handling:
- **Canvas Errors** - SafeCanvas component with error boundaries
- **WebGL Context Loss** - Automatic recovery mechanisms
- **Network Errors** - Graceful fallbacks for API failures
- **3D Model Loading** - Loading states and error recovery

## 📈 Recent Updates

### Version 1.0.0 (Latest)
- ✅ Updated to React 19.2.0
- ✅ Upgraded to Vite 7.2.4
- ✅ Enhanced 3D error handling
- ✅ Fixed Canvas initialization issues
- ✅ Improved WebGL context management
- ✅ Added comprehensive error boundaries

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🔗 Links

- **Repository**: [https://github.com/Muhammad-Mazaharul-Islam/Luxury-Real-Estate](https://github.com/Muhammad-Mazaharul-Islam/Luxury-Real-Estate)
- **Live Demo**: Coming soon
- **Documentation**: See `/docs` folder for detailed documentation

## 📧 Support

For support, email: [muhammad.mazaharul.islam@example.com](mailto:muhammad.mazaharul.islam@example.com)

---

**Built with ❤️ using React, Three.js, and modern web technologies**
