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
      <main className="flex-1 overflow-y-auto p-6">
        <div className="w-full max-w-5xl mx-auto min-h-full flex flex-col justify-center">
            <h1 className="text-4xl font-bold text-gray-800 mb-8 text-center">{t('projectSelection.title')}</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map(project => (
                <div 
                  key={project.id} 
                  onClick={() => onConfirmProject(project.id, false)} 
                  className="bg-white rounded-2xl p-6 shadow-sm cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all duration-200 border border-gray-200 flex flex-col"
                >
                  <div className="flex-grow">
                    <h2 className="text-xl font-bold text-gray-900">{project.name}</h2>
                    {project.description && (
                      <p className="text-base text-gray-600 mt-2 min-h-[4rem]">{project.description}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-gray-500 mt-4 pt-4 border-t border-gray-100 text-sm">
                    <div className="flex items-center">
                        <span className="truncate">{project.lastUsed}</span>
                    </div>
                    <div className="flex items-center flex-shrink-0">
                        <SimpleFileIcon />
                        <span className="ml-1.5">{t('homePage.docCount', { count: project.documentCount || 0 })}</span>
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