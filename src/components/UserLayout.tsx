import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';

export const UserLayout = () => {
  const { pathname } = useLocation();
  const isGuidePage = pathname === '/about-guide';

  return (
    <div
      className={`min-h-screen flex flex-col font-sans pb-20 md:pb-0 ${
        isGuidePage
          ? 'bg-[#0b0b0c] text-[#f4f2ee] selection:bg-[#0F6B52] selection:text-white'
          : 'bg-background text-primary selection:bg-[#2C241B] selection:text-[#FAF5EB]'
      }`}
    >
      <a href="#main-content" className="skip-link visually-hidden">
        Chuyển đến nội dung chính
      </a>
      {!isGuidePage && <Navbar />}
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <Footer variant={isGuidePage ? 'dark' : 'light'} />
      <MobileBottomNav />
    </div>
  );
};
