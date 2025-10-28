import React from 'react';
import { Project, User } from '../../App';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';
import { SimpleFileIcon } from '../icons/SimpleFileIcon';

interface ProjectSelectorSectionProps {
  currentProject: Project;
  projects: Project[];
  onProjectSelect: (projectId: string) => void;
  onBack?: () => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const ProjectSelectorSection: React.FC<ProjectSelectorSectionProps> = ({
  currentProject,
  projects,
  onProjectSelect,
  onBack,
  t
}) => {
  // Filter out current project from the list
  const otherProjects = projects.filter(p => p.id !== currentProject.id);

  // If no other projects, don't show the section
  if (otherProjects.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100 mb-6">
      {/* Header with Back Button + "เลือกโปรเจค" */}
      <div className="flex items-center mb-4">
        {onBack && (
          <button
            onClick={onBack}
            className="text-black p-2 -ml-2 hover:bg-gray-100 rounded-full transition-colors flex-shrink-0 mr-2"
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </button>
        )}
        <h2 className="text-lg font-semibold text-black flex-1">
          เลือกโปรเจค
        </h2>
      </div>

      {/* Current Project Display */}
      <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 mb-1">โปรเจคปัจจุบัน</p>
            <h3 className="font-medium text-black">{currentProject.name}</h3>
            {currentProject.description && (
              <p className="text-sm text-gray-600 mt-1">{currentProject.description}</p>
            )}
          </div>
          <div className="flex items-center flex-shrink-0 border border-gray-300 rounded-md px-3 py-2 bg-white">
            <SimpleFileIcon />
            <span className="ml-1.5 text-sm font-medium">
              {t('homePage.docCount', { count: currentProject.documentCount || 0 })}
            </span>
          </div>
        </div>
      </div>

      {/* Other Projects */}
      {otherProjects.length > 0 && (
        <div>
          <p className="text-sm text-gray-500 mb-3">โปรเจคอื่นๆ</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {otherProjects.map(project => (
              <div
                key={project.id}
                onClick={() => onProjectSelect(project.id)}
                className="p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors border border-gray-200 hover:border-gray-300"
              >
                <h4 className="font-medium text-black truncate mb-1">{project.name}</h4>
                <div className="flex items-center justify-between text-sm text-gray-500">
                  <span className="text-xs">สร้าง: {project.lastUsed}</span>
                  <div className="flex items-center">
                    <SimpleFileIcon />
                    <span className="ml-1 text-xs">
                      {t('homePage.docCount', { count: project.documentCount || 0 })}
                    </span>
                  </div>
                </div>
                {project.description && (
                  <p className="text-xs text-gray-600 mt-2 line-clamp-2">{project.description}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectSelectorSection;