


import React, { useMemo } from 'react';
import { Workspace } from '../App';
import { CheckIcon } from './icons/CheckIcon';
import { ProjectIcon } from './icons/ProjectIcon';

interface ProfileDropdownProps {
  workspaces: Workspace[];
  currentWorkspaceId?: string;
  currentProjectId?: string;
  onSwitch: (workspaceId: string, projectId: string) => void;
  onClose: () => void;
  t: (key: string) => string;
}

const ProfileDropdown: React.FC<ProfileDropdownProps> = ({ 
    workspaces, 
    currentWorkspaceId,
    currentProjectId,
    onSwitch, 
    onClose,
    t
}) => {
  const allProjects = useMemo(() => {
    return workspaces.flatMap(ws => 
        ws.projects.map(p => ({
            ...p,
            workspaceId: ws.id,
            workspaceName: ws.name,
        }))
    );
  }, [workspaces]);

  return (
    <div className="absolute top-full mt-2 w-[300px] left-0 bg-white rounded-xl shadow-2xl border border-gray-200 z-10 overflow-hidden flex flex-col">
      <div className="flex-grow overflow-y-auto max-h-96 no-scrollbar">
          <div>
            <div className="p-3 border-b border-gray-200">
                <h3 className="font-semibold text-base text-gray-800">{t('sidebar.switchProject')}</h3>
            </div>
             <div className="p-2">
              <div className="space-y-1">
                {allProjects.length > 0 ? allProjects.map(p => (
                  <button
                    key={p.id}
                    onClick={() => {
                        onSwitch(p.workspaceId, p.id);
                        onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 p-2 rounded-md text-left text-base hover:bg-gray-100"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="flex-shrink-0">
                        {p.icon || <ProjectIcon className="h-5 w-5 text-gray-400" />}
                      </div>
                      <div className="overflow-hidden">
                          <span className="font-medium truncate leading-tight">{p.name}</span>
                      </div>
                    </div>
                    {p.workspaceId === currentWorkspaceId && p.id === currentProjectId && <CheckIcon />}
                  </button>
                )) : (
                  <p className="text-sm text-gray-400 px-2 py-3 text-center">No projects available.</p>
                )}
              </div>
            </div>
          </div>
      </div>
    </div>
  );
};

export default ProfileDropdown;