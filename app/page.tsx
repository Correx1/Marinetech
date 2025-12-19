'use client';

import Link from 'next/link';
import { Activity, Gauge, BookOpen, TrendingUp } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#0a1628] text-gray-100">
      {/* Header */}
      <header className="bg-[#0f1f3a] border-b border-[#1e3a5f] px-4 md:px-6 py-4 md:py-6">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl md:text-3xl font-bold text-cyan-400 mb-2">MV MARINETECH</h1>
          <p className="text-sm md:text-base text-gray-400">Marine Engine Room Simulator & Training Platform</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8 md:py-12">
        <div className="mb-8 md:mb-12 text-center">
          <h2 className="text-2xl md:text-4xl font-bold mb-4">Welcome to the CORR-Style Marine Simulator</h2>
          <p className="text-base md:text-xl text-gray-400 max-w-3xl mx-auto">
            A comprehensive educational platform for marine engineers to learn engine room operations,
            safety procedures, and system management in a realistic simulation environment.
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mb-8 md:mb-12">
          {/* Monitoring Dashboard */}
          <Link href="/dashboard">
            <div className="bg-[#0f1f3a] border-2 border-[#1e3a5f] hover:border-cyan-500 rounded-lg p-8 transition-all cursor-pointer group">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-16 h-16 bg-cyan-500/20 rounded-lg flex items-center justify-center group-hover:bg-cyan-500/30 transition-colors">
                  <TrendingUp className="w-8 h-8 text-cyan-400" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-cyan-400">Monitoring Dashboard</h3>
                  <p className="text-gray-400">Real-time system monitoring</p>
                </div>
              </div>
              <p className="text-gray-300 mb-4">
                View real-time data from all vessel systems including main engine performance,
                auxiliary systems, cooling, lubrication, and environmental compliance metrics.
              </p>
              <ul className="space-y-2 text-sm text-gray-400">
                <li className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full"></div>
                  Live parameter monitoring with color-coded alerts
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full"></div>
                  Interactive parameter tampering for testing
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full"></div>
                  Alarm management and severity tracking
                </li>
              </ul>
            </div>
          </Link>

          {/* Control Panel */}
          <Link href="/control">
            <div className="bg-[#0f1f3a] border-2 border-[#1e3a5f] hover:border-green-500 rounded-lg p-8 transition-all cursor-pointer group">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-16 h-16 bg-green-500/20 rounded-lg flex items-center justify-center group-hover:bg-green-500/30 transition-colors">
                  <Gauge className="w-8 h-8 text-green-400" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-green-400">Equipment Control</h3>
                  <p className="text-gray-400">Interactive system control</p>
                </div>
              </div>
              <p className="text-gray-300 mb-4">
                Operate all engine room equipment with realistic start/stop sequences,
                safety interlocks, and system mimics showing real-time flow visualization.
              </p>
              <ul className="space-y-2 text-sm text-gray-400">
                <li className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                  Start/stop pumps, generators, and engines
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                  Animated system mimic diagrams
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                  Safety interlock validation
                </li>
              </ul>
            </div>
          </Link>
        </div>

        {/* Training Section */}
        <div className="bg-blue-500/10 border-2 border-blue-500/30 rounded-lg p-8">
          <div className="flex items-center gap-4 mb-4">
            <BookOpen className="w-12 h-12 text-blue-400" />
            <div>
              <h3 className="text-2xl font-bold text-blue-400">Training Mode</h3>
              <p className="text-gray-400">Learn with guided procedures</p>
            </div>
          </div>
          <p className="text-gray-300 mb-4">
            Access step-by-step tutorials for critical operations including main engine startup,
            shutdown procedures, emergency blackout recovery, and more. Each step includes
            educational notes explaining WHY it's important and the consequences of mistakes.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="bg-[#0f1f3a] rounded-lg p-4">
              <h4 className="font-semibold text-blue-400 mb-2">Main Engine Startup</h4>
              <p className="text-sm text-gray-400">10-step guided procedure with safety checks</p>
            </div>
            <div className="bg-[#0f1f3a] rounded-lg p-4">
              <h4 className="font-semibold text-blue-400 mb-2">Shutdown Procedure</h4>
              <p className="text-sm text-gray-400">Proper cool-down and securing sequence</p>
            </div>
            <div className="bg-[#0f1f3a] rounded-lg p-4">
              <h4 className="font-semibold text-blue-400 mb-2">Emergency Recovery</h4>
              <p className="text-sm text-gray-400">Blackout recovery and system restoration</p>
            </div>
          </div>
        </div>

        {/* Features List */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="w-12 h-12 bg-cyan-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
              <Activity className="w-6 h-6 text-cyan-400" />
            </div>
            <h4 className="font-semibold mb-2">Real-time Simulation</h4>
            <p className="text-sm text-gray-400">Physics-based engine modeling with realistic parameter correlations</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
              <Gauge className="w-6 h-6 text-green-400" />
            </div>
            <h4 className="font-semibold mb-2">Safety Interlocks</h4>
            <p className="text-sm text-gray-400">Realistic safety systems prevent dangerous operations</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
              <BookOpen className="w-6 h-6 text-blue-400" />
            </div>
            <h4 className="font-semibold mb-2">Educational Content</h4>
            <p className="text-sm text-gray-400">Learn why procedures matter and consequences of mistakes</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-amber-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
              <TrendingUp className="w-6 h-6 text-amber-400" />
            </div>
            <h4 className="font-semibold mb-2">Performance Analysis</h4>
            <p className="text-sm text-gray-400">Track efficiency, fuel consumption, and emissions</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[#0f1f3a] border-t border-[#1e3a5f] px-6 py-6 mt-12">
        <div className="max-w-6xl mx-auto text-center text-gray-400 text-sm">
          <p>Marine Engine Room Simulator - Educational Platform for Marine Engineers</p>
          <p className="mt-2">Based on MAN B&W 6S50ME-C Engine Specifications</p>
        </div>
      </footer>
    </div>
  );
}
