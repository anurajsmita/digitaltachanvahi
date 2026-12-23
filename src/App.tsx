/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from './services/api.ts';
import { User, School, Institution, Teacher, AuthResponse } from './types/index.ts';
import { Login } from './components/auth/Login.tsx';
import { Header } from './components/layout/Header.tsx';
import { AdminDashboard } from './components/admin/AdminDashboard.tsx';
import { HeadmasterDashboard } from './components/headmaster/HeadmasterDashboard.tsx';
import { TeacherDashboard } from './components/teacher/TeacherDashboard.tsx';
import { DeveloperInfoModal } from './components/common/DeveloperInfoModal.tsx';
import { BookOpen, Shield, School as SchoolIcon, GraduationCap } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentSchool, setCurrentSchool] = useState<School | null>(null);
  const [currentInstitution, setCurrentInstitution] = useState<Institution | null>(null);
  const [currentTeacher, setCurrentTeacher] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDevInfo, setShowDevInfo] = useState(false);

  // Restore session on mount
  useEffect(() => {
    const initAuth = async () => {
      const token = api.getToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await api.getMe();
        setCurrentUser(res.user);
        setCurrentSchool(res.school || null);
        setCurrentInstitution(res.institution || null);
        setCurrentTeacher(res.teacher || null);
      } catch (_err) {
        // Expired or invalid session token: quietly clear credentials and present clean login screen
        api.clearToken();
        setCurrentUser(null);
        setCurrentSchool(null);
        setCurrentInstitution(null);
        setCurrentTeacher(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const handleLoginSuccess = (authData: AuthResponse) => {
    setCurrentUser(authData.user);
    setCurrentSchool(authData.school || null);
    setCurrentInstitution(authData.institution || null);
    setCurrentTeacher(authData.teacher || null);
  };

  const handleLogout = () => {
    api.clearToken();
    setCurrentUser(null);
    setCurrentSchool(null);
    setCurrentInstitution(null);
    setCurrentTeacher(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white">
        <img
          src="/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png"
          alt="डिजिटल टाचण वही"
          className="w-20 h-20 rounded-2xl shadow-2xl mb-4 object-cover"
        />
        <div className="w-10 h-10 border-4 border-amber-400 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-sm font-semibold text-slate-300">डिजिटल टाचण वही सुरू होत आहे...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800">
      {/* Top Application Header */}
      <Header
        user={currentUser}
        school={currentSchool}
        institution={currentInstitution}
        teacher={currentTeacher}
        onLogout={handleLogout}
      />

      {/* Main Content Area based on User Role */}
      <main className="flex-1 pb-12">
        {currentUser.role === 'admin' && (
          <AdminDashboard />
        )}

        {currentUser.role === 'headmaster' && (
          <HeadmasterDashboard
            initialSchool={currentSchool}
            initialInstitution={currentInstitution}
          />
        )}

        {currentUser.role === 'teacher' && (
          <TeacherDashboard
            teacher={currentTeacher}
            school={currentSchool}
            institution={currentInstitution}
          />
        )}
      </main>

      {/* Footer (hidden when printing) */}
      <footer className="no-print bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <img
              src="/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png"
              alt="डिजिटल टाचण वही"
              className="w-6 h-6 rounded-md object-cover shadow-2xs"
            />
            <span>डिजिटल टाचण वही</span>
          </div>
          <p className="text-[11px] text-slate-500">
            महाराष्ट्र राज्यातील प्राथमिक, माध्यमिक व उच्च माध्यमिक शाळांसाठी सुलभ ई-प्रशासन प्रणाली
          </p>
          <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
            <span>शैक्षणिक वर्ष: {currentSchool?.academicYear || '2026-2027'}</span>
            <span>•</span>
            <button
              onClick={() => setShowDevInfo(true)}
              className="text-indigo-600 hover:text-indigo-800 hover:underline font-semibold cursor-pointer"
            >
              अ‍ॅप निर्मिती व विकसक
            </button>
            <span>•</span>
            <span className="text-emerald-700 font-semibold">सर्व डेटा सुरक्षित</span>
          </div>
        </div>
      </footer>

      <DeveloperInfoModal
        isOpen={showDevInfo}
        onClose={() => setShowDevInfo(false)}
      />
    </div>
  );
}
