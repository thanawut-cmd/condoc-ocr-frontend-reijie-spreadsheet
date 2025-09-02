import React from 'react';
import { Workspace, User } from '../App';
import { SimpleFileIcon } from './icons/SimpleFileIcon';
import Header from './Header';

interface WorkspaceSelectionPageProps {
  workspaces: Workspace[];
  onConfirmWorkspace: (workspaceId: string) => void;
  user: User;
  t: (key: string, vars?: Record<string, string | number>) => string;
  onLogout: () => void;
  isLoading?: boolean;
  error?: string | null;
}

const WorkspaceSelectionPage: React.FC<WorkspaceSelectionPageProps> = ({ 
  workspaces, 
  onConfirmWorkspace, 
  user, 
  t, 
  onLogout,
  isLoading = false,
  error = null
}) => {
  return (
    <div className="relative w-full h-full bg-[#F2F2F7] flex flex-col overflow-hidden">
      <Header
        title=""
        user={user}
        onLogout={onLogout}
        showCredits={false}
        t={t}
      />

      {/* Main Content */}
      <main className="p-4 flex-1 overflow-y-auto no-scrollbar">
        <h1 className="text-2xl font-bold text-black mb-4 px-2">{t('workspaceSelection.title')}</h1>
        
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
          <div className="space-y-3">
            {workspaces.map(workspace => {
            const totalProjects = workspace.projects.length;
            const totalDocuments = workspace.projects.reduce((sum, project) => sum + project.items.length, 0);
            
            return (
              <div 
                key={workspace.id} 
                onClick={() => onConfirmWorkspace(workspace.id)} 
                className="bg-white rounded-xl p-4 shadow-sm cursor-pointer active:bg-gray-100 transition-colors border-l-[6px] border-blue-400"
              >
                <div className="flex items-center mb-2">
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold mr-3"
                    style={{ backgroundColor: '#007AFF' }}
                  >
                    {workspace.name.charAt(0)}
                  </div>
                  <h2 className="text-lg font-semibold text-black">{workspace.name}</h2>
                </div>
                
                <div className="flex items-center justify-between text-gray-500 mt-3 pt-3 border-t border-gray-100 text-sm">
                  <div className="flex items-center">
                    <span>{totalProjects} โปรเจค</span>
                  </div>
                  <div className="flex items-center">
                    <SimpleFileIcon />
                    <span className="ml-1.5">{totalDocuments} เอกสาร</span>
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        )}
      </main>
    </div>
  );
};

export default WorkspaceSelectionPage;