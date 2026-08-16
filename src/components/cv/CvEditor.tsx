import { useState, useEffect } from 'react';
import { useProject } from '../../state/ProjectContext';
import { suggestProfile } from '../../data/roleProfiles';
import { v4 as uuidv4 } from 'uuid';
import type { CVEducationEntry, CVExperienceEntry } from '../../types';

export function CvEditor() {
  const { state, dispatch } = useProject();
  const cvConfig = state.present?.cvConfig;

  // Local state for smooth typing
  const [localContact, setLocalContact] = useState(cvConfig?.contactInfo || { fullName: '', phoneNumber: '', email: '', linkedIn: '', portfolio: '', github: '' });
  const [localRole, setLocalRole] = useState(cvConfig?.role || '');
  const [localProfile, setLocalProfile] = useState(cvConfig?.personalProfile || '');
  
  // Lists
  const [newLanguage, setNewLanguage] = useState('');
  const [newSkill, setNewSkill] = useState('');
  const [newHobby, setNewHobby] = useState('');

  // Sync local state on global change (undo/redo)
  useEffect(() => {
    if (cvConfig) {
      setLocalContact(cvConfig.contactInfo);
      setLocalRole(cvConfig.role);
      setLocalProfile(cvConfig.personalProfile);
    }
  }, [cvConfig]);

  if (!cvConfig) return null;

  const handleContactBlur = (field: keyof typeof localContact) => {
    if (localContact[field] !== cvConfig.contactInfo[field]) {
      dispatch({ type: 'UPDATE_CV_CONTACT', field, value: localContact[field] });
    }
  };

  const handleRoleBlur = () => {
    if (localRole !== cvConfig.role) {
      dispatch({ type: 'UPDATE_CV_FIELD', field: 'role', value: localRole });
    }
  };

  const handleProfileBlur = () => {
    if (localProfile !== cvConfig.personalProfile) {
      dispatch({ type: 'UPDATE_CV_FIELD', field: 'personalProfile', value: localProfile });
    }
  };

  const handleSuggestProfile = () => {
    const suggestion = suggestProfile(localRole);
    if (suggestion) {
      setLocalProfile(suggestion);
      dispatch({ type: 'UPDATE_CV_FIELD', field: 'personalProfile', value: suggestion });
    } else {
      alert("No suggestion available for this role yet — write your own, or try a related job title.");
    }
  };

  const handleAddList = (listName: 'languages' | 'skills' | 'hobbies', val: string, setter: (val: string) => void) => {
    if (!val.trim()) return;
    const newList = [...cvConfig[listName], val.trim()];
    dispatch({ type: 'UPDATE_CV_LIST', listName, value: newList });
    setter('');
  };

  const handleRemoveList = (listName: 'languages' | 'skills' | 'hobbies', idx: number) => {
    const newList = cvConfig[listName].filter((_, i) => i !== idx);
    dispatch({ type: 'UPDATE_CV_LIST', listName, value: newList });
  };

  const handleAddEntry = (section: 'education' | 'experience') => {
    const entry = section === 'education' ? {
      id: uuidv4(), school: '', qualification: '', period: '', referee: ''
    } : {
      id: uuidv4(), organization: '', role: '', period: '', referees: '', duties: ''
    };
    dispatch({ type: 'ADD_CV_ENTRY', section, entry });
  };

  const InputRow = ({ label, value, onChange, onBlur, placeholder = '' }: any) => (
    <div className="mb-3">
      <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        className="w-full bg-white border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-2 transition-all outline-none"
      />
    </div>
  );

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-8">
      
      {/* CONTACT INFO */}
      <section className="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">Contact Details</h3>
        <div className="grid grid-cols-2 gap-x-4">
          <InputRow label="Full Name" value={localContact.fullName} onChange={(v: string) => setLocalContact({ ...localContact, fullName: v })} onBlur={() => handleContactBlur('fullName')} />
          <InputRow label="Phone Number" value={localContact.phoneNumber} onChange={(v: string) => setLocalContact({ ...localContact, phoneNumber: v })} onBlur={() => handleContactBlur('phoneNumber')} />
          <InputRow label="Email" value={localContact.email} onChange={(v: string) => setLocalContact({ ...localContact, email: v })} onBlur={() => handleContactBlur('email')} />
          <InputRow label="LinkedIn (Optional)" value={localContact.linkedIn} onChange={(v: string) => setLocalContact({ ...localContact, linkedIn: v })} onBlur={() => handleContactBlur('linkedIn')} />
          <InputRow label="Portfolio (Optional)" value={localContact.portfolio} onChange={(v: string) => setLocalContact({ ...localContact, portfolio: v })} onBlur={() => handleContactBlur('portfolio')} />
          <InputRow label="GitHub (Optional)" value={localContact.github} onChange={(v: string) => setLocalContact({ ...localContact, github: v })} onBlur={() => handleContactBlur('github')} />
        </div>
      </section>

      {/* ROLE & PROFILE */}
      <section className="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">Role & Profile</h3>
        <InputRow label="Target Role / Speciality" value={localRole} onChange={setLocalRole} onBlur={handleRoleBlur} placeholder="e.g. Waitress, Software Developer" />
        
        <div className="mb-3">
          <div className="flex justify-between items-center mb-1">
            <label className="block text-xs font-semibold text-slate-600">Personal Profile</label>
            <button 
              onClick={handleSuggestProfile}
              disabled={!localRole.trim()}
              className="text-xs bg-indigo-100 text-indigo-700 font-bold px-2 py-1 rounded hover:bg-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              ✨ Suggest Profile
            </button>
          </div>
          <textarea
            value={localProfile}
            onChange={(e) => setLocalProfile(e.target.value)}
            onBlur={handleProfileBlur}
            placeholder="Write a short professional summary..."
            className="w-full bg-white border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-2 transition-all outline-none min-h-[100px]"
          />
        </div>
      </section>

      {/* LISTS (Languages, Skills, Hobbies) */}
      <section className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-6">
        {(['skills', 'languages', 'hobbies'] as const).map(listName => (
          <div key={listName}>
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2 capitalize">{listName}</h3>
            <div className="flex flex-wrap gap-2 mb-2">
              {cvConfig[listName].map((item, idx) => (
                <span key={idx} className="inline-flex items-center gap-1 px-2 py-1 bg-slate-200 text-slate-800 text-xs font-medium rounded">
                  {item}
                  <button onClick={() => handleRemoveList(listName, idx)} className="text-slate-500 hover:text-red-500 ml-1">×</button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={listName === 'skills' ? newSkill : listName === 'languages' ? newLanguage : newHobby}
                onChange={(e) => listName === 'skills' ? setNewSkill(e.target.value) : listName === 'languages' ? setNewLanguage(e.target.value) : setNewHobby(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleAddList(listName, e.currentTarget.value, listName === 'skills' ? setNewSkill : listName === 'languages' ? setNewLanguage : setNewHobby);
                  }
                }}
                placeholder={`Add ${listName.replace(/s$/, '')}...`}
                className="flex-1 bg-white border border-slate-300 text-slate-900 text-sm rounded-lg px-2 py-1 outline-none focus:border-indigo-500"
              />
              <button 
                onClick={() => handleAddList(listName, listName === 'skills' ? newSkill : listName === 'languages' ? newLanguage : newHobby, listName === 'skills' ? setNewSkill : listName === 'languages' ? setNewLanguage : setNewHobby)}
                className="px-3 py-1 bg-slate-800 text-white text-xs font-bold rounded-lg hover:bg-slate-700"
              >
                Add
              </button>
            </div>
          </div>
        ))}
      </section>

      {/* EXPERIENCE */}
      <section className="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="flex justify-between items-center mb-4 border-b border-slate-200 pb-2">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Experience</h3>
          <button onClick={() => handleAddEntry('experience')} className="text-xs bg-indigo-600 text-white font-bold px-2 py-1 rounded hover:bg-indigo-700">+ Add</button>
        </div>
        <div className="space-y-4">
          {cvConfig.experience.map((entry: CVExperienceEntry) => (
            <div key={entry.id} className="bg-white p-3 rounded-lg border border-slate-200 relative group">
              <button onClick={() => dispatch({ type: 'REMOVE_CV_ENTRY', section: 'experience', id: entry.id })} className="absolute top-2 right-2 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">×</button>
              <div className="grid grid-cols-2 gap-2 mb-2 pr-6">
                <input type="text" placeholder="Organization" defaultValue={entry.organization} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'experience', id: entry.id, field: 'organization', value: e.target.value })} className="w-full text-sm border-b border-slate-200 px-1 outline-none focus:border-indigo-500" />
                <input type="text" placeholder="Role" defaultValue={entry.role} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'experience', id: entry.id, field: 'role', value: e.target.value })} className="w-full text-sm border-b border-slate-200 px-1 outline-none focus:border-indigo-500" />
                <input type="text" placeholder="Period (e.g. 2020 - Present)" defaultValue={entry.period} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'experience', id: entry.id, field: 'period', value: e.target.value })} className="w-full text-sm border-b border-slate-200 px-1 outline-none focus:border-indigo-500" />
                <input type="text" placeholder="Referees (Optional)" defaultValue={entry.referees} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'experience', id: entry.id, field: 'referees', value: e.target.value })} className="w-full text-sm border-b border-slate-200 px-1 outline-none focus:border-indigo-500" />
              </div>
              <textarea placeholder="Duties and Responsibilities..." defaultValue={entry.duties} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'experience', id: entry.id, field: 'duties', value: e.target.value })} className="w-full text-sm border border-slate-200 rounded p-2 outline-none focus:border-indigo-500 min-h-[60px]" />
            </div>
          ))}
          {cvConfig.experience.length === 0 && <div className="text-center text-sm text-slate-500 italic py-4">No experience entries yet.</div>}
        </div>
      </section>

      {/* EDUCATION */}
      <section className="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="flex justify-between items-center mb-4 border-b border-slate-200 pb-2">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Education</h3>
          <button onClick={() => handleAddEntry('education')} className="text-xs bg-indigo-600 text-white font-bold px-2 py-1 rounded hover:bg-indigo-700">+ Add</button>
        </div>
        <div className="space-y-4">
          {cvConfig.education.map((entry: CVEducationEntry) => (
            <div key={entry.id} className="bg-white p-3 rounded-lg border border-slate-200 relative group">
              <button onClick={() => dispatch({ type: 'REMOVE_CV_ENTRY', section: 'education', id: entry.id })} className="absolute top-2 right-2 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">×</button>
              <div className="grid grid-cols-2 gap-2 pr-6">
                <input type="text" placeholder="School/Institution" defaultValue={entry.school} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'education', id: entry.id, field: 'school', value: e.target.value })} className="w-full text-sm border-b border-slate-200 px-1 outline-none focus:border-indigo-500" />
                <input type="text" placeholder="Qualification" defaultValue={entry.qualification} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'education', id: entry.id, field: 'qualification', value: e.target.value })} className="w-full text-sm border-b border-slate-200 px-1 outline-none focus:border-indigo-500" />
                <input type="text" placeholder="Period" defaultValue={entry.period} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'education', id: entry.id, field: 'period', value: e.target.value })} className="w-full text-sm border-b border-slate-200 px-1 outline-none focus:border-indigo-500" />
                <input type="text" placeholder="Referee (Optional)" defaultValue={entry.referee} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'education', id: entry.id, field: 'referee', value: e.target.value })} className="w-full text-sm border-b border-slate-200 px-1 outline-none focus:border-indigo-500" />
              </div>
            </div>
          ))}
          {cvConfig.education.length === 0 && <div className="text-center text-sm text-slate-500 italic py-4">No education entries yet.</div>}
        </div>
      </section>

    </div>
  );
}
