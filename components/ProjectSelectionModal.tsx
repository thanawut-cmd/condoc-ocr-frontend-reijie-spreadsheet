import React from 'react';
import { Project, User } from '../App';
import { SimpleFileIcon } from './icons/SimpleFileIcon';
import Header from './Header';

interface ProjectSelectionPageProps {
  projects: Project[];
  onConfirmProject: (projectId: string, setAsDefault: boolean) => void;
  user: User;
  t: (key: string, vars?: Record<string, string | number>) => string;
  onLogout: () => void;
  onBack?: () => void;
  credits?: number;
}

const ProjectSelectionPage: React.FC<ProjectSelectionPageProps> = ({ projects, onConfirmProject, user, t, onLogout, onBack, credits }) => {
  return (
    <div className="relative w-full h-full bg-[#F2F2F7] flex flex-col overflow-hidden">
      <Header
        title=""
        user={user}
        onLogout={onLogout}
        showCredits={true}
        credits={credits}
        t={t}
        onBack={onBack}
      />

      {/* Main Content */}
      <main className="p-4 flex-1 overflow-y-auto no-scrollbar">
        <h1 className="text-2xl font-bold text-black mb-4 px-2">{t('projectSelection.title')}</h1>
        <div className="space-y-3">
          {projects.map(project => (
            <div 
              key={project.id} 
              onClick={() => onConfirmProject(project.id, false)} 
              className="bg-white rounded-xl p-4 shadow-sm cursor-pointer active:bg-gray-100 transition-colors border-l-[6px] border-gray-300"
            >
              <h2 className="text-lg font-semibold text-black">{project.name}</h2>
              {project.description && (
                <p className="text-sm text-gray-500 mt-1">{project.description}</p>
              )}
              <div className="flex items-center justify-between text-gray-500 mt-3 pt-3 border-t border-gray-100 text-sm">
                <div className="flex items-center">
                    <span>{project.lastUsed}</span>
                </div>
                <div className="flex items-center">
                    <SimpleFileIcon />
                    <span className="ml-1.5">{project.items.length} เอกสาร</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default ProjectSelectionPage;