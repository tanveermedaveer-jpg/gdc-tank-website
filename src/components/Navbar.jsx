import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown } from 'lucide-react';
import logoImg from '../assets/logo.jpg';
import { useLanguage } from '../context/LanguageContext';

export default function Navbar() {
  const { language, t } = useLanguage();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [aboutDropdown, setAboutDropdown] = useState(false);
  const [academicsDropdown, setAcademicsDropdown] = useState(false);

  // Mobile dropdown states ke liye alag se states
  const [mobileAboutOpen, setMobileAboutOpen] = useState(false);
  const [mobileAcademicsOpen, setMobileAcademicsOpen] = useState(false);

  const aboutRef = useRef(null);
  const academicsRef = useRef(null);

  // Dropdown ke bahar click karne par band karne ke liye
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (aboutRef.current && !aboutRef.current.contains(event.target)) {
        setAboutDropdown(false);
      }
      if (academicsRef.current && !academicsRef.current.contains(event.target)) {
        setAcademicsDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Page tabdeel hone par menu khud ba khud band ho jaye
  useEffect(() => {
    setIsOpen(false);
    setAboutDropdown(false);
    setAcademicsDropdown(false);
    setMobileAboutOpen(false);
    setMobileAcademicsOpen(false);
  }, [location.pathname]);

  return (
    <header className="portal-navbar sticky top-0 z-50 bg-white shadow-sm border-b border-slate-200">
      {/* Asal Navigation Bar */}
      <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6">
        <div className="flex items-center justify-between h-[70px]">
          
          {/* Logo aur College ka Naam */}
          <Link to="/home" className="flex items-center space-x-2.5 group flex-shrink-0">
            <img src={logoImg} alt="College crest" className="h-10 w-10 rounded-full object-cover border-2 border-teal-700 shadow-sm group-hover:scale-105 transition-transform" />
            <div className="flex flex-col">
              <span className="font-serif font-bold text-emerald-950 text-sm sm:text-base leading-tight group-hover:text-teal-700 transition-colors whitespace-nowrap">
                {language === 'ur' ? 'کیپٹن اشفاق شہید' : 'Captain Ashfaq Shaheed'}
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold text-teal-700 tracking-wider uppercase whitespace-nowrap">
                {language === 'ur' ? 'ڈگری کالج، ٹانک' : 'DEGREE COLLEGE, TANK'}
              </span>
            </div>
          </Link>

          {/* Desktop ke ahem Links */}
          <nav className="hidden lg:flex items-center space-x-1 xl:space-x-1.5 text-xs font-semibold text-slate-700">
            <Link
              to="/home"
              className={`px-2 py-2 rounded-lg transition-colors whitespace-nowrap ${
                location.pathname === '/home' ? 'text-teal-700 bg-teal-50' : 'text-slate-700 hover:text-teal-700 hover:bg-slate-50'
              }`}
            >
              {t('home')}
            </Link>

            {/* About Us Dropdown */}
            <div className="relative" ref={aboutRef}>
              <button
                onClick={() => {
                  setAboutDropdown(!aboutDropdown);
                  setAcademicsDropdown(false);
                }}
                className="flex items-center gap-1 px-2 py-2 rounded-lg text-slate-700 hover:text-teal-700 hover:bg-slate-50 transition-colors focus:outline-none whitespace-nowrap"
              >
                {t('aboutUs')}
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${aboutDropdown ? 'rotate-180' : ''}`} />
              </button>

              {aboutDropdown && (
                <div className="absolute top-full left-0 mt-1 w-52 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50">
                  <Link
                    to="/about/history"
                    onClick={() => setAboutDropdown(false)}
                    className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-colors whitespace-nowrap"
                  >
                    {language === 'ur' ? 'تاریخ اور پس منظر' : 'History & Background'}
                  </Link>
                  <Link
                    to="/about/vision"
                    onClick={() => setAboutDropdown(false)}
                    className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-colors whitespace-nowrap"
                  >
                    {language === 'ur' ? 'ویژن اور مشن' : 'Vision & Mission'}
                  </Link>
                </div>
              )}
            </div>

            {/* Academics Dropdown */}
            <div className="relative" ref={academicsRef}>
              <button
                onClick={() => {
                  setAcademicsDropdown(!academicsDropdown);
                  setAboutDropdown(false);
                }}
                className="flex items-center gap-1 px-2 py-2 rounded-lg text-slate-700 hover:text-teal-700 hover:bg-slate-50 transition-colors focus:outline-none whitespace-nowrap"
              >
                {t('academics')}
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${academicsDropdown ? 'rotate-180' : ''}`} />
              </button>

              {academicsDropdown && (
                <div className="absolute top-full left-0 mt-1 w-64 bg-white rounded-xl shadow-xl border border-slate-100 py-3 z-50 max-h-[80vh] overflow-y-auto">
                  <div className="px-4 py-1 text-[10px] font-bold text-teal-700 uppercase tracking-wider whitespace-nowrap">
                    {language === 'ur' ? 'انٹرمیڈیٹ (HSSC)' : 'INTERMEDIATE (HSSC)'}
                  </div>
                  <Link to="/academics/pre-medical" onClick={() => setAcademicsDropdown(false)} className="block px-4 py-1.5 text-xs text-slate-700 hover:bg-teal-50 hover:text-teal-700 whitespace-nowrap">
                    {t('fscPreMedical')}
                  </Link>
                  <Link to="/academics/pre-engineering" onClick={() => setAcademicsDropdown(false)} className="block px-4 py-1.5 text-xs text-slate-700 hover:bg-teal-50 hover:text-teal-700 whitespace-nowrap">
                    {t('fscPreEngineering')}
                  </Link>
                  <Link to="/academics/ics" onClick={() => setAcademicsDropdown(false)} className="block px-4 py-1.5 text-xs text-slate-700 hover:bg-teal-50 hover:text-teal-700 whitespace-nowrap">
                    {t('icsComputerScience')}
                  </Link>
                  <Link to="/academics/fa" onClick={() => setAcademicsDropdown(false)} className="block px-4 py-1.5 text-xs text-slate-700 hover:bg-teal-50 hover:text-teal-700 whitespace-nowrap">
                    {t('faArtsHumanities')}
                  </Link>

                  <div className="px-4 pt-3 pb-1 text-[10px] font-bold text-teal-700 uppercase tracking-wider whitespace-nowrap border-t border-slate-100 mt-2">
                    {language === 'ur' ? 'بی ایس پروگرامز (BS Programs)' : 'BS PROGRAMS'}
                  </div>
                  <Link to="/academics/bs-computer-science" onClick={() => setAcademicsDropdown(false)} className="block px-4 py-1.5 text-xs text-slate-700 hover:bg-teal-50 hover:text-teal-700 whitespace-nowrap">
                    BS Computer Science
                  </Link>
                  <Link to="/academics/bs-chemistry" onClick={() => setAcademicsDropdown(false)} className="block px-4 py-1.5 text-xs text-slate-700 hover:bg-teal-50 hover:text-teal-700 whitespace-nowrap">
                    BS Chemistry
                  </Link>
                  <Link to="/academics/bs-physics" onClick={() => setAcademicsDropdown(false)} className="block px-4 py-1.5 text-xs text-slate-700 hover:bg-teal-50 hover:text-teal-700 whitespace-nowrap">
                    BS Physics
                  </Link>
                  <Link to="/academics/bs-english" onClick={() => setAcademicsDropdown(false)} className="block px-4 py-1.5 text-xs text-slate-700 hover:bg-teal-50 hover:text-teal-700 whitespace-nowrap">
                    BS English
                  </Link>
                  <Link to="/academics/bs-political-science" onClick={() => setAcademicsDropdown(false)} className="block px-4 py-1.5 text-xs text-slate-700 hover:bg-teal-50 hover:text-teal-700 whitespace-nowrap">
                    BS Political Science
                  </Link>
                </div>
              )}
            </div>

            <Link to="/admission" className="px-2 py-2 rounded-lg text-slate-700 hover:text-teal-700 hover:bg-slate-50 transition-colors whitespace-nowrap">
              {t('admission')}
            </Link>
            <Link to="/departments" className="px-2 py-2 rounded-lg text-slate-700 hover:text-teal-700 hover:bg-slate-50 transition-colors whitespace-nowrap">
              {t('departments')}
            </Link>
            <Link to="/examination" className="px-2 py-2 rounded-lg text-slate-700 hover:text-teal-700 hover:bg-slate-50 transition-colors whitespace-nowrap">
              {t('examination')}
            </Link>
            <Link to="/faculty" className="px-2 py-2 rounded-lg text-slate-700 hover:text-teal-700 hover:bg-slate-50 transition-colors whitespace-nowrap">
              {t('faculty')}
            </Link>
            <Link to="/facilities" className="px-2 py-2 rounded-lg text-slate-700 hover:text-teal-700 hover:bg-slate-50 transition-colors whitespace-nowrap">
              {t('facilities')}
            </Link>
            <Link to="/gallery" className="px-2 py-2 rounded-lg text-slate-700 hover:text-teal-700 hover:bg-slate-50 transition-colors whitespace-nowrap">
              {t('gallery')}
            </Link>
            <Link to="/contact" className="px-2 py-2 rounded-lg text-slate-700 hover:text-teal-700 hover:bg-slate-50 transition-colors whitespace-nowrap">
              {t('contactUs')}
            </Link>
          </nav>

          {/* Dahine taraf Apply Now Button */}
          <div className="hidden lg:flex items-center flex-shrink-0">
            <div className="flex items-center gap-2">
              <Link
                to="/apply"
                className="bg-teal-700 hover:bg-teal-800 text-white font-bold px-3.5 py-2.5 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 text-[10px] uppercase tracking-wider whitespace-nowrap"
              >
                {language === 'ur' ? 'ابھی اپلائی کریں' : 'Apply Now'}
              </Link>
              {location.pathname !== '/home' && (
                <Link
                  to="/home"
                  className="hidden xl:inline-flex items-center bg-amber-400 hover:bg-amber-500 text-emerald-950 font-bold px-3 py-2.5 rounded-lg shadow-sm transition-colors text-[9px] uppercase tracking-wide whitespace-nowrap"
                >
                  Skip to Home Page <span aria-hidden="true" className="ml-1 text-[12px]">×</span>
                </Link>
              )}
            </div>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Version Dropdown */}
      {isOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-6 space-y-2 max-h-[80vh] overflow-y-auto">
          <Link to="/home" onClick={() => setIsOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700">
            {t('home')}
          </Link>

          {/* Mobile About Us Dropdown */}
          <div>
            <button
              onClick={() => setMobileAboutOpen(!mobileAboutOpen)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700"
            >
              <span>{t('aboutUs')}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${mobileAboutOpen ? 'rotate-180' : ''}`} />
            </button>
            {mobileAboutOpen && (
              <div className="space-y-1 pl-6 pt-1 border-l-2 border-teal-100 ml-3">
                <Link 
                  to="/about/history" 
                  onClick={() => { setIsOpen(false); setMobileAboutOpen(false); }}
                  className="block py-1.5 text-xs text-slate-600 hover:text-teal-700"
                >
                  {language === 'ur' ? 'تاریخ اور پس منظر' : 'History & Background'}
                </Link>
                <Link 
                  to="/about/vision" 
                  onClick={() => { setIsOpen(false); setMobileAboutOpen(false); }}
                  className="block py-1.5 text-xs text-slate-600 hover:text-teal-700"
                >
                  {language === 'ur' ? 'ویژن اور مشن' : 'Vision & Mission'}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Academics Dropdown */}
          <div>
            <button
              onClick={() => setMobileAcademicsOpen(!mobileAcademicsOpen)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700"
            >
              <span>{t('academics')}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${mobileAcademicsOpen ? 'rotate-180' : ''}`} />
            </button>
            {mobileAcademicsOpen && (
              <div className="space-y-1 pl-6 pt-1 border-l-2 border-teal-100 ml-3">
                <Link to="/academics/pre-medical" onClick={() => { setIsOpen(false); setMobileAcademicsOpen(false); }} className="block py-1.5 text-xs text-slate-600 hover:text-teal-700">
                  {t('fscPreMedical')}
                </Link>
                <Link to="/academics/pre-engineering" onClick={() => { setIsOpen(false); setMobileAcademicsOpen(false); }} className="block py-1.5 text-xs text-slate-600 hover:text-teal-700">
                  {t('fscPreEngineering')}
                </Link>
                <Link to="/academics/ics" onClick={() => { setIsOpen(false); setMobileAcademicsOpen(false); }} className="block py-1.5 text-xs text-slate-600 hover:text-teal-700">
                  {t('icsComputerScience')}
                </Link>
                <Link to="/academics/fa" onClick={() => { setIsOpen(false); setMobileAcademicsOpen(false); }} className="block py-1.5 text-xs text-slate-600 hover:text-teal-700">
                  {t('faArtsHumanities')}
                </Link>
                <Link to="/academics/bs-computer-science" onClick={() => { setIsOpen(false); setMobileAcademicsOpen(false); }} className="block py-1.5 text-xs text-slate-600 hover:text-teal-700">
                  BS Computer Science
                </Link>
                <Link to="/academics/bs-chemistry" onClick={() => { setIsOpen(false); setMobileAcademicsOpen(false); }} className="block py-1.5 text-xs text-slate-600 hover:text-teal-700">
                  BS Chemistry
                </Link>
                <Link to="/academics/bs-physics" onClick={() => { setIsOpen(false); setMobileAcademicsOpen(false); }} className="block py-1.5 text-xs text-slate-600 hover:text-teal-700">
                  BS Physics
                </Link>
                <Link to="/academics/bs-english" onClick={() => { setIsOpen(false); setMobileAcademicsOpen(false); }} className="block py-1.5 text-xs text-slate-600 hover:text-teal-700">
                  BS English
                </Link>
                <Link to="/academics/bs-political-science" onClick={() => { setIsOpen(false); setMobileAcademicsOpen(false); }} className="block py-1.5 text-xs text-slate-600 hover:text-teal-700">
                  BS Political Science
                </Link>
              </div>
            )}
          </div>

          <Link to="/admission" onClick={() => setIsOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700">
            {t('admission')}
          </Link>
          <Link to="/departments" onClick={() => setIsOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700">
            {t('departments')}
          </Link>
          <Link to="/examination" onClick={() => setIsOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700">
            {t('examination')}
          </Link>
          <Link to="/faculty" onClick={() => setIsOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700">
            {t('faculty')}
          </Link>
          <Link to="/facilities" onClick={() => setIsOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700">
            {t('facilities')}
          </Link>
          <Link to="/gallery" onClick={() => setIsOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700">
            {t('gallery')}
          </Link>
          <Link to="/contact" onClick={() => setIsOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700">
            {t('contactUs')}
          </Link>
          <Link to="/apply" onClick={() => setIsOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-bold bg-teal-700 text-white text-center">
            {language === 'ur' ? 'ابھی اپلائی کریں' : 'Apply Now'}
          </Link>
        </div>
      )}
    </header>
  );
}
