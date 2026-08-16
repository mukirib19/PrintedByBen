import { useProject } from '../../state/ProjectContext';

export function UndoRedoControls() {
  const { state, dispatch } = useProject();

  const canUndo = state.past.length > 0;
  const canRedo = state.future.length > 0;

  return (
    <div className="flex items-center gap-1">
      <button
        onClick={() => dispatch({ type: 'UNDO' })}
        disabled={!canUndo}
        className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 disabled:text-slate-300 disabled:bg-transparent disabled:cursor-not-allowed transition-colors"
        aria-label="Undo"
        title="Undo"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
        </svg>
      </button>
      
      <button
        onClick={() => dispatch({ type: 'REDO' })}
        disabled={!canRedo}
        className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 disabled:text-slate-300 disabled:bg-transparent disabled:cursor-not-allowed transition-colors"
        aria-label="Redo"
        title="Redo"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" />
        </svg>
      </button>
    </div>
  );
}
