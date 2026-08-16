import { Link } from 'react-router-dom';

export interface ToolCardProps {
  id: string;
  title: string;
  description: string;
  path: string;
  icon: React.ReactNode;
  colorClass: string; // e.g. "indigo", "emerald"
}

export function ToolCard({ title, description, path, icon, colorClass }: ToolCardProps) {
  // Map our simple color strings to tailwind classes since dynamic string interpolation 
  // for tailwind colors doesn't always work if they get purged.
  const bgClasses: Record<string, string> = {
    indigo: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100',
    amber: 'bg-amber-50 text-amber-600 group-hover:bg-amber-100',
  };
  const borderClasses: Record<string, string> = {
    indigo: 'hover:border-indigo-300',
    emerald: 'hover:border-emerald-300',
    amber: 'hover:border-amber-300',
  };

  const iconBgClass = bgClasses[colorClass] || bgClasses.indigo;
  const cardBorderClass = borderClasses[colorClass] || borderClasses.indigo;

  return (
    <Link
      to={path}
      className={`group block p-6 bg-white border border-slate-200 rounded-xl shadow-soft hover:shadow-soft-lg transition-all text-left ${cardBorderClass}`}
    >
      <div className="flex items-start gap-4">
        <div className={`flex-shrink-0 p-3 rounded-lg transition-colors ${iconBgClass}`}>
          {icon}
        </div>
        <div>
          <h2 className="text-xl font-semibold text-slate-900 mb-1">
            {title}
          </h2>
          <p className="text-slate-600 text-sm">
            {description}
          </p>
        </div>
      </div>
    </Link>
  );
}
