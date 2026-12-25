import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import NoticeDetailPage from './pages/NoticeDetailPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import MyPage from './pages/MyPage';
import PlaceholderPage from './pages/PlaceholderPage';

export default function App() {
  return (
    <Routes>
      {/* 로그인·회원가입은 시안대로 헤더 없는 전체 화면 */}
      <Route path="login" element={<LoginPage />} />
      <Route path="signup" element={<SignupPage />} />
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="notices/:id" element={<NoticeDetailPage />} />
        <Route path="me" element={<MyPage />} />
        <Route path="*" element={<PlaceholderPage title="없는 페이지예요" desc="주소를 다시 확인해 주세요." />} />
      </Route>
    </Routes>
  );
}
