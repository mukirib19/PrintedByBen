import { createContext, useContext, useReducer, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { Project, Sheet, Slot, ImageAsset, CropTransform, DocumentSpec, SheetOrientation, WorksheetConfig } from '../types';
import { createSheet, createQuadrantSheet } from '../engine/layoutEngine';
import { saveProject, loadProject, clearProject } from './persistence';

// ── State shape ────────────────────────────────────────────────

export interface ProjectState {
  past: Project[];
  present: Project | null;
  future: Project[];
  
  // Ephemeral view state (persists per session, not per project history step)
  activeSheetIndex: number;
  activeSlotId: string | null;
  editingSlotId: string | null;
  showBleedOverlay: boolean;
  cutGuidesVisible: boolean;
  borderVisible: boolean;
  orientation: SheetOrientation;
}

const initialState: ProjectState = {
  past: [],
  present: null,
  future: [],
  activeSheetIndex: 0,
  activeSlotId: null,
  editingSlotId: null,
  showBleedOverlay: false,
  cutGuidesVisible: true,
  borderVisible: false,
  orientation: 'portrait',
};

// ── Actions ────────────────────────────────────────────────────

export type Action =
  | { type: 'CREATE_PROJECT'; spec: DocumentSpec; orientation?: SheetOrientation | 'auto' }
  | { type: 'CREATE_QUADRANT_PROJECT'; widthMm: number; heightMm: number }
  | { type: 'LOAD_PROJECT'; project: Project }
  | { type: 'CLEAR_PROJECT' }
  | { type: 'ADD_IMAGE'; image: ImageAsset }
  | { type: 'ASSIGN_IMAGE_TO_SLOT'; slotId: string; imageId: string | null }
  | { type: 'UPDATE_SLOT_CROP'; slotId: string; crop: CropTransform }
  | { type: 'APPLY_TO_ALL'; sourceSlotId: string }
  | { type: 'TOGGLE_BLEED_OVERLAY' }
  | { type: 'TOGGLE_CUT_GUIDES' }
  | { type: 'TOGGLE_BORDER' }
  | { type: 'SET_ACTIVE_SLOT'; slotId: string | null }
  | { type: 'SET_EDITING_SLOT'; slotId: string | null }
  | { type: 'SET_ORIENTATION'; orientation: SheetOrientation; spec: DocumentSpec }
  | { type: 'SET_SHEET_SIZE'; widthMm: number; heightMm: number }
  | { type: 'SET_ID_SHEET_SIZE'; widthMm: number; heightMm: number; spec: DocumentSpec }
  | { type: 'UPDATE_WORKSHEET_TEXT'; header?: string; subheader?: string; pageNumberingEnabled?: boolean }
  | { type: 'UPDATE_SLOT_LABEL'; slotId: string; label: string }
  | { type: 'SET_WORKSHEET_TEMPLATE'; templateId: string; layoutTemplate: WorksheetConfig['layoutTemplate']; customConfig?: WorksheetConfig['customConfig'] }
  | { type: 'SET_CV_TEMPLATE' }
  | { type: 'UPDATE_CV_CONTACT'; field: keyof NonNullable<Project['cvConfig']>['contactInfo']; value: string }
  | { type: 'UPDATE_CV_FIELD'; field: 'role' | 'personalProfile'; value: string }
  | { type: 'UPDATE_CV_LIST'; listName: 'languages' | 'skills' | 'hobbies'; value: string[] }
  | { type: 'ADD_CV_ENTRY'; section: 'education' | 'experience'; entry: any }
  | { type: 'UPDATE_CV_ENTRY'; section: 'education' | 'experience'; id: string; field: string; value: string }
  | { type: 'REMOVE_CV_ENTRY'; section: 'education' | 'experience'; id: string }
  | { type: 'UNDO' }
  | { type: 'REDO' };

// ── Helpers ────────────────────────────────────────────────────

function updateSlotInSheets(sheets: Sheet[], slotId: string, updater: (slot: Slot) => Slot): Sheet[] {
  return sheets.map((sheet) => ({
    ...sheet,
    slots: sheet.slots.map((slot) => (slot.id === slotId ? updater(slot) : slot)),
  }));
}

function findSlotInSheets(sheets: Sheet[], slotId: string): Slot | undefined {
  for (const sheet of sheets) {
    const found = sheet.slots.find((s) => s.id === slotId);
    if (found) return found;
  }
  return undefined;
}

function stampUpdatedAt(project: Project): Project {
  return { ...project, updatedAt: new Date().toISOString() };
}

// Helper to handle standard undoable state updates
function pushState(state: ProjectState, newProject: Project): ProjectState {
  if (!state.present) return { ...state, present: newProject };
  return {
    ...state,
    past: [...state.past, state.present].slice(-20), // keep last 20 states
    present: newProject,
    future: [],
  };
}

// ── Reducer ────────────────────────────────────────────────────

function reducer(state: ProjectState, action: Action): ProjectState {
  switch (action.type) {
    case 'CREATE_QUADRANT_PROJECT': {
      const { sheet, layout } = createQuadrantSheet(action.widthMm, action.heightMm);
      const project: Project = {
        id: uuidv4(),
        templateId: 'photo_layout',
        sheets: [sheet],
        images: [],
        orientation: layout.orientation,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return {
        ...state,
        past: [],
        present: project,
        future: [],
        activeSheetIndex: 0,
        activeSlotId: null,
        editingSlotId: null,
        orientation: layout.orientation,
      };
    }

    case 'CREATE_PROJECT': {
      const orientPref = action.orientation ?? 'auto';
      const { sheet, layout } = createSheet(action.spec, orientPref);
      const project: Project = {
        id: uuidv4(),
        templateId: action.spec.id,
        sheets: [sheet],
        images: [],
        orientation: layout.orientation,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      // We don't push to past here since it's a new project
      return {
        ...state,
        past: [],
        present: project,
        future: [],
        activeSheetIndex: 0,
        activeSlotId: null,
        editingSlotId: null,
        orientation: layout.orientation,
      };
    }

    case 'LOAD_PROJECT': {
      return {
        ...state,
        past: [],
        present: action.project,
        future: [],
        activeSheetIndex: 0,
        activeSlotId: null,
        editingSlotId: null,
        orientation: action.project.orientation ?? 'portrait',
      };
    }

    case 'CLEAR_PROJECT': {
      clearProject();
      return { ...initialState };
    }

    case 'ADD_IMAGE': {
      if (!state.present) return state;
      const updatedProject = stampUpdatedAt({
        ...state.present,
        images: [...state.present.images, action.image],
      });

      // Auto-assign to first empty slot on the active sheet
      const activeSheet = updatedProject.sheets[state.activeSheetIndex];
      if (activeSheet) {
        const firstEmpty = activeSheet.slots.find((s) => !s.imageId);
        if (firstEmpty) {
          updatedProject.sheets = updateSlotInSheets(
            updatedProject.sheets,
            firstEmpty.id,
            (slot) => ({ ...slot, imageId: action.image.id }),
          );
        }
      }
      return pushState(state, updatedProject);
    }

    case 'ASSIGN_IMAGE_TO_SLOT': {
      if (!state.present) return state;
      const updatedProject = stampUpdatedAt({
        ...state.present,
        sheets: updateSlotInSheets(state.present.sheets, action.slotId, (slot) => ({
          ...slot,
          imageId: action.imageId,
          ...(action.imageId === null ? { crop: { offsetXmm: 0, offsetYmm: 0, zoom: 1.0, rotationDeg: 0 } } : {})
        })),
      });
      return pushState(state, updatedProject);
    }

    case 'UPDATE_SLOT_CROP': {
      if (!state.present) return state;
      // Depending on usage, updating crop dynamically might push too many states to history.
      // In a real app we might debounce this or only push on drop. 
      // Assuming this is used mostly on dragEnd / button clicks.
      const updatedProject = stampUpdatedAt({
        ...state.present,
        sheets: updateSlotInSheets(state.present.sheets, action.slotId, (slot) => ({
          ...slot,
          crop: action.crop,
        })),
      });
      return pushState(state, updatedProject);
    }

    case 'APPLY_TO_ALL': {
      if (!state.present) return state;
      const sourceSlot = findSlotInSheets(state.present.sheets, action.sourceSlotId);
      if (!sourceSlot || !sourceSlot.imageId) return state;

      const newSheets = state.present.sheets.map((sheet) => ({
        ...sheet,
        slots: sheet.slots.map((slot) => ({
          ...slot,
          imageId: sourceSlot.imageId,
          crop: { ...sourceSlot.crop },
        })),
      }));

      return pushState(state, stampUpdatedAt({ ...state.present, sheets: newSheets }));
    }

    case 'TOGGLE_BLEED_OVERLAY': {
      return { ...state, showBleedOverlay: !state.showBleedOverlay };
    }

    case 'TOGGLE_CUT_GUIDES': {
      return { ...state, cutGuidesVisible: !state.cutGuidesVisible };
    }

    case 'SET_ACTIVE_SLOT': {
      return { ...state, activeSlotId: action.slotId, editingSlotId: null };
    }

    case 'SET_EDITING_SLOT': {
      return { ...state, editingSlotId: action.slotId };
    }

    case 'SET_ORIENTATION': {
      if (!state.present) return state;
      const { sheet, layout } = createSheet(action.spec, action.orientation);

      const oldSlots = state.present.sheets.flatMap((s) => s.slots);
      const populatedSlots = oldSlots.filter((s) => s.imageId);

      sheet.slots.forEach((newSlot, i) => {
        if (i < populatedSlots.length) {
          newSlot.imageId = populatedSlots[i].imageId;
          newSlot.crop = { ...populatedSlots[i].crop };
        }
      });

      const newProject = stampUpdatedAt({
        ...state.present,
        sheets: [sheet],
        orientation: layout.orientation,
      });

      const nextState = pushState(state, newProject);
      return {
        ...nextState,
        orientation: layout.orientation,
        activeSlotId: null,
        editingSlotId: null,
      };
    }

    case 'SET_SHEET_SIZE': {
      if (!state.present) return state;
      
      // Specifically for the Quadrant (Photo Layout) tool where sheet size changes dynamically
      const marginMm = 3;
      const gutterMm = 3;
      const usableW = action.widthMm - 2 * marginMm;
      const usableH = action.heightMm - 2 * marginMm;
      const photoW = (usableW - gutterMm) / 2;
      const photoH = (usableH - gutterMm) / 2;

      // Duplicate the first sheet and rewrite the slot dimensions but strictly KEEP images
      const sheet = state.present.sheets[state.activeSheetIndex];
      if (!sheet) return state;

      const newSlots = sheet.slots.map((slot, index) => {
        const row = Math.floor(index / 2);
        const col = index % 2;
        return {
          ...slot,
          xMm: marginMm + col * (photoW + gutterMm),
          yMm: marginMm + row * (photoH + gutterMm),
          widthMm: photoW,
          heightMm: photoH,
          // crop stays the same, Konva's cover-fit calculation handles the physical rescaling gracefully
        };
      });

      const newSheet = {
        ...sheet,
        widthMm: action.widthMm,
        heightMm: action.heightMm,
        slots: newSlots,
      };

      const newProject = stampUpdatedAt({
        ...state.present,
        sheets: state.present.sheets.map((s, i) => i === state.activeSheetIndex ? newSheet : s),
      });

      return pushState(state, newProject);
    }

    case 'SET_ID_SHEET_SIZE': {
      if (!state.present) return state;

      // Mathematically regenerate the grid for the specific sheet size
      const sheetSize = { widthMm: action.widthMm, heightMm: action.heightMm };
      // National ID cards typically want landscape orientation on the card itself, 
      // but let's let layoutEngine's auto logic decide the best sheet orientation 
      // for fitting the maximum number of cards.
      const { sheet, layout } = createSheet(action.spec, 'auto', sheetSize);

      const oldSlots = state.present.sheets.flatMap((s) => s.slots);
      const populatedSlots = oldSlots.filter((s) => s.imageId);

      // Remap populated slots to the new grid sequentially
      sheet.slots.forEach((newSlot, i) => {
        if (i < populatedSlots.length) {
          newSlot.imageId = populatedSlots[i].imageId;
          newSlot.crop = { ...populatedSlots[i].crop };
        }
      });

      const newProject = stampUpdatedAt({
        ...state.present,
        sheets: [sheet],
        orientation: layout.orientation,
        templateId: action.spec.id,
      });

      const nextState = pushState(state, newProject);
      return {
        ...nextState,
        orientation: layout.orientation,
        activeSlotId: null,
        editingSlotId: null,
      };
    }

    case 'UPDATE_WORKSHEET_TEXT': {
      if (!state.present || !state.present.worksheet) return state;
      const newProject = stampUpdatedAt({
        ...state.present,
        worksheet: {
          ...state.present.worksheet,
          headerText: action.header ?? state.present.worksheet.headerText,
          subheaderText: action.subheader ?? state.present.worksheet.subheaderText,
          pageNumberingEnabled: action.pageNumberingEnabled ?? state.present.worksheet.pageNumberingEnabled,
        }
      });
      return pushState(state, newProject);
    }

    case 'UPDATE_SLOT_LABEL': {
      if (!state.present) return state;
      const newProject = stampUpdatedAt({
        ...state.present,
        sheets: updateSlotInSheets(state.present.sheets, action.slotId, (slot) => ({
          ...slot,
          label: action.label,
        })),
      });
      return pushState(state, newProject);
    }

    case 'SET_WORKSHEET_TEMPLATE': {
      // Used to create or switch worksheet layouts while preserving items
      const oldSlots = state.present ? state.present.sheets.flatMap((s) => s.slots) : [];
      const populatedSlots = oldSlots.filter((s) => s.imageId || s.label);
      
      const newConfig: WorksheetConfig = {
        headerText: state.present?.worksheet?.headerText || 'Types of Invertebrates',
        subheaderText: state.present?.worksheet?.subheaderText || 'Look carefully at the pictures below. Can you match the pictures to the name?',
        pageNumberingEnabled: state.present?.worksheet?.pageNumberingEnabled ?? false,
        layoutTemplate: action.layoutTemplate,
        customConfig: action.customConfig,
      };

      // Determine slot count based on template. We'll default to some logical numbers, 
      // or rely on the customConfig if provided. For non-custom templates, we might generate 
      // a fixed number of slots (e.g. 8 for Grid Labels, 4 for Cascade, 4 for Two-Row, etc).
      // We'll generate 12 slots by default to ensure we have enough room for preserved images.
      const slotCount = action.customConfig ? (action.customConfig.rows * action.customConfig.cols) : 12;
      
      const newSlots: Slot[] = Array.from({ length: slotCount }).map((_, i) => {
        const existing = populatedSlots[i];
        return {
          id: uuidv4(),
          xMm: 0, // Ignored in Worksheet flow layout
          yMm: 0,
          widthMm: 0,
          heightMm: 0,
          imageId: existing ? existing.imageId : null,
          crop: existing ? { ...existing.crop } : { offsetXmm: 0, offsetYmm: 0, zoom: 1.0, rotationDeg: 0 },
          label: existing ? existing.label : '',
          locked: false,
        };
      });

      const sheet: Sheet = {
        id: uuidv4(),
        widthMm: 210, // Default A4
        heightMm: 297,
        slots: newSlots,
      };

      const project: Project = {
        id: state.present?.id || uuidv4(),
        templateId: action.templateId,
        sheets: [sheet],
        images: state.present?.images || [],
        orientation: 'portrait',
        worksheet: newConfig,
        createdAt: state.present?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // If there's an existing state, this is a template switch, so push to history.
      // If no state, this is a creation, just set it as present.
      if (state.present) {
        return pushState(state, project);
      } else {
        return {
          ...state,
          past: [],
          present: project,
          future: [],
          activeSheetIndex: 0,
          activeSlotId: null,
          editingSlotId: null,
          orientation: 'portrait',
        };
      }
    }

    case 'TOGGLE_BORDER': {
      return { ...state, borderVisible: !state.borderVisible };
    }

    case 'UNDO': {
      if (state.past.length === 0 || !state.present) return state;
      const previous = state.past[state.past.length - 1];
      const newPast = state.past.slice(0, state.past.length - 1);
      return {
        ...state,
        past: newPast,
        present: previous,
        future: [state.present, ...state.future],
      };
    }

    case 'REDO': {
      if (state.future.length === 0 || !state.present) return state;
      const next = state.future[0];
      const newFuture = state.future.slice(1);
      return {
        ...state,
        past: [...state.past, state.present],
        present: next,
        future: newFuture,
      };
    }

    case 'SET_CV_TEMPLATE': {
      if (!state.present) return state;
      return pushState(state, {
        ...state.present,
        templateId: 'cv_generator',
        worksheet: undefined,
        sheets: [], // CVs don't use fixed physical sheets, they use flow layout
        cvConfig: state.present.cvConfig || {
          contactInfo: { fullName: '', phoneNumber: '', email: '', linkedIn: '', portfolio: '', github: '' },
          role: '',
          personalProfile: '',
          languages: [],
          skills: [],
          hobbies: [],
          education: [],
          experience: []
        }
      } as Project);
    }
    case 'UPDATE_CV_CONTACT': {
      if (!state.present || !state.present.cvConfig) return state;
      return pushState(state, {
        ...state.present,
        cvConfig: {
          ...state.present.cvConfig,
          contactInfo: {
            ...state.present.cvConfig.contactInfo,
            [action.field]: action.value
          }
        }
      } as Project);
    }
    case 'UPDATE_CV_FIELD': {
      if (!state.present || !state.present.cvConfig) return state;
      return pushState(state, {
        ...state.present,
        cvConfig: {
          ...state.present.cvConfig,
          [action.field]: action.value
        }
      } as Project);
    }
    case 'UPDATE_CV_LIST': {
      if (!state.present || !state.present.cvConfig) return state;
      return pushState(state, {
        ...state.present,
        cvConfig: {
          ...state.present.cvConfig,
          [action.listName]: action.value
        }
      } as Project);
    }
    case 'ADD_CV_ENTRY': {
      if (!state.present || !state.present.cvConfig) return state;
      return pushState(state, {
        ...state.present,
        cvConfig: {
          ...state.present.cvConfig,
          [action.section]: [...state.present.cvConfig[action.section], action.entry]
        }
      } as Project);
    }
    case 'UPDATE_CV_ENTRY': {
      if (!state.present || !state.present.cvConfig) return state;
      const list = state.present.cvConfig[action.section] as any[];
      return pushState(state, {
        ...state.present,
        cvConfig: {
          ...state.present.cvConfig,
          [action.section]: list.map(item => item.id === action.id ? { ...item, [action.field]: action.value } : item)
        }
      } as Project);
    }
    case 'REMOVE_CV_ENTRY': {
      if (!state.present || !state.present.cvConfig) return state;
      const list = state.present.cvConfig[action.section] as any[];
      return pushState(state, {
        ...state.present,
        cvConfig: {
          ...state.present.cvConfig,
          [action.section]: list.filter(item => item.id !== action.id)
        }
      } as Project);
    }
    default:
      return state;
  }
}

// ── Context ────────────────────────────────────────────────────

interface ProjectContextValue {
  state: ProjectState;
  dispatch: React.Dispatch<Action>;
}

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Load saved project on mount
  useEffect(() => {
    const saved = loadProject();
    if (saved) {
      dispatch({ type: 'LOAD_PROJECT', project: saved });
    }
  }, []);

  // Debounced auto-save on every state change
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!state.present) return;

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(() => {
      if (state.present) {
        saveProject(state.present);
      }
    }, 500);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [state.present]);

  return (
    <ProjectContext.Provider value={{ state, dispatch }}>
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error('useProject must be used within a ProjectProvider');
  return ctx;
}
