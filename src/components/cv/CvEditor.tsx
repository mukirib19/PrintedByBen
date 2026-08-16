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
      alert("No suggestion found for this role — try a standard title like 'Accountant', 'Software Developer', 'Teacher', or 'Customer Service'.");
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
      <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        className="w-full bg-white border border-slate-300 text-slate-900 text-xs rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-2 transition-all outline-none"
      />
    </div>
  );

  return (
    <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-6">
      
      {/* Contact Info */}
      <section className="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 border-b border-slate-200 pb-2">
          Contact Details
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
          <InputRow label="Full Name" value={localContact.fullName} onChange={(v: string) => setLocalContact({ ...localContact, fullName: v })} onBlur={() => handleContactBlur('fullName')} placeholder="e.g. John Kamau Doe" />
          <InputRow label="Phone Number" value={localContact.phoneNumber} onChange={(v: string) => setLocalContact({ ...localContact, phoneNumber: v })} onBlur={() => handleContactBlur('phoneNumber')} placeholder="e.g. +254 712 345 678" />
          <InputRow label="Email Address" value={localContact.email} onChange={(v: string) => setLocalContact({ ...localContact, email: v })} onBlur={() => handleContactBlur('email')} placeholder="e.g. john@example.com" />
          <InputRow label="LinkedIn (Optional)" value={localContact.linkedIn} onChange={(v: string) => setLocalContact({ ...localContact, linkedIn: v })} onBlur={() => handleContactBlur('linkedIn')} placeholder="linkedin.com/in/username" />
          <InputRow label="Portfolio (Optional)" value={localContact.portfolio} onChange={(v: string) => setLocalContact({ ...localContact, portfolio: v })} onBlur={() => handleContactBlur('portfolio')} placeholder="yourwebsite.com" />
          <InputRow label="GitHub (Optional)" value={localContact.github} onChange={(v: string) => setLocalContact({ ...localContact, github: v })} onBlur={() => handleContactBlur('github')} placeholder="github.com/username" />
        </div>
      </section>

      {/* Target Role & Profile */}
      <section className="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 border-b border-slate-200 pb-2">
          Target Role & Summary
        </h3>
        <InputRow label="Target Job Title" value={localRole} onChange={setLocalRole} onBlur={handleRoleBlur} placeholder="e.g. Accountant, Software Developer, Teacher" />
        
        <div className="mb-2">
          <div className="flex justify-between items-center mb-1.5">
            <label className="block text-xs font-semibold text-slate-700">Professional Summary</label>
            <button 
              onClick={handleSuggestProfile}
              disabled={!localRole.trim()}
              className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold px-2.5 py-1 rounded-lg border border-indigo-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span>Suggest Profile</span>
            </button>
          </div>
          <textarea
            value={localProfile}
            onChange={(e) => setLocalProfile(e.target.value)}
            onBlur={handleProfileBlur}
            placeholder="Write a concise executive summary of your background, strengths and career goals..."
            className="w-full bg-white border border-slate-300 text-slate-900 text-xs rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-2.5 transition-all outline-none min-h-[90px] leading-relaxed"
          />
        </div>
      </section>

      {/* Lists (Skills, Languages, Interests) */}
      <section className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-200 pb-2">
          Skills, Languages & Interests
        </h3>

        {(['skills', 'languages', 'hobbies'] as const).map(listName => (
          <div key={listName} className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 capitalize">{listName}</label>
            <div className="flex flex-wrap gap-1.5 min-h-6">
              {cvConfig[listName].map((item, idx) => (
                <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-200 text-slate-800 text-xs font-medium rounded-md shadow-xs">
                  <span>{item}</span>
                  <button onClick={() => handleRemoveList(listName, idx)} className="text-slate-400 hover:text-rose-600 font-bold ml-1">×</button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 pt-1">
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
                className="flex-1 bg-white border border-slate-300 text-slate-900 text-xs rounded-lg px-2.5 py-1.5 outline-none focus:border-indigo-500"
              />
              <button 
                onClick={() => handleAddList(listName, listName === 'skills' ? newSkill : listName === 'languages' ? newLanguage : newHobby, listName === 'skills' ? setNewSkill : listName === 'languages' ? setNewLanguage : setNewHobby)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                Add
              </button>
            </div>
          </div>
        ))}
      </section>

      {/* Experience */}
      <section className="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="flex justify-between items-center mb-3 border-b border-slate-200 pb-2">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Work Experience</h3>
          <button onClick={() => handleAddEntry('experience')} className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1">
            <span>+</span> Add Position
          </button>
        </div>
        <div className="space-y-3">
          {cvConfig.experience.map((entry: CVExperienceEntry) => (
            <div key={entry.id} className="bg-white p-3.5 rounded-xl border border-slate-200 relative group shadow-xs">
              <button onClick={() => dispatch({ type: 'REMOVE_CV_ENTRY', section: 'experience', id: entry.id })} className="absolute top-2.5 right-2.5 text-slate-400 hover:text-rose-500 transition-colors p-1" title="Delete entry">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2 pr-6">
                <input type="text" placeholder="Organization / Company" defaultValue={entry.organization} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'experience', id: entry.id, field: 'organization', value: e.target.value })} className="w-full text-xs font-medium border-b border-slate-200 px-1 py-1 outline-none focus:border-indigo-500" />
                <input type="text" placeholder="Job Title / Role" defaultValue={entry.role} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'experience', id: entry.id, field: 'role', value: e.target.value })} className="w-full text-xs font-medium border-b border-slate-200 px-1 py-1 outline-none focus:border-indigo-500" />
                <input type="text" placeholder="Period (e.g. 2021 - Present)" defaultValue={entry.period} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'experience', id: entry.id, field: 'period', value: e.target.value })} className="w-full text-xs border-b border-slate-200 px-1 py-1 outline-none focus:border-indigo-500" />
                <input type="text" placeholder="Referee Details (Optional)" defaultValue={entry.referees} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'experience', id: entry.id, field: 'referees', value: e.target.value })} className="w-full text-xs border-b border-slate-200 px-1 py-1 outline-none focus:border-indigo-500" />
              </div>
              <textarea placeholder="Duties, responsibilities, key achievements..." defaultValue={entry.duties} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'experience', id: entry.id, field: 'duties', value: e.target.value })} className="w-full text-xs border border-slate-200 rounded-lg p-2 outline-none focus:border-indigo-500 min-h-[60px]" />
            </div>
          ))}
          {cvConfig.experience.length === 0 && <div className="text-center text-xs text-slate-500 italic py-3">No work experience listed yet.</div>}
        </div>
      </section>

      {/* Education */}
      <section className="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="flex justify-between items-center mb-3 border-b border-slate-200 pb-2">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Education</h3>
          <button onClick={() => handleAddEntry('education')} className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1">
            <span>+</span> Add Education
          </button>
        </div>
        <div className="space-y-3">
          {cvConfig.education.map((entry: CVEducationEntry) => (
            <div key={entry.id} className="bg-white p-3.5 rounded-xl border border-slate-200 relative group shadow-xs">
              <button onClick={() => dispatch({ type: 'REMOVE_CV_ENTRY', section: 'education', id: entry.id })} className="absolute top-2.5 right-2.5 text-slate-400 hover:text-rose-500 transition-colors p-1" title="Delete entry">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pr-6">
                <input type="text" placeholder="Institution / University" defaultValue={entry.school} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'education', id: entry.id, field: 'school', value: e.target.value })} className="w-full text-xs font-medium border-b border-slate-200 px-1 py-1 outline-none focus:border-indigo-500" />
                <input type="text" placeholder="Certificate / Degree / Diploma" defaultValue={entry.qualification} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'education', id: entry.id, field: 'qualification', value: e.target.value })} className="w-full text-xs font-medium border-b border-slate-200 px-1 py-1 outline-none focus:border-indigo-500" />
                <input type="text" placeholder="Graduation Year / Period" defaultValue={entry.period} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'education', id: entry.id, field: 'period', value: e.target.value })} className="w-full text-xs border-b border-slate-200 px-1 py-1 outline-none focus:border-indigo-500" />
                <input type="text" placeholder="Referee (Optional)" defaultValue={entry.referee} onBlur={(e) => dispatch({ type: 'UPDATE_CV_ENTRY', section: 'education', id: entry.id, field: 'referee', value: e.target.value })} className="w-full text-xs border-b border-slate-200 px-1 py-1 outline-none focus:border-indigo-500" />
              </div>
            </div>
          ))}
          {cvConfig.education.length === 0 && <div className="text-center text-xs text-slate-500 italic py-3">No education entries listed yet.</div>}
        </div>
      </section>

    </div>
  );
}
