import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import { LanguageProvider } from './context/LanguageContext';
import NewsTicker from './components/NewsTicker';
import CollegeDostWidget from './components/CollegeDostWidget';

import ProtectedRoute from './components/ProtectedRoute';

// Page Imports
import Home from './pages/Home';
import NoticeBoard from './pages/NoticeBoard';
import History from './pages/About/History';
import Vision from './pages/About/Vision';
import ProgramDetail from './pages/Academics/ProgramDetail';
import BSPrograms from './pages/BSPrograms';
import Admission from './pages/Admission';
import MeritList from './pages/MeritList';
import MeritListDetail from './pages/MeritListDetail';
import Departments from './pages/Departments';
import Examination from './pages/Examination';
import Faculty from './pages/Faculty';
import Facilities from './pages/Facilities';
import Gallery from './pages/Gallery';
import Contact from './pages/Contact';
import ApplyNow from './pages/ApplyNow';
import PaymentGateway from './pages/PaymentGateway';
import AdminDashboard from './pages/AdminDashboard';
import Login from './pages/Login'; // <-- یہ نئی لائن لاگ ان پیج کے لیے جوڑی گئی ہے

// Announcement Pages
import AnnouncementDetail from './pages/AnnouncementDetail';
import AllAnnouncements from './pages/AllAnnouncements';
import { isNoticeDismissed } from './lib/noticeModalSession';

function AppContent() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin') || location.pathname.startsWith('/login');
  const isPaymentGateway = location.pathname === '/payment-gateway';
  const isNoticeBoard = location.pathname === '/';

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('casdct_dark_mode') === 'true';
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('casdct_dark_mode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('casdct_dark_mode', 'false');
    }
  }, [darkMode]);

  return (
    <div className={`flex flex-col min-h-screen bg-slate-50 text-slate-800 antialiased font-sans transition-colors duration-200 ${darkMode ? 'dark bg-slate-950 text-slate-100' : ''}`}>
      {/* News Ticker - Sirf Admin, Login aur Payment Gateway ke ilawa sabhi jagah aayega */}
      {!isAdminRoute && !isPaymentGateway && <NewsTicker />}

      {/* The opening notice board stays uncluttered; the college site uses the shared navigation. */}
      {!isAdminRoute && !isPaymentGateway && !isNoticeBoard && <Navbar />}

      {/* Main Content Area */}
      <main className="flex-grow flex flex-col">
        <Routes>
          <Route path="/" element={isNoticeDismissed() ? <Navigate to="/home" replace /> : <NoticeBoard />} />
          <Route path="/home" element={<Home />} />
          <Route path="/about/history" element={<History />} />
          <Route path="/about/vision" element={<Vision />} />
          <Route path="/academics" element={<ProgramDetail />} />
          <Route path="/academics/bs-programs" element={<BSPrograms />} />
          <Route path="/academics/:programId" element={<ProgramDetail />} />
          <Route path="/admission" element={<Admission />} />
          <Route path="/merit-list" element={<MeritList />} />
          <Route path="/merit-list/:id" element={<MeritListDetail />} />
          <Route path="/departments" element={<Departments />} />
          <Route path="/examination" element={<Examination />} />
          <Route path="/faculty" element={<Faculty />} />
          <Route path="/facilities" element={<Facilities />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/apply" element={<ApplyNow />} />

          {/* User Payment & Verification Gateway Route */}
          <Route path="/payment-gateway" element={<PaymentGateway />} />

          {/* Announcement Routes */}
          <Route path="/announcement/:id" element={<AnnouncementDetail />} />
          <Route path="/all-announcements" element={<AllAnnouncements />} />

          {/* Login Route */}
          <Route path="/login" element={<Login />} />

          {/* Protected Admin Routes */}
          <Route path="/admin" element={<ProtectedRoute><AdminDashboard darkMode={darkMode} setDarkMode={setDarkMode} /></ProtectedRoute>} />
          <Route path="/admin/dashboard" element={<ProtectedRoute><AdminDashboard darkMode={darkMode} setDarkMode={setDarkMode} /></ProtectedRoute>} />
          <Route path="/admin/settings" element={<ProtectedRoute><AdminDashboard darkMode={darkMode} setDarkMode={setDarkMode} initialTab="settings" /></ProtectedRoute>} />
          
          {/* Fallback routing */}
          <Route path="*" element={<Home />} />
        </Routes>
      </main>

      {!isAdminRoute && <CollegeDostWidget />}

      {/* Global Footer - Har page par aayega */}
      {!isAdminRoute && <Footer compact={isNoticeBoard} />}

      {/* College Dost AI (Agent 2) - Public pages only */}
      {!isAdminRoute && <CollegeDostWidget />}
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <Router>
        <ScrollToTop />
        <AppContent />
      </Router>
    </LanguageProvider>
  );
}
