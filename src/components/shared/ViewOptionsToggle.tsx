import { useProject } from '../../state/ProjectContext';

export function ViewOptionsToggle() {
  const { state, dispatch } = useProject();

  const toggleBleed = () => {
    dispatch({ type: 'TOGGLE_BLEED_OVERLAY' });
  };

  const toggleCutGuides = () => {
    dispatch({ type: 'TOGGLE_CUT_GUIDES' });
  };

  const toggleBorder = () => {
    dispatch({ type: 'TOGGLE_BORDER' });
  };

  return (
    <div>
      <h2 className="text-sm font-semibold text-slate-900 mb-3 uppercase tracking-wider">
        View Options
      </h2>
      <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
        {!state.present?.worksheet && (
          <>
            <label className="flex items-center justify-between cursor-pointer group">
          <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">
            Show Bleed & Safe Area
          </span>
          <div className="relative flex items-center justify-center">
            <input
              type="checkbox"
              className="sr-only"
              checked={state.showBleedOverlay || false}
              onChange={toggleBleed}
            />
            <div className={`w-10 h-5 rounded-full transition-colors ${state.showBleedOverlay ? 'bg-indigo-600' : 'bg-slate-300'}`}></div>
            <div className={`absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${state.showBleedOverlay ? 'translate-x-5' : 'translate-x-0'}`}></div>
          </div>
        </label>

        <label className="flex items-center justify-between cursor-pointer group">
          <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">
            Show Cut Guides
          </span>
          <div className="relative flex items-center justify-center">
            <input
              type="checkbox"
              className="sr-only"
              checked={state.cutGuidesVisible ?? true} // defaults to true
              onChange={toggleCutGuides}
            />
              <div className={`w-10 h-5 rounded-full transition-colors ${state.cutGuidesVisible ? 'bg-indigo-600' : 'bg-slate-300'}`}></div>
              <div className={`absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${state.cutGuidesVisible ? 'translate-x-5' : 'translate-x-0'}`}></div>
            </div>
          </label>
        </>
        )}

        <label className="flex items-center justify-between cursor-pointer group">
          <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">
            Show Borders
          </span>
          <div className="relative flex items-center justify-center">
            <input
              type="checkbox"
              className="sr-only"
              checked={state.borderVisible || false}
              onChange={toggleBorder}
            />
            <div className={`w-10 h-5 rounded-full transition-colors ${state.borderVisible ? 'bg-indigo-600' : 'bg-slate-300'}`}></div>
            <div className={`absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${state.borderVisible ? 'translate-x-5' : 'translate-x-0'}`}></div>
          </div>
        </label>
      </div>
    </div>
  );
}
