
import React from 'react';

interface CreditsUsageProps {
  used: number;
  total: number;
  t: (key: string) => string;
}

const CreditsUsage: React.FC<CreditsUsageProps> = ({ used, total, t }) => {
  const percentage = (used / total) * 100;
  const left = total - used;

  return (
    <div className="bg-gray-100 p-3 rounded-lg">
      <div className="flex justify-between items-center mb-1.5">
        <span className="font-bold text-base text-gray-900">{t('sidebar.credits')}</span>
        <span className="text-base text-gray-600">{left.toFixed(1)} {t('sidebar.left')}</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className="bg-indigo-600 h-2 rounded-full"
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
    </div>
  );
};

export default CreditsUsage;
