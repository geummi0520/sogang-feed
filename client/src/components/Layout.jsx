import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import Toast from './Toast';

export default function Layout() {
  const { pathname } = useLocation();
  const isDetail = pathname.startsWith('/notices/');
  return (
    <div className={`app${isDetail ? ' app-detail' : ''}`}>
      <Header />
      <Outlet />
      <Footer />
      <Toast />
    </div>
  );
}
