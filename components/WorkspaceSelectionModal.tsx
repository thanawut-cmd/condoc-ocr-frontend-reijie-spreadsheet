import React from 'react';
import { Workspace, User } from '../App';
import MainHeader from './Header';
import AppFooter from './AppFooter';

interface WorkspaceSelectionPageProps {
  workspaces: Workspace[];
  onConfirmWorkspace: (workspaceId: string) => void;
  user: User;
  t: (key: string, vars?: Record<string, string | number>) => string;
  onLogout: () => void;
  credits?: number;
  isLoading?: boolean;
  error?: string | null;
}

const WorkspaceSelectionPage: React.FC<WorkspaceSelectionPageProps> = ({
  workspaces,
  onConfirmWorkspace,
  user,
  t,
  onLogout,
  credits,
  isLoading = false,
  error = null
}) => {
  return (
    <div className="relative min-h-screen w-full bg-[#F2F2F7] flex flex-col overflow-hidden">
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <MainHeader
          title=""
          user={user}
          onLogout={onLogout}
          showCredits={true}
          credits={credits}
          t={t}
          useFullLogo={false}
        />

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto no-scrollbar">
        <div className="p-4 md:py-8">
          <h1 className="text-2xl md:text-3xl font-bold text-black mb-4 md:mb-6 text-center">{t('workspaceSelection.title')}</h1>
          
          <div className="max-w-6xl mx-auto">
            {isLoading && (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
                <span className="ml-3 text-gray-600">{t('loading')}</span>
              </div>
            )}
            
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <p className="text-red-600">{error}</p>
              </div>
            )}
            
            {!isLoading && !error && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
              {workspaces.map(workspace => {
              const totalProjects = workspace.projects.length;
              const totalDocuments = workspace.projects.reduce((sum, project) => sum + project.items.length, 0);
              
              return (
                <div
                  key={workspace.id}
                  onClick={() => onConfirmWorkspace(workspace.id)}
                  className="bg-white rounded-lg p-5 md:rounded-xl md:p-4 shadow-sm cursor-pointer hover:shadow-md transition-shadow duration-200 border-l-[6px] md:border-l-[6px] border-blue-400"
                >
                  <div className="flex items-center">
                    <div 
                      className="w-12 h-12 md:w-10 md:h-10 rounded-full flex items-center justify-center text-white font-semibold mr-3.5 md:mr-3 flex-shrink-0 text-lg md:text-base"
                      style={{ backgroundColor: '#007AFF' }}
                    >
                      {workspace.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 className="text-lg md:text-lg font-semibold text-black truncate">{workspace.name}</h2>
                      <div className="text-gray-500 text-base md:text-sm">
                        {totalProjects} โปรเจค
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
              </div>
            )}
          </div>
        </div>
      </main>
      </div>
      <AppFooter />
    </div>
  );
};

export default WorkspaceSelectionPage;
