import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import NoticeDetailPage from './pages/NoticeDetailPage';
import PlaceholderPage from './pages/PlaceholderPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="notices/:id" element={<NoticeDetailPage />} />
        <Route path="login" element={<PlaceholderPage title="로그인" />} />
        <Route path="signup" element={<PlaceholderPage title="회원가입" />} />
        <Route path="me" element={<PlaceholderPage title="마이페이지" />} />
        <Route path="*" element={<PlaceholderPage title="없는 페이지예요" desc="주소를 다시 확인해 주세요." />} />
      </Route>
    </Routes>
  );
}
