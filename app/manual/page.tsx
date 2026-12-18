'use client';

import { useState } from 'react';
import Image from 'next/image';
import { BookOpen, Search, ChevronRight } from 'lucide-react';
import { SAFETY_THRESHOLDS } from '@/lib/thresholds';

const SECTION_SEARCH_INDEX: { id: string; title: string; keywords: string }[] = [
  {
    id: 'introduction',
    title: 'Introduction',
    keywords: 'man b&w 6s50me-c bore stroke mcr two-stroke low-speed specifications learning objectives',
  },
  {
    id: 'engine-diagram',
    title: 'Engine Diagram',
    keywords: '3d skeletal diagram pistons crankshaft turbocharger fuel injection cooling jackets exhaust manifold',
  },
  {
    id: 'main-engine',
    title: 'Main Engine System',
    keywords: 'cylinder piston rings liner head crankshaft bearings crosshead thrust turbocharger common rail',
  },
  {
    id: 'auxiliary',
    title: 'Auxiliary Systems',
    keywords: 'lube oil pressure flow cooling water ht lt diesel generators 750 kw 440v load sharing',
  },
  {
    id: 'parameters',
    title: 'Parameters Reference',
    keywords: 'thresholds normal caution warning critical rpm cylinder temp exhaust scavenge air lube oil',
  },
  {
    id: 'interlocks',
    title: 'Safety Interlocks',
    keywords: 'interlocks lube oil 2.5 bar cooling pumps starting air 25 bar turning gear fuel oil',
  },
  {
    id: 'procedures',
    title: 'Operating Procedures',
    keywords: 'startup sequence shutdown emergency stop cool-down blackout recovery',
  },
  {
    id: 'troubleshooting',
    title: 'Troubleshooting',
    keywords: 'wont start interlock warnings pressure drops high cylinder temperature overheating',
  },
  {
    id: 'glossary',
    title: 'Marine Terminology',
    keywords: 'bar bore crankcase crosshead liner dead center injector scavenge mcr purifier ums',
  },
];

export default function ManualPage() {
  const [activeSection, setActiveSection] = useState('introduction');
  const [searchTerm, setSearchTerm] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sections = [
    { id: 'introduction', title: 'Introduction' },
    { id: 'engine-diagram', title: 'Engine Diagram' },
    { id: 'main-engine', title: 'Main Engine System' },
    { id: 'auxiliary', title: 'Auxiliary Systems' },
    { id: 'parameters', title: 'Parameters Reference' },
    { id: 'interlocks', title: 'Safety Interlocks' },
    { id: 'procedures', title: 'Operating Procedures' },
    { id: 'troubleshooting', title: 'Troubleshooting' },
    { id: 'glossary', title: 'Marine Terminology' },
  ];

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const matchingSections = normalizedQuery
    ? SECTION_SEARCH_INDEX.filter(
        s =>
          s.title.toLowerCase().includes(normalizedQuery) ||
          s.keywords.toLowerCase().includes(normalizedQuery)
      )
    : [];

  return (
    <div className="min-h-screen bg-[#070d18] text-slate-100">
      <div className="flex">
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="lg:hidden fixed bottom-4 left-4 z-50 p-3 bg-sky-600 hover:bg-sky-500 rounded-full shadow-lg"
          aria-label="Open manual navigation"
        >
          <BookOpen className="w-5 h-5 text-white" />
        </button>

        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          className={`
          fixed lg:sticky top-14 left-0 h-[calc(100vh-3.5rem)]
          w-64 bg-[#0a1322] border-r border-slate-800 p-5
          overflow-y-auto z-50 lg:z-auto
          transition-transform duration-300
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
        >
          <div className="mb-5">
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-sky-400" />
              <span>Operations Manual</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">6S50ME-C Reference</p>
          </div>

          <div className="mb-5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search sections..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-[#0d1729] border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <nav className="space-y-1">
            {sections.map(section => (
              <button
                key={section.id}
                type="button"
                onClick={() => {
                  setActiveSection(section.id);
                  setSidebarOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between ${
                  activeSection === section.id
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-500/25'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
                }`}
              >
                <span>{section.title}</span>
                {activeSection === section.id && <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            ))}
          </nav>
        </aside>

        <main className="flex-1 p-6 sm:p-8">
          <div className="max-w-3xl mx-auto space-y-6">
            {normalizedQuery && (
              <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400 mb-2">
                  Matching Manual Sections ({matchingSections.length})
                </div>
                {matchingSections.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No matching sections found for &ldquo;{searchTerm}&rdquo;.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {matchingSections.map(match => (
                      <button
                        key={match.id}
                        type="button"
                        onClick={() => setActiveSection(match.id)}
                        className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                          activeSection === match.id
                            ? 'bg-sky-600 text-white'
                            : 'bg-[#091120] border border-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        {match.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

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

function IntroductionSection() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
          Marine Engine Room Operations Manual
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Reference guide for the MAN B&amp;W 6S50ME-C two-stroke diesel propulsion plant.
        </p>
      </div>

      <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Learning Objectives
        </h2>
        <ul className="space-y-2 text-sm text-slate-300 leading-relaxed">
          <li>&bull; Understand equipment power dependencies and safety interlocks</li>
          <li>&bull; Learn canonical operating parameters, protection slowdowns, and alarms</li>
          <li>&bull; Master cold-ship startup, shutdown, and emergency blackout recovery</li>
        </ul>
      </div>

      <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5 space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Engine Specifications
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <div className="text-xs text-slate-400">Model</div>
            <div className="font-medium text-slate-100 mt-0.5">MAN B&amp;W 6S50ME-C</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Type</div>
            <div className="font-medium text-slate-100 mt-0.5">Two-stroke, Low-speed</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Cylinders</div>
            <div className="font-medium text-slate-100 mt-0.5">6 inline</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Bore &times; Stroke</div>
            <div className="font-mono text-slate-100 mt-0.5">500mm &times; 2200mm</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">MCR</div>
            <div className="font-mono text-slate-100 mt-0.5">9,480 kW @ 127 RPM</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Service Speed</div>
            <div className="font-mono text-slate-100 mt-0.5">85 RPM (67% MCR)</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EngineDiagramSection() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
          3D Skeletal Engine Diagram
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Internal arrangement and major sub-assemblies of the MAN B&amp;W 6S50ME-C.
        </p>
      </div>

      <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4">
        <Image
          src="/images/engine-diagram.png"
          alt="MAN B&W 6S50ME-C Skeletal Engine Diagram"
          width={1200}
          height={800}
          className="w-full h-auto rounded-lg"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="bg-[#0d1729] border border-slate-800 p-4 rounded-xl">
          <div className="font-medium text-sky-400 mb-1">Cylinders &amp; Pistons</div>
          <div className="text-slate-300">6 combustion chambers with reciprocating pistons</div>
        </div>
        <div className="bg-[#0d1729] border border-slate-800 p-4 rounded-xl">
          <div className="font-medium text-sky-400 mb-1">Crankshaft</div>
          <div className="text-slate-300">Main rotating shaft transmitting power to propeller</div>
        </div>
        <div className="bg-[#0d1729] border border-slate-800 p-4 rounded-xl">
          <div className="font-medium text-sky-400 mb-1">Turbocharger</div>
          <div className="text-slate-300">Exhaust-driven charge air compressor</div>
        </div>
        <div className="bg-[#0d1729] border border-slate-800 p-4 rounded-xl">
          <div className="font-medium text-sky-400 mb-1">Fuel Injection</div>
          <div className="text-slate-300">Electronically controlled common-rail system</div>
        </div>
      </div>
    </div>
  );
}

function MainEngineSection() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-50">Main Engine System</h1>

      <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-medium text-sky-400">1. Cylinder &amp; Piston Assembly</h3>
        <p className="text-sm text-slate-300 leading-relaxed">
          Converts fuel combustion energy into mechanical rotation via crosshead kinematics.
        </p>
        <ul className="space-y-1.5 text-xs text-slate-400 leading-relaxed">
          <li>&bull; <strong className="text-slate-200">Piston &amp; Rings:</strong> Seal combustion gases and regulate cylinder liner oil film</li>
          <li>&bull; <strong className="text-slate-200">Cylinder Liner:</strong> HT water-cooled replaceable wear sleeve</li>
          <li>&bull; <strong className="text-slate-200">Cylinder Cover:</strong> Houses fuel injectors, exhaust valve, and starting air valve</li>
        </ul>
      </div>

      <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5 space-y-2">
        <h3 className="text-sm font-medium text-sky-400">2. Turbocharger &amp; Scavenge Air</h3>
        <p className="text-sm text-slate-300 leading-relaxed">
          Exhaust gases drive the turbine up to ~21,000 RPM, compressing scavenge air through the
          LT air cooler into the scavenge manifold.
        </p>
      </div>
    </div>
  );
}

function AuxiliarySection() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-50">Auxiliary Systems</h1>

      <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-medium text-sky-400">1. Lube Oil System</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-[#091120] border border-slate-800 p-3.5 rounded-lg">
            <div className="text-xs text-slate-400">Normal Pressure</div>
            <div className="text-lg font-semibold font-mono text-emerald-400 mt-0.5">
              2.5&ndash;4.5 bar
            </div>
          </div>
          <div className="bg-[#091120] border border-slate-800 p-3.5 rounded-lg">
            <div className="text-xs text-slate-400">Temperature</div>
            <div className="text-lg font-semibold font-mono text-emerald-400 mt-0.5">
              45&ndash;55°C
            </div>
          </div>
          <div className="bg-[#091120] border border-slate-800 p-3.5 rounded-lg">
            <div className="text-xs text-slate-400">Flow Rate</div>
            <div className="text-lg font-semibold font-mono text-emerald-400 mt-0.5">
              200&ndash;250 L/min
            </div>
          </div>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          With the standby pump in <strong className="text-slate-100">AUTO</strong>, losing the main
          pump automatically starts the standby pump to preserve header pressure. Sustained pressure
          below 1.8 bar triggers an automatic protection shutdown.
        </p>
      </div>

      <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5 space-y-2">
        <h2 className="text-sm font-medium text-sky-400">2. 440V Diesel Generators</h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Three 750 kW synchronous generators feed the 440V / 60Hz main switchboard. At least one
          generator must be online before any auxiliary pump or compressor can run.
        </p>
      </div>
    </div>
  );
}

