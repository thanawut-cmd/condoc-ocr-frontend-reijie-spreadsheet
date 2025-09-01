

import React, { useState, useRef, useEffect } from 'react';
import { HomeIcon } from '../icons/HomeIcon';
import ProfileDropdown from '../ProfileDropdown';
import { DocumentIcon } from '../icons/DocumentIcon';
import { Workspace, Project, User } from '../../App';
import { ChevronDownIcon } from '../icons/ChevronDownIcon';
import { ChevronUpIcon } from '../icons/ChevronUpIcon';
import UserDropdown from '../UserDropdown';
import CreditsUsage from '../CreditsUsage';

interface SidebarProps {
  user: User;
  onLogout: () => void;
  activePage: 'home' | 'documents';
  onNavigate: (page: 'home' | 'documents') => void;
  workspaces: Workspace[];
  currentWorkspace?: Workspace;
  currentProject?: Project;
  onSwitch: (workspaceId: string, projectId: string) => void;
  language: 'th' | 'en';
  setLanguage: (lang: 'th' | 'en') => void;
  t: (key: string) => string;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  user,
  onLogout, 
  activePage, 
  onNavigate,
  workspaces,
  currentWorkspace,
  currentProject,
  onSwitch,
  language,
  setLanguage,
  t
}) => {
  const [isProjectSelectorOpen, setIsProjectSelectorOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const projectSelectorRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (projectSelectorRef.current && !projectSelectorRef.current.contains(event.target as Node)) {
        setIsProjectSelectorOpen(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const getInitials = (name: string) => {
    if (!name) return '';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  const navItemClasses = "flex items-center gap-3 px-3 py-2 rounded-md text-gray-600 w-full text-left text-base";
  const activeNavItemClasses = "bg-gray-100 font-medium";
  const inactiveNavItemClasses = "hover:bg-gray-100";

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col p-4">
      <div className="flex items-center gap-2 mb-8">
        <div className="w-8 h-8 bg-yellow-400 rounded-lg flex items-center justify-center font-bold text-black text-xl">
            C
        </div>
        <span className="font-bold text-xl">condoc.ai</span>
      </div>
      
      {currentProject && (
        <div className="mb-4 relative" ref={projectSelectorRef}>
          <div 
            onClick={() => setIsProjectSelectorOpen(prev => !prev)}
            className="p-3 rounded-lg bg-gray-100 border border-gray-200 cursor-pointer hover:bg-gray-200 transition-colors"
            aria-expanded={isProjectSelectorOpen}
            aria-haspopup="true"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setIsProjectSelectorOpen(p => !p); }}
          >
            <div className="flex justify-between items-center mb-1">
              <p className="text-sm font-medium text-gray-500">{t('project')}</p>
              {isProjectSelectorOpen 
                ? <ChevronUpIcon className="h-4 w-4 text-gray-500" /> 
                : <ChevronDownIcon className="h-4 w-4 text-gray-500" />
              }
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-shrink-0">
                {currentProject.icon}
              </div>
              <p className="font-semibold text-base text-gray-800 truncate">{currentProject.name}</p>
            </div>
          </div>
          {isProjectSelectorOpen && (
            <ProfileDropdown
              workspaces={workspaces}
              currentWorkspaceId={currentWorkspace?.id}
              currentProjectId={currentProject?.id}
              onSwitch={onSwitch}
              onClose={() => setIsProjectSelectorOpen(false)}
              t={t}
            />
          )}
        </div>
      )}

      <nav className="flex-1">
        <ul>
          <li className="mb-2">
            <button onClick={() => onNavigate('home')} className={`${navItemClasses} ${activePage === 'home' ? activeNavItemClasses : inactiveNavItemClasses}`}>
              <HomeIcon />
              <span>{t('home')}</span>
            </button>
          </li>
           <li className="mb-2">
            <button onClick={() => onNavigate('documents')} className={`${navItemClasses} ${activePage === 'documents' ? activeNavItemClasses : inactiveNavItemClasses}`}>
              <DocumentIcon />
              <span>{t('documents')}</span>
            </button>
          </li>
        </ul>
      </nav>
      <div className="mt-auto">
        <div className="mb-4">
          <CreditsUsage used={0.2} total={5.0} t={t} />
        </div>
        <div className="border-t border-gray-200 -mx-4"></div>
        <div className="relative pt-2" ref={userDropdownRef}>
            <button
                onClick={() => setIsUserDropdownOpen(p => !p)}
                className="w-full mt-2 flex items-center gap-3 text-left p-2 rounded-lg hover:bg-gray-100 transition-colors"
                aria-expanded={isUserDropdownOpen}
                aria-haspopup="true"
            >
                <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold text-lg flex-shrink-0">
                        {getInitials(user.name)}
                    </div>
                    <div className="flex flex-col overflow-hidden">
                        <span className="text-base font-semibold truncate leading-tight text-gray-800">{user.name}</span>
                        <span className="text-sm text-gray-500 truncate leading-tight">{currentWorkspace?.name}</span>
                    </div>
                </div>
            </button>
            {isUserDropdownOpen && <UserDropdown onLogout={onLogout} language={language} setLanguage={setLanguage} t={t} />}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;