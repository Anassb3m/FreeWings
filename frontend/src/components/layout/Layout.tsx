import { ReactNode } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import OfflineBanner from '../common/OfflineBanner';

interface LayoutProps {
  children: ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  return (
    <div className="flex flex-col min-h-screen">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="flex-grow" tabIndex={-1}>
        {children}
      </main>
      <OfflineBanner />
      <Footer />
    </div>
  );
};

export default Layout;
