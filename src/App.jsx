import { Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import MatchSignal from './pages/MatchSignal';
import CompanyDetail from './pages/CompanyDetail';

/* Flow: Landing → Match Signal → Company Detail + Outreach.
   Replaces the prototype's full-page localStorage navigation with the router;
   handoff state still travels via the store (localStorage) per spec. */
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/match" element={<MatchSignal />} />
      <Route path="/company" element={<CompanyDetail />} />
      <Route path="*" element={<Landing />} />
    </Routes>
  );
}
