import React from 'react';

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-800 mb-4">ConDoc OCR</h1>
        <p className="text-gray-600 mb-4">AI-powered document scanning and processing</p>
        <div className="bg-white rounded-lg shadow-lg p-6 max-w-md mx-auto">
          <h2 className="text-xl font-semibold mb-4">เข้าสู่ระบบ</h2>
          <button 
            onClick={() => window.location.href = 'https://128.199.120.251:3001/auth/google'}
            className="w-full bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600 mb-2"
          >
            เข้าสู่ระบบด้วย Google
          </button>
          <button 
            onClick={() => window.location.href = 'https://128.199.120.251:3001/auth/microsoft'}
            className="w-full bg-gray-500 text-white py-2 px-4 rounded hover:bg-gray-600"
          >
            เข้าสู่ระบบด้วย Microsoft
          </button>
          <div className="mt-4 text-sm text-gray-500">
            <p>✅ Frontend: http://128.199.120.251</p>
            <p>✅ Backend API: https://128.199.120.251:3001</p>
            <p>🚀 Status: Online</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;