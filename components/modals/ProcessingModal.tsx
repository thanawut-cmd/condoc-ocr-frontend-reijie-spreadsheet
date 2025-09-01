import React, { useEffect, useState } from 'react';
import { CloseIcon } from '../icons/CloseIcon';

interface OcrJob {
  jobId: string;
  filename: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  progress?: number;
  error?: string;
}

interface ProcessingModalProps {
  isOpen: boolean;
  jobs: OcrJob[];
  onComplete: (results: any[]) => void;
  onCancel: () => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  onCheckJobStatus: (jobId: string) => Promise<any>;
}

const ProcessingModal: React.FC<ProcessingModalProps> = ({ 
  isOpen, 
  jobs, 
  onComplete, 
  onCancel, 
  t, 
  onCheckJobStatus 
}) => {
  const [jobStatuses, setJobStatuses] = useState<Record<string, any>>({});
  const [polling, setPolling] = useState(true);

  useEffect(() => {
    if (!isOpen || !polling) return;

    const pollJobs = async () => {
      const updatedStatuses: Record<string, any> = {};
      let allCompleted = true;
      const results: any[] = [];

      for (const job of jobs) {
        try {
          const status = await onCheckJobStatus(job.jobId);
          updatedStatuses[job.jobId] = status;
          
          if (status.status === 'running' || status.status === 'queued') {
            allCompleted = false;
          } else if (status.status === 'completed') {
            results.push({ jobId: job.jobId, filename: job.filename, result: status });
          }
        } catch (error) {
          updatedStatuses[job.jobId] = { status: 'failed', error: error.message };
          results.push({ jobId: job.jobId, filename: job.filename, error: error.message });
        }
      }

      setJobStatuses(updatedStatuses);

      if (allCompleted) {
        setPolling(false);
        setTimeout(() => onComplete(results), 1000);
      }
    };

    const interval = setInterval(pollJobs, 2000);
    pollJobs(); // Initial call

    return () => clearInterval(interval);
  }, [isOpen, polling, jobs, onCheckJobStatus, onComplete]);

  const getJobStatus = (jobId: string) => {
    return jobStatuses[jobId] || { status: 'queued' };
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'queued': return 'รอประมวลผล...';
      case 'running': return 'กำลังประมวลผล...';
      case 'completed': return 'สำเร็จแล้ว';
      case 'failed': return 'ประมวลผลไม่สำเร็จ';
      default: return 'ไม่ทราบสถานะ';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'queued': return 'text-yellow-600';
      case 'running': return 'text-blue-600';
      case 'completed': return 'text-green-600';
      case 'failed': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const overallProgress = jobs.length > 0 
    ? Math.round((Object.values(jobStatuses).filter(s => s.status === 'completed' || s.status === 'failed').length / jobs.length) * 100)
    : 0;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[100]">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md mx-4 flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">ประมวลผล OCR</h2>
          <button 
            onClick={onCancel} 
            className="p-1 rounded-full text-gray-400 hover:bg-gray-100"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="mb-4">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>ความคืบหน้าโดยรวม</span>
            <span>{overallProgress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>

        <div className="max-h-64 overflow-y-auto space-y-3">
          {jobs.map((job) => {
            const status = getJobStatus(job.jobId);
            return (
              <div key={job.jobId} className="bg-gray-50 rounded-lg p-3">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-medium text-gray-900 truncate flex-1 mr-2">
                    {job.filename}
                  </span>
                  <span className={`text-sm ${getStatusColor(status.status)}`}>
                    {getStatusText(status.status)}
                  </span>
                </div>
                
                {status.status === 'running' && (
                  <div className="w-full bg-gray-200 rounded-full h-1">
                    <div className="bg-blue-600 h-1 rounded-full animate-pulse w-3/4" />
                  </div>
                )}
                
                {status.status === 'failed' && status.error && (
                  <p className="text-xs text-red-600 mt-1">{status.error}</p>
                )}
              </div>
            );
          })}
        </div>

        {overallProgress < 100 && (
          <div className="text-center text-sm text-gray-600">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mx-auto mb-2"></div>
            กำลังประมวลผล...
          </div>
        )}
      </div>
    </div>
  );
};

export default ProcessingModal;