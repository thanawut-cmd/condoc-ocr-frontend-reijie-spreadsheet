import React from 'react';
import { Project, User } from '../App';
import { SimpleFileIcon } from './icons/SimpleFileIcon';
import MainHeader from './Header';
import AppFooter from './AppFooter';

interface ProjectSelectionPageProps {
  projects: Project[];
  onConfirmProject: (projectId: string, setAsDefault: boolean) => void;
  user: User;
  t: (key: string, vars?: Record<string, string | number>) => string;
  onLogout: () => void;
  onBack?: () => void;
  credits?: number;
  workspaceId?: string;
  onLogoClick?: () => void;
}

const ProjectSelectionPage: React.FC<ProjectSelectionPageProps> = ({ projects, onConfirmProject, user, t, onLogout, onBack, credits, workspaceId, onLogoClick }) => {
  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F2F2F7]">
      <div className="flex-1 min-h-0 flex flex-col">
        <MainHeader
          title=""
          user={user}
          onLogout={onLogout}
          showCredits={true}
          credits={credits}
          workspaceId={workspaceId}
          t={t}
          onBack={onBack}
          onLogoClick={onLogoClick}
          useFullLogo
        />

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto no-scrollbar">
        <div className="p-4 md:py-8">
            <h1 className="text-2xl md:text-3xl font-bold text-black mb-4 md:mb-6 text-center">{t('projectSelection.title')}</h1>
            <div className="max-w-6xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
              {projects.map(project => (
                <div
                  key={project.id}
                  onClick={() => onConfirmProject(project.id, false)}
                  className="bg-white rounded-xl py-3 pr-3 pl-2 shadow-sm cursor-pointer hover:shadow-md transition-shadow duration-200 border-l-[6px] border-blue-400"
                >
                  <div className="flex-grow">
                    <h2 className="text-lg font-semibold text-black truncate">{project.name}</h2>
                    {project.description && (
                      <p className="text-sm text-gray-600 mt-1 line-clamp-2">{project.description}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-gray-500 mt-3 pt-3 border-t border-gray-100 text-sm">
                    <div className="flex items-center">
                        <span className="text-sm text-gray-400">สร้าง: </span>
                        <span className="ml-1 truncate">{project.lastUsed}</span>
                    </div>
                    <div className="flex items-center flex-shrink-0 border border-gray-200 rounded-md px-2 py-1">
                        <SimpleFileIcon />
                        <span className="ml-1.5">{t('homePage.docCount', { count: project.documentCount || 0 })}</span>
                    </div>
                  </div>
                </div>
              ))}
              </div>
            </div>
        </div>
      </main>
      </div>
      <AppFooter />
    </div>
  );
};

export default ProjectSelectionPage;
