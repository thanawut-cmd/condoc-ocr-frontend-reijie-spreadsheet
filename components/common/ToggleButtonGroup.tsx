import React from 'react';

interface ToggleOption {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

interface ToggleButtonGroupProps {
  options: ToggleOption[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
}

const ToggleButtonGroup: React.FC<ToggleButtonGroupProps> = ({
  options,
  value,
  onChange,
  className = ''
}) => {
  return (
    <div className={`inline-flex bg-gray-200 rounded-full p-1 gap-1 ${className}`}>
      {options.map(option => {
        const isActive = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            aria-pressed={isActive}
            className={`min-w-[88px] px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
              isActive
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            {option.icon}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default ToggleButtonGroup;