function ParametersSection() {
  const rows = Object.values(SAFETY_THRESHOLDS);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
          Parameters Reference
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Synchronized live with the simulator&apos;s canonical{' '}
          <code className="text-sky-400 font-mono">SAFETY_THRESHOLDS</code>.
        </p>
      </div>

      <div className="bg-[#0d1729] border border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-[#091120] border-b border-slate-800">
              <th className="p-3 text-left font-medium text-slate-300">Parameter</th>
              <th className="p-3 text-center font-medium text-emerald-400">Normal</th>
              <th className="p-3 text-center font-medium text-yellow-400">Caution</th>
              <th className="p-3 text-center font-medium text-amber-400">Warning</th>
              <th className="p-3 text-center font-medium text-rose-400">Critical</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {rows.map(t => (
              <tr key={t.parameter}>
                <td className="p-3 font-medium text-slate-100">{t.parameter}</td>
                <td className="p-3 text-center font-mono tabular-nums text-slate-300">
                  {t.normal.min}&ndash;{t.normal.max}
                </td>
                <td className="p-3 text-center font-mono tabular-nums text-slate-300">
                  {t.caution.min}&ndash;{t.caution.max}
                </td>
                <td className="p-3 text-center font-mono tabular-nums text-slate-300">
                  {t.warning.min}&ndash;{t.warning.max}
                </td>
                <td className="p-3 text-center font-mono tabular-nums text-slate-300">
                  {t.critical.min}&ndash;{t.critical.max}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function InterlocksSection() {
  const items = [
    { title: '1. Lube Oil Pressure >= 2.5 bar', detail: 'Start Main or Standby Lube Oil Pump' },
    { title: '2. HT & LT Cooling Pumps Running', detail: 'Start both HT and LT cooling water pumps' },
    { title: '3. Starting Air >= 25 bar', detail: 'Run Starting Air Compressor if below 25 bar' },
    { title: '4. Turning Gear Disengaged', detail: 'Disengage Turning Gear before cranking' },
    { title: '5. Fuel Oil Pump >= 4.0 bar', detail: 'Start Fuel Oil Pump to prime injection rail' },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-50">Safety Interlocks</h1>
        <p className="text-sm text-slate-400 mt-1">
          All five critical interlocks must be clear before starting the Main Engine.
        </p>
      </div>
      <div className="space-y-2.5">
        {items.map(item => (
          <div
            key={item.title}
            className="bg-[#0d1729] border border-slate-800 border-l-2 border-l-rose-400 p-4 rounded-xl"
          >
            <div className="text-sm font-medium text-slate-100">{item.title}</div>
            <div className="text-xs text-slate-400 mt-0.5">{item.detail}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProceduresSection() {
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
        Operating Procedures
      </h1>
      <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-medium text-sky-400">Cold Ship Startup</h3>
        <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300 leading-relaxed">
          <li>Start Generator 1 to energize the 440V main switchboard</li>
          <li>Start Lube Oil Pump and wait for header pressure &ge; 2.5 bar</li>
          <li>Start HT and LT Cooling Water Pumps</li>
          <li>Start Fuel Oil Pump and confirm &ge; 4.0 bar</li>
          <li>Verify Starting Air &ge; 25 bar and Turning Gear disengaged</li>
          <li>Start Main Engine and command desired RPM on the Engine Order Telegraph</li>
        </ol>
      </div>
      <div className="bg-[#0d1729] border border-slate-800 border-l-2 border-l-rose-400 rounded-xl p-5 space-y-2">
        <h3 className="text-sm font-medium text-rose-400">Emergency Blackout Recovery</h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          Reset faulted generators, start Generator 1 to re-energize the bus, restart essential
          pumps, parallel Generator 2, and restore propulsion.
        </p>
      </div>
    </div>
  );
}

function TroubleshootingSection() {
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
        Troubleshooting Guide
      </h1>
      <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5 space-y-1.5">
        <h3 className="text-sm font-medium text-amber-400">Main Engine Won&apos;t Start</h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          Check the Pre-Start Interlocks strip in the Control Room or the Quick Guide bar. Any
          blocking condition is highlighted with exact fix instructions.
        </p>
      </div>
      <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5 space-y-1.5">
        <h3 className="text-sm font-medium text-amber-400">Auto-Slowdown Engaged (45 RPM Cap)</h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          Engages when HT cooling exceeds 90°C or any cylinder exceeds 500°C. Verify HT cooling
          circulation, clear injector or cooler fouling faults, and allow temperatures to normalize.
        </p>
      </div>
    </div>
  );
}

function GlossarySection({ searchTerm }: { searchTerm: string }) {
  const glossaryTerms = [
    { term: 'Bar', definition: 'Unit of pressure (1 bar ≈ 14.5 PSI ≈ 100 kPa)', category: 'Units' },
    { term: 'Bore', definition: 'Cylinder diameter', category: 'Engine' },
    { term: 'Crankcase', definition: 'Housing containing crankshaft and bearings', category: 'Engine' },
    {
      term: 'Crosshead',
      definition: 'Connection between piston rod and connecting rod in two-stroke engines',
      category: 'Engine',
    },
    {
      term: 'Cylinder Liner',
      definition: 'Replaceable sleeve inside cylinder providing wear surface for piston',
      category: 'Engine',
    },
    {
      term: 'Dead Center',
      definition: 'TDC (highest piston position) and BDC (lowest piston position)',
      category: 'Engine',
    },
    {
      term: 'Fuel Injector',
      definition: 'High-pressure valve atomizing fuel into the combustion chamber',
      category: 'Fuel System',
    },
    {
      term: 'MCR',
      definition: 'Maximum Continuous Rating — continuous rated output',
      category: 'Parameters',
    },
    {
      term: 'Scavenge Air',
      definition: 'Pressurized charge air forced into cylinder to clear exhaust gases',
      category: 'Engine',
    },
    {
      term: 'Turbocharger',
      definition: 'Exhaust-driven air compressor boosting engine intake air mass',
      category: 'Engine',
    },
    {
      term: 'UMS',
      definition: 'Unmanned Machinery Space — automated monitoring & watchkeeping',
      category: 'Operations',
    },
  ];

  const filteredTerms = glossaryTerms.filter(
    item =>
      item.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.definition.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const categories = Array.from(new Set(filteredTerms.map(t => t.category)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
          Marine Terminology Glossary
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          {filteredTerms.length} terms {searchTerm && `matching "${searchTerm}"`}
        </p>
      </div>

      {categories.map(category => {
        const categoryTerms = filteredTerms.filter(t => t.category === category);
        return (
          <div key={category} className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-sky-400">
              {category}
            </h2>
            <div className="space-y-2">
              {categoryTerms.map(item => (
                <div
                  key={item.term}
                  className="bg-[#0d1729] border border-slate-800 rounded-xl p-4"
                >
                  <div className="text-sm font-medium text-slate-100">{item.term}</div>
                  <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    {item.definition}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
