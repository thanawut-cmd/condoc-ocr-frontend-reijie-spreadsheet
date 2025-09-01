import React, { useState } from 'react';
import { Project as Workspace } from '../App';

interface WorkspaceModalProps {
  workspaces: Workspace[];
  onConfirmWorkspace: (workspace: string, setAsDefault: boolean) => void;
}

const WorkspaceItem: React.FC<{
  workspace: Workspace;
  isSelected: boolean;
  onClick: () => void;
}> = ({ workspace, isSelected, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-4 p-3 rounded-lg text-left transition-all duration-200 border-2 ${
      isSelected
        ? 'bg-yellow-50 border-yellow-400 ring-2 ring-yellow-200'
        : 'bg-white border-gray-200 hover:bg-gray-100 hover:border-gray-300'
    }`}
  >
    <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">{workspace.icon}</div>
    <span className="font-medium text-base text-gray-800 flex-grow truncate">{workspace.name}</span>
  </button>
);


const WorkspaceModal: React.FC<WorkspaceModalProps> = ({ workspaces, onConfirmWorkspace }) => {
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
  const [setAsDefault, setSetAsDefault] = useState(false);

  const handleConfirm = () => {
    if (selectedWorkspaceId) {
      onConfirmWorkspace(selectedWorkspaceId, setAsDefault);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-sm flex flex-col gap-6">
          <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-1">Select workspace</h2>
              <p className="text-base text-gray-500">Choose a workspace to continue.</p>
          </div>

          <div className="space-y-2">
            {workspaces.map(ws => (
                <WorkspaceItem
                  key={ws.id}
                  workspace={ws}
                  isSelected={selectedWorkspaceId === ws.id}
                  onClick={() => setSelectedWorkspaceId(ws.id)}
                />
            ))}
          </div>

          <div className="pt-4 border-t border-gray-200 space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                  <input 
                      type="checkbox"
                      checked={setAsDefault}
                      onChange={(e) => setSetAsDefault(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-yellow-500 focus:ring-yellow-400"
                  />
                  <span className="text-base font-medium text-gray-700">Set as default workspace</span>
              </label>
              <button
                  onClick={handleConfirm}
                  disabled={!selectedWorkspaceId}
                  className="w-full bg-yellow-400 text-black font-semibold py-3 rounded-lg hover:bg-yellow-500 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed text-base"
              >
                  Confirm Workspace
              </button>
          </div>
        </div>
    </div>
  );
};

export default WorkspaceModal;