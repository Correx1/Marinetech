'use client';

import { useState } from 'react';
import { BookOpen, Search, ChevronRight, Home } from 'lucide-react';

export default function ManualPage() {
  const [activeSection, setActiveSection] = useState('introduction');
  const [searchTerm, setSearchTerm] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sections = [
    { id: 'introduction', title: 'Introduction', icon: Home },
    { id: 'engine-diagram', title: 'Engine Diagram' },
    { id: 'main-engine', title: 'Main Engine System' },
    { id: 'auxiliary', title: 'Auxiliary Systems' },
    { id: 'parameters', title: 'Parameters Reference' },
    { id: 'interlocks', title: 'Safety Interlocks' },
    { id: 'procedures', title: 'Operating Procedures' },
    { id: 'troubleshooting', title: 'Troubleshooting' },
    { id: 'glossary', title: 'Marine Terminology' },
  ];

  return (
    <div className="min-h-screen bg-[#0a1628] text-gray-100">
      <div className="flex">
        {/* Mobile Sidebar Toggle */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="lg:hidden fixed top-20 left-4 z-50 p-3 bg-cyan-500 hover:bg-cyan-600 rounded-lg shadow-lg"
        >
          <BookOpen className="w-5 h-5 text-white" />
        </button>

        {/* Overlay for mobile */}
        {sidebarOpen && (
          <div 
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          ></div>
        )}

        {/* Sidebar Navigation */}
        <aside className={`
          fixed lg:sticky top-0 left-0 h-screen
          w-64 bg-[#0f1f3a] border-r border-[#1e3a5f] p-4 md:p-6
          overflow-y-auto z-50 lg:z-auto
          transition-transform duration-300
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
          <div className="mb-6">
            <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-cyan-400" />
              Manual Guide
            </h2>
            <p className="text-xs text-gray-400">Complete Reference</p>
          </div>

          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-[#1e3a5f] border border-[#2a4a6f] rounded-lg text-sm focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`w-full text-left px-4 py-2 rounded-lg transition-colors flex items-center justify-between ${
                  activeSection === section.id
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                    : 'text-gray-400 hover:bg-[#1e3a5f] hover:text-white'
                }`}
              >
                <span className="text-sm">{section.title}</span>
                {activeSection === section.id && (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8">
          <div className="max-w-4xl mx-auto">
            <ManualContent section={activeSection} searchTerm={searchTerm} />
          </div>
        </main>
      </div>
    </div>
  );
}

function ManualContent({ section, searchTerm }: { section: string; searchTerm: string }) {
  const content: Record<string, React.ReactNode> = {
    introduction: <IntroductionSection />,
    'engine-diagram': <EngineDiagramSection />,
    'main-engine': <MainEngineSection />,
    auxiliary: <AuxiliarySection />,
    parameters: <ParametersSection />,
    interlocks: <InterlocksSection />,
    procedures: <ProceduresSection />,
    troubleshooting: <TroubleshootingSection />,
    glossary: <GlossarySection searchTerm={searchTerm} />,
  };

  return content[section] || content.introduction;
}

// Section Components
function IntroductionSection() {
  return (
    <div className="prose prose-invert max-w-none">
      <h1 className="text-3xl font-bold mb-4">Marine Engine Room Simulator - Manual Guide</h1>
      
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-6 mb-6">
        <h2 className="text-xl font-bold text-blue-400 mb-2">Welcome</h2>
        <p className="text-gray-300">
          This simulator replicates the operation of a modern marine engine room, specifically featuring a{' '}
          <strong>MAN B&W 6S50ME-C</strong> two-stroke diesel engine.
        </p>
      </div>

      <h2 className="text-2xl font-bold mt-8 mb-4">Learning Objectives</h2>
      <ul className="space-y-2 text-gray-300">
        <li className="flex items-start gap-2">
          <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full mt-2"></div>
          <span>Understand equipment interdependencies and safety interlocks</span>
        </li>
        <li className="flex items-start gap-2">
          <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full mt-2"></div>
          <span>Learn normal operating parameters and alarm conditions</span>
        </li>
        <li className="flex items-start gap-2">
          <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full mt-2"></div>
          <span>Master proper startup and shutdown sequences</span>
        </li>
        <li className="flex items-start gap-2">
          <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full mt-2"></div>
          <span>Practice emergency procedures in a safe environment</span>
        </li>
      </ul>

      <h2 className="text-2xl font-bold mt-8 mb-4">Engine Specifications</h2>
      <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-gray-400">Model</div>
            <div className="font-semibold">MAN B&W 6S50ME-C</div>
          </div>
          <div>
            <div className="text-sm text-gray-400">Type</div>
            <div className="font-semibold">Two-stroke, Low-speed</div>
          </div>
          <div>
            <div className="text-sm text-gray-400">Cylinders</div>
            <div className="font-semibold">6 inline</div>
          </div>
          <div>
            <div className="text-sm text-gray-400">Bore × Stroke</div>
            <div className="font-semibold">500mm × 2200mm</div>
          </div>
          <div>
            <div className="text-sm text-gray-400">MCR</div>
            <div className="font-semibold">9,480 kW @ 127 RPM</div>
          </div>
          <div>
            <div className="text-sm text-gray-400">Normal Speed</div>
            <div className="font-semibold">85 RPM (67% MCR)</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EngineDiagramSection() {
  return (
    <div className="prose prose-invert max-w-none">
      <h1 className="text-3xl font-bold mb-6">3D Skeletal Engine Diagram</h1>

      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 mb-6">
        <p className="text-gray-300">
          Visual reference showing the internal structure and major components of the MAN B&W 6S50ME-C two-stroke marine diesel engine.
        </p>
      </div>

      {/* Engine Diagram Image */}
      <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6 mb-6">
        <img 
          src="/images/engine-diagram.png" 
          alt="MAN B&W 6S50ME-C Skeletal Engine Diagram" 
          className="w-full h-auto rounded"
        />
      </div>

      {/* Specifications */}
      <h2 className="text-2xl font-bold mb-4">Engine Specifications</h2>
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-[#0f1f3a] border border-[#1e3a5f] p-4 rounded-lg">
          <div className="text-sm text-gray-400">Configuration</div>
          <div className="text-xl font-bold text-white">6 Cylinders Inline</div>
        </div>
        <div className="bg-[#0f1f3a] border border-[#1e3a5f] p-4 rounded-lg">
          <div className="text-sm text-gray-400">Bore × Stroke</div>
          <div className="text-xl font-bold text-white">500mm × 2200mm</div>
        </div>
        <div className="bg-[#0f1f3a] border border-[#1e3a5f] p-4 rounded-lg">
          <div className="text-sm text-gray-400">Maximum Continuous Rating</div>
          <div className="text-xl font-bold text-white">9,480 kW @ 127 RPM</div>
        </div>
        <div className="bg-[#0f1f3a] border border-[#1e3a5f] p-4 rounded-lg">
          <div className="text-sm text-gray-400">Engine Type</div>
          <div className="text-xl font-bold text-white">Two-stroke, Low-speed</div>
        </div>
      </div>

      {/* Component Labels */}
      <h2 className="text-2xl font-bold mb-4">Major Components Visible</h2>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="bg-[#1e3a5f] p-3 rounded">
          <div className="font-semibold text-cyan-400">Cylinders & Pistons</div>
          <div className="text-gray-300">6 combustion chambers with reciprocating pistons</div>
        </div>
        <div className="bg-[#1e3a5f] p-3 rounded">
          <div className="font-semibold text-cyan-400">Crankshaft</div>
          <div className="text-gray-300">Main rotating shaft transmitting power</div>
        </div>
        <div className="bg-[#1e3a5f] p-3 rounded">
          <div className="font-semibold text-cyan-400">Turbocharger</div>
          <div className="text-gray-300">Exhaust-driven air compressor</div>
        </div>
        <div className="bg-[#1e3a5f] p-3 rounded">
          <div className="font-semibold text-cyan-400">Fuel Injection System</div>
          <div className="text-gray-300">High-pressure fuel delivery</div>
        </div>
        <div className="bg-[#1e3a5f] p-3 rounded">
          <div className="font-semibold text-cyan-400">Cooling Water Jackets</div>
          <div className="text-gray-300">Surrounds cylinders for heat removal</div>
        </div>
        <div className="bg-[#1e3a5f] p-3 rounded">
          <div className="font-semibold text-cyan-400">Exhaust Manifold</div>
          <div className="text-gray-300">Collects exhaust gases from cylinders</div>
        </div>
      </div>
    </div>
  );
}

function MainEngineSection() {
  return (
    <div className="prose prose-invert max-w-none">
      <h1 className="text-3xl font-bold mb-6">Main Engine System</h1>

      <h2 className="text-2xl font-bold mt-8 mb-4">Main Components</h2>

      {/* Cylinder & Piston */}
      <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6 mb-6">
        <h3 className="text-xl font-bold text-cyan-400 mb-3">1. Cylinder & Piston Assembly</h3>
        <p className="text-gray-300 mb-4">
          <strong>Function:</strong> Converts fuel combustion energy into mechanical rotation
        </p>
        <div className="space-y-3">
          <div>
            <div className="font-semibold text-white">Piston</div>
            <div className="text-sm text-gray-400">Reciprocating component that compresses air and transmits combustion force</div>
          </div>
          <div>
            <div className="font-semibold text-white">Piston Rings</div>
            <div className="text-sm text-gray-400">Seal combustion chamber and control oil consumption</div>
          </div>
          <div>
            <div className="font-semibold text-white">Cylinder Liner</div>
            <div className="text-sm text-gray-400">Replaceable sleeve providing wear surface for piston</div>
          </div>
          <div>
            <div className="font-semibold text-white">Cylinder Head</div>
            <div className="text-sm text-gray-400">Contains fuel injector and exhaust valve</div>
          </div>
        </div>
      </div>

      {/* Crankshaft */}
      <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6 mb-6">
        <h3 className="text-xl font-bold text-cyan-400 mb-3">2. Crankshaft & Bearings</h3>
        <p className="text-gray-300 mb-4">
          <strong>Function:</strong> Converts reciprocating piston motion into rotational power
        </p>
        <ul className="space-y-2 text-gray-300">
          <li>• <strong>Crankshaft:</strong> Main rotating shaft transmitting power to propeller</li>
          <li>• <strong>Main Bearings:</strong> Support crankshaft rotation</li>
          <li>• <strong>Crosshead Bearings:</strong> Connect piston rod to crankshaft</li>
          <li>• <strong>Thrust Bearing:</strong> Absorbs propeller thrust loads</li>
        </ul>
      </div>

      {/* Turbocharger */}
      <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6 mb-6">
        <h3 className="text-xl font-bold text-cyan-400 mb-3">3. Turbocharger</h3>
        <p className="text-gray-300 mb-4">
          <strong>Function:</strong> Increases engine power by compressing intake air
        </p>
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div>
            <div className="text-sm text-gray-400">Operation</div>
            <div className="text-white">Exhaust gases spin turbine → drives compressor</div>
          </div>
          <div>
            <div className="text-sm text-gray-400">Normal Speed</div>
            <div className="text-white">10,000-15,000 RPM</div>
          </div>
        </div>
      </div>

      {/* Fuel Injection */}
      <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6">
        <h3 className="text-xl font-bold text-cyan-400 mb-3">4. Fuel Injection System</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-gray-400">Type</div>
            <div className="text-white">Electronically controlled common rail</div>
          </div>
          <div>
            <div className="text-sm text-gray-400">Pressure</div>
            <div className="text-white">600-1000 bar</div>
          </div>
        </div>
        <p className="text-gray-300 mt-4">
          Precisely meters and injects fuel at optimal timing for maximum efficiency and power.
        </p>
      </div>
    </div>
  );
}

function AuxiliarySection() {
  return (
    <div className="prose prose-invert max-w-none">
      <h1 className="text-3xl font-bold mb-6">Auxiliary Systems</h1>

      {/* Lube Oil */}
      <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6 mb-6">
        <h2 className="text-2xl font-bold text-cyan-400 mb-4">1. Lube Oil System</h2>
        <p className="text-gray-300 mb-4">
          <strong>Purpose:</strong> Lubricate moving parts, cool components, remove contaminants
        </p>
        
        <h3 className="text-lg font-semibold mt-4 mb-2">Normal Parameters</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-[#1e3a5f] p-4 rounded-lg">
            <div className="text-sm text-gray-400">Pressure</div>
            <div className="text-2xl font-bold text-green-400">2.5-2.8 bar</div>
          </div>
          <div className="bg-[#1e3a5f] p-4 rounded-lg">
            <div className="text-sm text-gray-400">Temperature</div>
            <div className="text-2xl font-bold text-green-400">45-55°C</div>
          </div>
          <div className="bg-[#1e3a5f] p-4 rounded-lg">
            <div className="text-sm text-gray-400">Flow Rate</div>
            <div className="text-2xl font-bold text-green-400">200-250 L/min</div>
          </div>
        </div>

        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mt-4">
          <div className="font-bold text-red-400 mb-2">⚠️ CRITICAL ALARM</div>
          <div className="text-gray-300">Pressure &lt; 2.5 bar → Engine must stop immediately</div>
        </div>
        
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 mt-4">
          <div className="font-bold text-blue-400 mb-2">⚡ POWER REQUIREMENT</div>
          <div className="text-gray-300">At least one generator must be running before starting any auxiliary equipment (pumps, compressors)</div>
        </div>
      </div>

      {/* Cooling Water */}
      <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6 mb-6">
        <h2 className="text-2xl font-bold text-cyan-400 mb-4">2. Cooling Water System</h2>
        <p className="text-gray-300 mb-4">
          <strong>Purpose:</strong> Remove excess heat from engine components
        </p>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[#1e3a5f] p-4 rounded-lg">
            <h3 className="font-bold text-white mb-2">HT Circuit</h3>
            <ul className="text-sm text-gray-300 space-y-1">
              <li>• Cools cylinders, heads, valves</li>
              <li>• Outlet Temp: 75-85°C</li>
              <li>• Flow: 150-180 m³/h</li>
            </ul>
          </div>
          <div className="bg-[#1e3a5f] p-4 rounded-lg">
            <h3 className="font-bold text-white mb-2">LT Circuit</h3>
            <ul className="text-sm text-gray-300 space-y-1">
              <li>• Cools lube oil, charge air</li>
              <li>• Outlet Temp: 35-45°C</li>
              <li>• Flow: 180-200 m³/h</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Diesel Generators */}
      <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6">
        <h2 className="text-2xl font-bold text-cyan-400 mb-4">5. Diesel Generators</h2>
        <p className="text-gray-300 mb-4">
          <strong>Purpose:</strong> Provide electrical power for ship services
        </p>

        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="bg-[#1e3a5f] p-4 rounded-lg text-center">
            <div className="text-3xl font-bold text-cyan-400">3</div>
            <div className="text-sm text-gray-400">Generators</div>
          </div>
          <div className="bg-[#1e3a5f] p-4 rounded-lg text-center">
            <div className="text-3xl font-bold text-cyan-400">750 kW</div>
            <div className="text-sm text-gray-400">Each</div>
          </div>
          <div className="bg-[#1e3a5f] p-4 rounded-lg text-center">
            <div className="text-3xl font-bold text-cyan-400">450 kW</div>
            <div className="text-sm text-gray-400">Base Load</div>
          </div>
        </div>

        <h3 className="font-semibold mb-2">Load Distribution Examples:</h3>
        <ul className="text-gray-300 space-y-2">
          <li>• 1 Generator: 60% load (450 kW)</li>
          <li>• 2 Generators: 30% each (225 kW each)</li>
          <li>• 3 Generators: 20% each (150 kW each)</li>
        </ul>
      </div>
    </div>
  );
}

function ParametersSection() {
  return (
    <div className="prose prose-invert max-w-none">
      <h1 className="text-3xl font-bold mb-6">Parameters Reference</h1>

      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 mb-6">
        <p className="text-gray-300">
          Understanding parameter ranges is critical for safe operation. This section defines normal, caution, warning, and critical levels.
        </p>
      </div>

      {/* Main Engine Parameters */}
      <h2 className="text-2xl font-bold mb-4">Main Engine Parameters</h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[#1e3a5f]">
              <th className="border border-[#2a4a6f] p-3 text-left">Parameter</th>
              <th className="border border-[#2a4a6f] p-3 text-center bg-green-500/20">Normal</th>
              <th className="border border-[#2a4a6f] p-3 text-center bg-yellow-500/20">Caution</th>
              <th className="border border-[#2a4a6f] p-3 text-center bg-orange-500/20">Warning</th>
              <th className="border border-[#2a4a6f] p-3 text-center bg-red-500/20">Critical</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-[#2a4a6f] p-3 font-semibold">RPM</td>
              <td className="border border-[#2a4a6f] p-3 text-center">80-90</td>
              <td className="border border-[#2a4a6f] p-3 text-center">95-100</td>
              <td className="border border-[#2a4a6f] p-3 text-center">100-110</td>
              <td className="border border-[#2a4a6f] p-3 text-center">&gt;110</td>
            </tr>
            <tr className="bg-[#0f1f3a]">
              <td className="border border-[#2a4a6f] p-3 font-semibold">Load (%)</td>
              <td className="border border-[#2a4a6f] p-3 text-center">60-80</td>
              <td className="border border-[#2a4a6f] p-3 text-center">80-90</td>
              <td className="border border-[#2a4a6f] p-3 text-center">90-95</td>
              <td className="border border-[#2a4a6f] p-3 text-center">&gt;95</td>
            </tr>
            <tr>
              <td className="border border-[#2a4a6f] p-3 font-semibold">Cylinder Temp (°C)</td>
              <td className="border border-[#2a4a6f] p-3 text-center">380-450</td>
              <td className="border border-[#2a4a6f] p-3 text-center">450-480</td>
              <td className="border border-[#2a4a6f] p-3 text-center">480-520</td>
              <td className="border border-[#2a4a6f] p-3 text-center">&gt;520</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Lube Oil Parameters */}
      <h2 className="text-2xl font-bold mt-8 mb-4">Lube Oil Parameters</h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[#1e3a5f]">
              <th className="border border-[#2a4a6f] p-3 text-left">Parameter</th>
              <th className="border border-[#2a4a6f] p-3 text-center bg-green-500/20">Normal</th>
              <th className="border border-[#2a4a6f] p-3 text-center bg-yellow-500/20">Caution</th>
              <th className="border border-[#2a4a6f] p-3 text-center bg-orange-500/20">Warning</th>
              <th className="border border-[#2a4a6f] p-3 text-center bg-red-500/20">Critical</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-[#2a4a6f] p-3 font-semibold">Pressure (bar)</td>
              <td className="border border-[#2a4a6f] p-3 text-center">3.5-4.0</td>
              <td className="border border-[#2a4a6f] p-3 text-center">3.0-3.5</td>
              <td className="border border-[#2a4a6f] p-3 text-center">2.5-3.0</td>
              <td className="border border-[#2a4a6f] p-3 text-center">&lt;2.5</td>
            </tr>
            <tr className="bg-[#0f1f3a]">
              <td className="border border-[#2a4a6f] p-3 font-semibold">Temperature (°C)</td>
              <td className="border border-[#2a4a6f] p-3 text-center">45-55</td>
              <td className="border border-[#2a4a6f] p-3 text-center">55-60</td>
              <td className="border border-[#2a4a6f] p-3 text-center">60-65</td>
              <td className="border border-[#2a4a6f] p-3 text-center">&gt;65</td>
            </tr>
            <tr>
              <td className="border border-[#2a4a6f] p-3 font-semibold">Flow Rate (L/min)</td>
              <td className="border border-[#2a4a6f] p-3 text-center">220-250</td>
              <td className="border border-[#2a4a6f] p-3 text-center">200-220</td>
              <td className="border border-[#2a4a6f] p-3 text-center">180-200</td>
              <td className="border border-[#2a4a6f] p-3 text-center">&lt;180</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function InterlocksSection() {
  return (
    <div className="prose prose-invert max-w-none">
      <h1 className="text-3xl font-bold mb-6">Safety Interlocks</h1>

      <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-6 mb-6">
        <h2 className="text-xl font-bold text-amber-400 mb-2">What are Interlocks?</h2>
        <p className="text-gray-300">
          <strong>Interlocks</strong> are automatic safety systems that prevent equipment from starting or force it to stop 
          if unsafe conditions exist. They protect both equipment and personnel.
        </p>
      </div>

      <h2 className="text-2xl font-bold mb-4">Main Engine Interlocks</h2>
      <p className="text-gray-300 mb-6">
        The main engine <strong className="text-red-400">CANNOT START</strong> unless all these conditions are met:
      </p>

      {/* Interlock Cards */}
      <div className="space-y-4">
        <div className="bg-[#0f1f3a] border-l-4 border-red-500 p-6">
          <h3 className="text-lg font-bold text-red-400 mb-2">1. Lube Oil Pressure Interlock</h3>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-gray-400">Condition</div>
              <div className="text-white font-semibold">Pressure ≥ 2.5 bar</div>
            </div>
            <div>
              <div className="text-gray-400">Reason</div>
              <div className="text-white">Prevents bearing damage</div>
            </div>
            <div>
              <div className="text-gray-400">Action Required</div>
              <div className="text-white">Start lube oil pump</div>
            </div>
          </div>
        </div>

        <div className="bg-[#0f1f3a] border-l-4 border-red-500 p-6">
          <h3 className="text-lg font-bold text-red-400 mb-2">2. Cooling Water Interlock</h3>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-gray-400">Condition</div>
              <div className="text-white font-semibold">HT & LT pumps running</div>
            </div>
            <div>
              <div className="text-gray-400">Reason</div>
              <div className="text-white">Prevents overheating</div>
            </div>
            <div>
              <div className="text-gray-400">Action Required</div>
              <div className="text-white">Start both pumps</div>
            </div>
          </div>
        </div>

        <div className="bg-[#0f1f3a] border-l-4 border-red-500 p-6">
          <h3 className="text-lg font-bold text-red-400 mb-2">3. Starting Air Interlock</h3>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-gray-400">Condition</div>
              <div className="text-white font-semibold">Pressure ≥ 25 bar</div>
            </div>
            <div>
              <div className="text-gray-400">Reason</div>
              <div className="text-white">Insufficient air can't turn engine</div>
            </div>
            <div>
              <div className="text-gray-400">Action Required</div>
              <div className="text-white">Run air compressor</div>
            </div>
          </div>
        </div>

        <div className="bg-[#0f1f3a] border-l-4 border-red-500 p-6">
          <h3 className="text-lg font-bold text-red-400 mb-2">4. Fuel Oil Interlock</h3>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-gray-400">Condition</div>
              <div className="text-white font-semibold">Fuel pump running</div>
            </div>
            <div>
              <div className="text-gray-400">Reason</div>
              <div className="text-white">Engine needs fuel to run</div>
            </div>
            <div>
              <div className="text-gray-400">Action Required</div>
              <div className="text-white">Start fuel oil pump</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProceduresSection() {
  return (
    <div className="prose prose-invert max-w-none">
      <h1 className="text-3xl font-bold mb-6">Operating Procedures</h1>

      <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-6">
        <p className="text-gray-300">
          <strong className="text-red-400">IMPORTANT:</strong> Follow sequences exactly. Skipping steps can damage equipment.
        </p>
      </div>

      <h2 className="text-2xl font-bold mb-4">Main Engine Startup Sequence</h2>

      {/* Step by step */}
      <div className="space-y-4">
        <div className="bg-[#0f1f3a] border border-cyan-500/30 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 bg-cyan-500 rounded-full flex items-center justify-center font-bold">1</div>
            <h3 className="text-lg font-bold">Start Lube Oil Pump</h3>
          </div>
          <ul className="text-gray-300 space-y-1 ml-11">
            <li>• Click START on Lube Oil Pump</li>
            <li>• Wait for pressure to reach 2.7 bar (~30 seconds)</li>
            <li>• Verify green "RUNNING" status</li>
            <li>• <strong>Note:</strong> Generator must be running first for power</li>
          </ul>
        </div>

        <div className="bg-[#0f1f3a] border border-cyan-500/30 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 bg-cyan-500 rounded-full flex items-center justify-center font-bold">2</div>
            <h3 className="text-lg font-bold">Start Cooling Water Pumps</h3>
          </div>
          <ul className="text-gray-300 space-y-1 ml-11">
            <li>• Click START on HT Cooling Pump</li>
            <li>• Wait for flow to stabilize (~20 seconds)</li>
            <li>• Click START on LT Cooling Pump</li>
            <li>• Wait for flow to stabilize (~20 seconds)</li>
          </ul>
        </div>

        <div className="bg-[#0f1f3a] border border-cyan-500/30 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 bg-cyan-500 rounded-full flex items-center justify-center font-bold">3</div>
            <h3 className="text-lg font-bold">Start Fuel Oil Pump</h3>
          </div>
          <ul className="text-gray-300 space-y-1 ml-11">
            <li>• Click START on Fuel Oil Pump</li>
            <li>• Wait for pressure to reach 6.5 bar (~25 seconds)</li>
            <li>• Verify fuel temperature is correct</li>
          </ul>
        </div>

        <div className="bg-[#0f1f3a] border border-cyan-500/30 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 bg-cyan-500 rounded-full flex items-center justify-center font-bold">4</div>
            <h3 className="text-lg font-bold">Start Main Engine</h3>
          </div>
          <ul className="text-gray-300 space-y-1 ml-11">
            <li>• Click START on Main Engine</li>
            <li>• Engine will crank for 5-10 seconds</li>
            <li>• RPM will gradually increase to 85 RPM (~2 minutes)</li>
            <li>• Load will build to 75% (~2 minutes)</li>
            <li>• Monitor all parameters</li>
          </ul>
        </div>
      </div>

      <h2 className="text-2xl font-bold mt-8 mb-4">Emergency Shutdown</h2>
      <div className="bg-red-500/10 border border-red-500 p-6">
        <p className="text-gray-300 mb-4">
          Use <strong className="text-red-400">EMERGENCY STOP</strong> button ONLY in emergencies:
        </p>
        <ul className="text-gray-300 space-y-2">
          <li>• Fire</li>
          <li>• Severe vibration</li>
          <li>• Loss of lube oil pressure</li>
          <li>• Excessive temperature</li>
          <li>• Personnel safety</li>
        </ul>
        <p className="text-amber-400 mt-4 font-semibold">
          Effect: Stops ALL equipment immediately (no cool-down period)
        </p>
      </div>
    </div>
  );
}

function TroubleshootingSection() {
  return (
    <div className="prose prose-invert max-w-none">
      <h1 className="text-3xl font-bold mb-6">Troubleshooting Guide</h1>

      <h2 className="text-2xl font-bold mb-4">Main Engine Won't Start</h2>
      <p className="text-gray-300 mb-4">
        <strong>Symptom:</strong> Clicking START shows interlock warnings
      </p>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[#1e3a5f]">
              <th className="border border-[#2a4a6f] p-3 text-left">Interlock Message</th>
              <th className="border border-[#2a4a6f] p-3 text-left">Cause</th>
              <th className="border border-[#2a4a6f] p-3 text-left">Solution</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-[#2a4a6f] p-3">Lube oil pressure too low</td>
              <td className="border border-[#2a4a6f] p-3">Pump not running or pressure &lt; 2.5 bar</td>
              <td className="border border-[#2a4a6f] p-3 text-cyan-400">Start lube oil pump, wait 30 seconds</td>
            </tr>
            <tr className="bg-[#0f1f3a]">
              <td className="border border-[#2a4a6f] p-3">Cooling pumps not running</td>
              <td className="border border-[#2a4a6f] p-3">HT or LT pump stopped</td>
              <td className="border border-[#2a4a6f] p-3 text-cyan-400">Start both cooling pumps</td>
            </tr>
            <tr>
              <td className="border border-[#2a4a6f] p-3">Starting air pressure low</td>
              <td className="border border-[#2a4a6f] p-3">Pressure &lt; 25 bar</td>
              <td className="border border-[#2a4a6f] p-3 text-cyan-400">Run air compressor</td>
            </tr>
            <tr className="bg-[#0f1f3a]">
              <td className="border border-[#2a4a6f] p-3">Fuel oil pump not running</td>
              <td className="border border-[#2a4a6f] p-3">Pump stopped</td>
              <td className="border border-[#2a4a6f] p-3 text-cyan-400">Start fuel oil pump</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 className="text-2xl font-bold mt-8 mb-4">Lube Oil Pressure Drops During Operation</h2>
      <div className="space-y-4">
        <div className="bg-[#0f1f3a] border-l-4 border-amber-500 p-4">
          <div className="font-bold text-amber-400 mb-2">Possible Causes:</div>
          <ul className="text-gray-300 space-y-1">
            <li>1. Pump failure → Switch to standby pump</li>
            <li>2. Filter clogged → Change filter</li>
            <li>3. Oil leak → Check piping, stop engine if severe</li>
            <li>4. Low oil level → Add oil to sump</li>
          </ul>
        </div>

        <div className="bg-red-500/10 border border-red-500 p-4">
          <div className="font-bold text-red-400 mb-2">⚠️ IMMEDIATE ACTION</div>
          <div className="text-gray-300">If pressure &lt; 2.5 bar, STOP ENGINE immediately</div>
        </div>
      </div>

      <h2 className="text-2xl font-bold mt-8 mb-4">High Cylinder Temperature</h2>
      <div className="space-y-4">
        <div className="bg-[#0f1f3a] border-l-4 border-amber-500 p-4">
          <div className="font-bold text-amber-400 mb-2">Possible Causes:</div>
          <ul className="text-gray-300 space-y-1">
            <li>1. Fuel injection timing incorrect → Adjust timing</li>
            <li>2. Cooling water flow low → Check pump, clean coolers</li>
            <li>3. Fuel quality poor → Switch to better fuel</li>
            <li>4. Exhaust valve leaking → Inspect and repair</li>
          </ul>
        </div>

        <div className="bg-red-500/10 border border-red-500 p-4">
          <div className="font-bold text-red-400 mb-2">⚠️ IMMEDIATE ACTION</div>
          <div className="text-gray-300">If temp &gt; 520°C, reduce load or stop engine</div>
        </div>
      </div>
    </div>
  );
}

function GlossarySection({ searchTerm }: { searchTerm: string }) {
  const glossaryTerms = [
    { term: 'Bar', definition: 'Unit of pressure (1 bar ≈ 14.5 PSI ≈ 100 kPa)', category: 'Units' },
    { term: 'Bore', definition: 'Cylinder diameter', category: 'Engine' },
    { term: 'Crankcase', definition: 'Housing containing crankshaft and bearings', category: 'Engine' },
    { term: 'Crosshead', definition: 'Connection between piston rod and connecting rod (two-stroke engines)', category: 'Engine' },
    { term: 'Cylinder Liner', definition: 'Replaceable sleeve inside cylinder providing wear surface for piston', category: 'Engine' },
    { term: 'Dead Center', definition: 'Top Dead Center (TDC) - Piston at highest point; Bottom Dead Center (BDC) - Piston at lowest point', category: 'Engine' },
    { term: 'Fuel Injector', definition: 'Device that sprays fuel into cylinder at high pressure', category: 'Fuel System' },
    { term: 'Piston Crown', definition: 'Top surface of piston exposed to combustion', category: 'Engine' },
    { term: 'Piston Rings', definition: 'Compression Rings seal combustion gases; Oil Rings control lubrication', category: 'Engine' },
    { term: 'Scavenge Air', definition: 'Fresh air pushed into cylinder to remove exhaust gases', category: 'Engine' },
    { term: 'Stroke', definition: 'Distance piston travels from TDC to BDC', category: 'Engine' },
    { term: 'Turbocharger', definition: 'Exhaust-driven air compressor that increases engine power', category: 'Engine' },
    { term: 'Auxiliary Engine', definition: 'Diesel generator providing electrical power', category: 'Systems' },
    { term: 'Bunker', definition: "Ship's fuel storage or the act of refueling", category: 'Operations' },
    { term: 'Day Tank', definition: 'Daily fuel supply tank', category: 'Fuel System' },
    { term: 'Heat Exchanger', definition: 'Device transferring heat between fluids without mixing them', category: 'Systems' },
    { term: 'MCR', definition: 'Maximum Continuous Rating - Maximum power engine can produce continuously', category: 'Parameters' },
    { term: 'Purifier', definition: 'Centrifugal separator removing water and solids from fuel/oil', category: 'Systems' },
    { term: 'RPM', definition: 'Revolutions Per Minute - Engine rotational speed', category: 'Parameters' },
    { term: 'Scavenge Fire', definition: 'Fire in scavenge air spaces (serious emergency)', category: 'Safety' },
    { term: 'Sump', definition: 'Oil collection reservoir', category: 'Lube Oil' },
    { term: 'Viscosity', definition: 'Oil thickness/resistance to flow', category: 'Parameters' },
    { term: 'Ahead', definition: 'Forward direction', category: 'Operations' },
    { term: 'Astern', definition: 'Reverse direction', category: 'Operations' },
    { term: 'Ballast', definition: 'Water carried for ship stability', category: 'Operations' },
    { term: 'Maneuvering', definition: 'Operating in restricted waters (harbor, canal)', category: 'Operations' },
    { term: 'Sea Speed', definition: 'Normal cruising speed in open water', category: 'Operations' },
    { term: 'Standby', definition: 'Ready for immediate use', category: 'Operations' },
    { term: 'UMS', definition: 'Unmanned Machinery Space - Engine room operating without continuous manning', category: 'Operations' },
  ];

  const filteredTerms = glossaryTerms.filter(item =>
    item.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.definition.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const categories = Array.from(new Set(filteredTerms.map(t => t.category)));

  return (
    <div className="prose prose-invert max-w-none">
      <h1 className="text-3xl font-bold mb-6">Marine Terminology Glossary</h1>

      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 mb-6">
        <p className="text-gray-300">
          {filteredTerms.length} terms {searchTerm && `matching "${searchTerm}"`}
        </p>
      </div>

      {categories.map(category => {
        const categoryTerms = filteredTerms.filter(t => t.category === category);
        return (
          <div key={category} className="mb-8">
            <h2 className="text-2xl font-bold mb-4 text-cyan-400">{category}</h2>
            <div className="space-y-3">
              {categoryTerms.map(item => (
                <div key={item.term} className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-4">
                  <div className="font-bold text-lg text-white mb-1">{item.term}</div>
                  <div className="text-gray-300">{item.definition}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
