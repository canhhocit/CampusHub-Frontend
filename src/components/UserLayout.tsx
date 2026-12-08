import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';

export const UserLayout = () => {
  return (
    <div className="min-h-screen bg-background text-primary flex flex-col font-sans selection:bg-emerald-100 selection:text-emerald-950 pb-20 md:pb-0">
      <a href="#main-content" className="skip-link visually-hidden">
        Chuyển đến nội dung chính
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
};
