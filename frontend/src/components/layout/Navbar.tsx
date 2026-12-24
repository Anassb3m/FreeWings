import { useState, useCallback, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { CalendarDays, ChevronDown, Compass, Home, LogOut, MapPinned, Menu, Search, UserRound, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Logo from '../common/Logo';
import ThemeToggle from '../common/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import ResilientImage from '../common/ResilientImage';
import LocaleCurrencySwitcher from '../common/LocaleCurrencySwitcher';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const { isAuthenticated, user, userRole, logout, getDashboardPath } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  
  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.profile-menu-container') && !target.closest('.desktop-more-container')) {
        setIsProfileMenuOpen(false);
        setIsMoreMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsProfileMenuOpen(false);
        setIsMenuOpen(false);
        setIsMoreMenuOpen(false);
      }
    };

    if (isProfileMenuOpen || isMoreMenuOpen) {
      document.addEventListener('mousedown', handlePointerDown);
    }
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMoreMenuOpen, isProfileMenuOpen]);

  useEffect(() => {
    setIsMenuOpen(false);
    setIsProfileMenuOpen(false);
    setIsMoreMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isMenuOpen]);

  const toggleMenu = useCallback(() => {
    setIsMenuOpen(prev => !prev);
  }, []);

  const toggleProfileMenu = useCallback(() => {
    setIsProfileMenuOpen(prev => !prev);
  }, []);

  const toggleMoreMenu = useCallback(() => {
    setIsMoreMenuOpen(prev => !prev);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setIsProfileMenuOpen(false);
  };

  // Get the appropriate dashboard path based on user role
  const dashboardPath = getDashboardPath();

  // Role-specific dashboard labels
  const getDashboardLabel = useCallback(() => {
    switch(userRole) {
      case 'admin':
        return t('nav.dashboard');
      case 'professional':
        return t('nav.dashboard');
      default:
        return t('nav.dashboard');
    }
  }, [t, userRole]);

  const navLinks = [
    { path: '/', label: t('nav.home') },
    { path: '/destinations', label: t('nav.destinations') },
    { path: '/tours', label: t('nav.tours') },
    { path: '/hotels', label: t('nav.stays') },
  ];
  const secondaryNavLinks = [
    { path: '/restaurants', label: t('nav.restaurants') },
    { path: '/blogger', label: t('nav.journal') },
    { path: '/about', label: 'About' },
    { path: '/contact', label: 'Contact' },
  ];
  const hideMobileTabbar = /^\/(destinations|tours|hotels|restaurants|activities)\/[^/]+/.test(location.pathname)
    || location.pathname.startsWith('/payment/cmi/');
  const mobilePrimaryLinks = [
    { path: '/', label: t('nav.home'), icon: Home },
    { path: '/search', label: 'Search', icon: Search },
    { path: '/destinations', label: t('nav.destinations'), icon: MapPinned },
    { path: '/tours', label: t('nav.tours'), icon: CalendarDays },
    { path: isAuthenticated ? dashboardPath : '/auth/login', label: t('nav.dashboard'), icon: UserRound },
  ];

  return (
    <>
    <nav
      className="nav-shell market-nav"
      aria-label="Primary navigation"
    >
      <div className="market-nav-frame">
        <div className="market-nav-row">
          <div className="market-nav-leading">
            <Link to="/" className="market-nav-brand" aria-label="FreeWings Home">
              <Logo />
            </Link>
            <div className="market-nav-links">
              {navLinks.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) => [
                    'nav-link-premium market-nav-link',
                    isActive
                      ? 'bg-fw-green text-white shadow-lg shadow-emerald-700/18'
                      : 'text-slate-800 hover:bg-slate-100 hover:text-fw-dark-blue dark:text-slate-100 dark:hover:bg-white/10 dark:hover:text-white',
                  ].join(' ')}
                >
                  {link.label}
                </NavLink>
              ))}
              <div className="desktop-more-container relative">
                <button
                  type="button"
                  onClick={toggleMoreMenu}
                  className="nav-link-premium market-nav-link market-nav-more"
                  aria-expanded={isMoreMenuOpen}
                  aria-controls="desktop-more-menu"
                >
                  More
                  <ChevronDown size={14} className={`transition-transform ${isMoreMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                {isMoreMenuOpen && (
                  <div
                    id="desktop-more-menu"
                    className="elite-panel absolute left-0 z-50 mt-3 w-56 origin-top-left py-2 animate-fade-in"
                  >
                    {secondaryNavLinks.map((link) => (
                      <NavLink
                        key={link.path}
                        to={link.path}
                        onClick={() => setIsMoreMenuOpen(false)}
                        className={({ isActive }) => [
                          'block px-5 py-3 text-sm font-bold transition-colors',
                          isActive
                            ? 'text-fw-green'
                            : 'text-slate-700 hover:text-fw-green dark:text-slate-200',
                        ].join(' ')}
                      >
                        {link.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="market-nav-actions">
            <Link
              to="/search"
              className="market-nav-search"
            >
              <Search size={16} />
              Search
            </Link>
            <div className="market-nav-locale">
              <LocaleCurrencySwitcher compact />
            </div>
            <div className="market-nav-theme"><ThemeToggle /></div>
            {isAuthenticated ? (
              <div className="relative profile-menu-container">
                <button 
                  type="button"
                  onClick={toggleProfileMenu} 
                  className="group/profile market-nav-profile"
                  aria-label="Open user menu"
                  aria-expanded={isProfileMenuOpen}
                  aria-controls="profile-menu"
                >
                  <span className="market-nav-profile-name">{user?.name}</span>
                  <ResilientImage
                    src={user?.avatar}
                    alt={user?.name || 'User avatar'}
                    className="h-9 w-9 rounded-lg object-cover shadow-sm ring-2 ring-white transition-all group-hover/profile:ring-fw-green/30" 
                    fallbackKicker={userRole}
                  />
                </button>
                
                {isProfileMenuOpen && (
                  <div
                    id="profile-menu"
                    role="menu"
                    aria-label="User menu"
                    className="elite-panel absolute right-0 z-50 mt-3 w-64 origin-top-right py-3 animate-fade-in"
                  >
                    <div className="border-b border-slate-100/70 px-6 py-4 dark:border-white/10">
                      <p className="font-bold text-slate-800 dark:text-white">{user?.name}</p>
                      <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                      <div className="mt-3 inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700">
                        {userRole}
                      </div>
                    </div>
                    <div className="py-2">
                      <Link 
                        to={dashboardPath} 
                        role="menuitem"
                        className="flex items-center px-6 py-3 text-sm font-semibold text-slate-700 transition-all hover:bg-emerald-50 hover:text-fw-green dark:text-slate-200 dark:hover:bg-white/5"
                        onClick={() => setIsProfileMenuOpen(false)}
                      >
                        {getDashboardLabel()}
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex items-center w-full px-6 py-3 text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-all mt-1"
                      >
                        <LogOut size={16} className="mr-3" /> {t('nav.logout')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="market-nav-auth">
                <Link to="/auth/login" className="market-nav-signin">
                  {t('nav.signIn')}
                </Link>
                <Link to="/auth/register" className="btn-primary-premium market-nav-signup">
                  Sign Up
                </Link>
              </div>
            )}
            <button 
              type="button"
              className="market-nav-menu-trigger" 
              onClick={toggleMenu} 
              aria-label="Toggle menu"
              aria-expanded={isMenuOpen}
              aria-controls="mobile-menu"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <>
        <button className="market-nav-backdrop" type="button" aria-label="Close navigation menu" onClick={() => setIsMenuOpen(false)} />
        <div id="mobile-menu" className="elite-panel market-nav-drawer">
          <div className="px-4 py-6 space-y-2">
            <Link
              to="/search"
              className="mb-3 flex items-center justify-between rounded-xl bg-slate-50 px-5 py-4 text-sm font-black text-slate-700 dark:bg-white/5 dark:text-white"
              onClick={() => setIsMenuOpen(false)}
            >
              <span className="flex items-center gap-2"><Search size={18} className="text-fw-green" /> Search FreeWings</span>
              <Compass size={16} />
            </Link>
            <LocaleCurrencySwitcher />
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) => [
                  'block rounded-xl px-5 py-3 text-base font-bold transition-all',
                  isActive
                    ? 'bg-fw-green/10 text-fw-green'
                    : 'text-slate-700 hover:bg-emerald-50 hover:text-fw-green dark:text-slate-200 dark:hover:bg-white/5',
                ].join(' ')}
                onClick={() => setIsMenuOpen(false)}
              >
                {link.label}
              </NavLink>
            ))}
            {secondaryNavLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) => [
                  'block rounded-xl px-5 py-3 text-base font-bold transition-all',
                  isActive
                    ? 'bg-fw-green/10 text-fw-green'
                    : 'text-slate-700 hover:bg-emerald-50 hover:text-fw-green dark:text-slate-200 dark:hover:bg-white/5',
                ].join(' ')}
                onClick={() => setIsMenuOpen(false)}
              >
                {link.label}
              </NavLink>
            ))}
            {!isAuthenticated && (
              <div className="pt-4 flex flex-col gap-3">
                <Link 
                  to="/auth/login" 
                  className="flex items-center justify-center px-6 py-3 rounded-2xl bg-slate-50 font-bold text-slate-700"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Login
                </Link>
                <Link 
                  to="/auth/register" 
                  className="btn-primary-premium w-full"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Join FreeWings
                </Link>
              </div>
            )}
          </div>
        </div>
        </>
      )}
    </nav>
    {!hideMobileTabbar && (
      <nav className="mobile-tabbar lg:hidden" aria-label="Primary mobile navigation">
        {mobilePrimaryLinks.map((link) => {
          const Icon = link.icon;
          const isActive = link.path === '/'
            ? location.pathname === '/'
            : location.pathname === link.path || location.pathname.startsWith(`${link.path}/`);

          return (
            <Link
              key={link.path}
              to={link.path}
              className={isActive ? 'mobile-tabbar-link mobile-tabbar-link-active' : 'mobile-tabbar-link'}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => setIsMenuOpen(false)}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>
    )}
    </>
  );
};

export default Navbar;
