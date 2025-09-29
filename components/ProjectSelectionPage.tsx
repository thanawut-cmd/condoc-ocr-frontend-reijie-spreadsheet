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
  credits?: number;
}

const ProjectSelectionPage: React.FC<ProjectSelectionPageProps> = ({ projects, onConfirmProject, user, t, onLogout, credits }) => {
  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F2F2F7]">
      <Header
        title=""
        user={user}
        onLogout={onLogout}
        credits={credits}
        t={t}
      />

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto no-scrollbar">
        <div className="p-4">
          <h1 className="text-2xl font-bold text-black mb-4 px-2">{t('projectSelection.title')}</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
            {projects.map(project => (
              <div 
                key={project.id} 
                onClick={() => onConfirmProject(project.id, false)} 
                className="bg-white rounded-xl p-4 shadow-sm cursor-pointer hover:shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 border-l-[6px] border-blue-400"
              >
                <div className="flex-grow">
                  <h2 className="text-lg font-semibold text-black truncate">{project.name}</h2>
                  {project.description && (
                    <p className="text-sm text-gray-600 mt-1 line-clamp-2">{project.description}</p>
                  )}
                </div>
                <div className="flex items-center justify-between text-gray-500 mt-3 pt-3 border-t border-gray-100 text-sm">
                  <div className="flex items-center">
                    <span className="truncate">{project.lastUsed}</span>
                  </div>
                  <div className="flex items-center flex-shrink-0">
                    <SimpleFileIcon />
                    <span className="ml-1.5">{t('homePage.docCount', { count: project.items.length })}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProjectSelectionPage;