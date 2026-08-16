import { useState, useMemo, useEffect } from 'react';
import { useProject } from '../state/ProjectContext';
import { ToolCard } from '../components/shared/ToolCard';
import type { ToolCardProps } from '../components/shared/ToolCard';
import { Link } from 'react-router-dom';

const ALL_TOOLS: (ToolCardProps & { category: 'print' | 'document', keywords: string[] })[] = [
  {
    id: 'passport-photos',
    title: 'ID & Passport Photos',
    description: 'Select standard document templates and arrange them for 10x15cm paper.',
    path: '/tools/passport-photos',
    colorClass: 'indigo',
    category: 'print',
    keywords: ['id', 'passport', 'visa', 'photo', 'picture', 'print'],
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
      </svg>
    ),
  },
  {
    id: 'photo-layout',
    title: 'Photo Layout',
    description: 'Print 4 different photos in a perfect grid on various sheet sizes.',
    path: '/tools/photo-layout',
    colorClass: 'emerald',
    category: 'print',
    keywords: ['photo', 'custom', 'layout', 'print', 'freestyle', 'grid', 'quarters'],
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6a2 2 0 012-2h4a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h4a2 2 0 012 2v4a2 2 0 01-2 2h-4a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h4a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4zm10 0a2 2 0 012-2h4a2 2 0 012 2v4a2 2 0 01-2 2h-4a2 2 0 01-2-2v-4z" />
      </svg>
    ),
  },
  {
    id: 'national-id',
    title: 'National ID Card',
    description: 'Layout front and back ID scans perfectly onto 10x15cm paper.',
    path: '/tools/national-id',
    colorClass: 'indigo',
    category: 'print',
    keywords: ['national', 'id', 'card', 'front', 'back', 'scan', 'print'],
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-3.75a2.812 2.812 0 11-5.625 0 2.812 2.812 0 015.625 0z" />
      </svg>
    ),
  },
  {
    id: 'cbc-portfolio',
    title: 'CBC Portfolio',
    description: 'Build custom multi-page student portfolios for CBC on standard A4 paper.',
    path: '/tools/cbc-portfolio',
    colorClass: 'amber',
    category: 'document',
    keywords: ['cbc', 'portfolio', 'student', 'school', 'document', 'a4', 'worksheet'],
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
      </svg>
    ),
  },
  {
    id: 'cv-generator',
    title: 'CV Generator',
    description: 'Build and export a professional resume with multiple formats.',
    path: '/tools/cv-generator',
    colorClass: 'cyan',
    category: 'document',
    keywords: ['cv', 'resume', 'job', 'application', 'document'],
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
];

export function ToolHubScreen() {
  const { state } = useProject();
  const [searchQuery, setSearchQuery] = useState('');
  const [recentToolIds, setRecentToolIds] = useState<string[]>([]);

  // Load recently used tools on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('printedbyben_recent_tools');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setRecentToolIds(parsed);
        }
      }
    } catch (e) {
      console.error('Failed to load recent tools', e);
    }
  }, []);

  // Compute filtered tools
  const filteredTools = useMemo(() => {
    if (!searchQuery.trim()) return ALL_TOOLS;
    const q = searchQuery.toLowerCase().trim();
    return ALL_TOOLS.filter((tool) => 
      tool.title.toLowerCase().includes(q) || 
      tool.description.toLowerCase().includes(q) ||
      tool.keywords.some(kw => kw.includes(q))
    );
  }, [searchQuery]);

  const printTools = filteredTools.filter(t => t.category === 'print');
  const documentTools = filteredTools.filter(t => t.category === 'document');
  const recentTools = recentToolIds
    .map(id => ALL_TOOLS.find(t => t.id === id))
    .filter((t): t is typeof ALL_TOOLS[0] => t !== undefined && filteredTools.includes(t))
    .slice(0, 5); // max 5

  const hasProject = state.present !== null;
  // TODO: we could store what tool a project belongs to, for now just link to passport-photos
  // since that's the only one producing a state.project currently.
  const continuePath = '/tools/passport-photos';
  const continueToolName = 'ID & Passport Photos';

  return (
    <div className="flex-1 overflow-y-auto pb-24">
      {/* Search Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 py-8 sm:py-12">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 mb-4">
            Every tool you need to print and build.
          </h1>
          
          <div className="relative max-w-2xl">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for tools (e.g. 'passport', 'national id')"
              className="block w-full pl-11 pr-4 py-4 border border-slate-300 rounded-xl leading-5 bg-slate-50 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-all shadow-sm"
            />
          </div>

          {hasProject && (
            <div className="mt-6 flex items-center gap-3">
              <span className="text-sm text-slate-500">Unsaved work found:</span>
              <Link
                to={continuePath}
                className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full transition-colors"
              >
                Continue: {continueToolName} &rarr;
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {filteredTools.length === 0 ? (
          <div className="text-center py-20">
            <div className="mx-auto w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-400">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-slate-900">No tools found</h3>
            <p className="text-slate-500 mt-1">Try adjusting your search terms.</p>
          </div>
        ) : (
          <div className="space-y-12">
            
            {/* Recently Used (only if there is data and we aren't searching heavily) */}
            {recentTools.length > 0 && searchQuery.length < 2 && (
              <section>
                <div className="flex items-center mb-4">
                  <h2 className="text-lg font-bold text-slate-900">Recently used</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {recentTools.map((tool) => (
                    <ToolCard key={`recent-${tool.id}`} {...tool} />
                  ))}
                </div>
              </section>
            )}

            {/* Print Tools */}
            {printTools.length > 0 && (
              <section>
                <div className="flex items-center mb-4 border-b border-slate-200 pb-2">
                  <h2 className="text-lg font-bold text-slate-900">Print Tools</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {printTools.map((tool) => (
                    <ToolCard key={tool.id} {...tool} />
                  ))}
                </div>
              </section>
            )}

            {/* Document Builder */}
            {documentTools.length > 0 && (
              <section>
                <div className="flex items-center mb-4 border-b border-slate-200 pb-2">
                  <h2 className="text-lg font-bold text-slate-900">Document Builder</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {documentTools.map((tool) => (
                    <ToolCard key={tool.id} {...tool} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
