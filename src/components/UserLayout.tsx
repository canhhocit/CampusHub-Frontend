import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';

export const UserLayout = () => {
  return (
    <div className="min-h-screen bg-background text-primary flex flex-col font-sans pb-20 md:pb-0 selection:bg-[#D8FF4E]/50 selection:text-[#0B0D10]">
      <Navbar />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
};
