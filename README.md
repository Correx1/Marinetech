# MV MARINETECH - Marine Engine Room Simulator

A comprehensive CORR-style marine engine room simulator and training platform built with Next.js 14, TypeScript, and Tailwind CSS.

## 🚢 Features

- **Real-Time Monitoring Dashboard** - Live parameter tracking with color-coded alerts
- **Engine Control System** - Interactive equipment controls with safety interlocks
- **Comprehensive Manual** - Detailed operating procedures, troubleshooting, and marine terminology glossary
- **3D Engine Diagram** - Visual reference of MAN B&W 6S50ME-C engine components
- **Alarm Management** - Critical, warning, and caution alarm system
- **Split View Mode** - Multi-panel monitoring for comprehensive oversight
- **Fully Responsive** - Works on mobile, tablet, and desktop devices

## 🎯 Educational Focus

This simulator is designed for marine engineering students and professionals to:
- Learn engine room operations in a safe environment
- Practice startup/shutdown procedures
- Understand safety interlocks and their importance
- Study realistic parameter timing (30s lube oil pressure, 2min engine startup)
- Master emergency procedures

## 🛠️ Tech Stack

- **Framework:** Next.js 16.0.10 (App Router)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS 4
- **UI Components:** Lucide React icons
- **State Management:** React Context API
- **Real-Time Data:** Server-Sent Events (SSE)
- **Charts:** Recharts
- **Notifications:** React Hot Toast
- **Date Handling:** date-fns

## 📦 Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd marinetech

# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## 🌐 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in Vercel
3. Deploy automatically

### Manual Deployment

```bash
npm run build
npm start
```

## 📱 Responsive Design

- **Mobile (< 768px):** Hamburger menu, stacked layouts, swipeable panels
- **Tablet (768px - 1024px):** 2-column layouts, condensed navigation
- **Desktop (> 1024px):** Full multi-column layouts, all controls visible

## 🔧 Configuration

No environment variables required - the simulator runs entirely client-side with simulated data.

## 📖 Usage

1. **Dashboard** - Monitor all vessel systems in real-time
2. **Control Room** - Start/stop equipment, view training procedures
3. **Manual** - Access comprehensive documentation and glossary
4. **Alarms** - View and acknowledge system alarms
5. **Split View** - Monitor multiple systems simultaneously

## ⚠️ Safety Features

- Generator power dependency for auxiliary systems
- Realistic parameter timing
- Safety interlocks for main engine startup
- Prominent simulator limitations warnings
- Educational disclaimers on all pages

## 🎓 Key Learning Points

- **Lube Oil Pressure:** 2.5-2.8 bar (normal range)
- **Main Engine Startup:** ~2 minutes to reach operating RPM
- **Power Dependencies:** Generators must run before auxiliary systems
- **Cooling Water:** Maintains ambient temperature when shutdown (25-30°C)

## 📝 License

Private - Educational Use Only

## 🤝 Contributing

This is an educational project. For improvements or bug reports, please open an issue.

## 📧 Support

For questions or support, contact the development team.

---

**Built with ❤️ for marine engineering education**
