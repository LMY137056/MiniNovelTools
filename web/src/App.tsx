import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import Search from "@/pages/Search";
import NovelDetail from "@/pages/NovelDetail";
import Downloads from "@/pages/Downloads";
import Settings from "@/pages/Settings";
import Ranking from "@/pages/Ranking";

export default function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Search />} />
          <Route path="/search" element={<Navigate to="/" replace />} />
          <Route path="/ranking" element={<Ranking />} />
          <Route path="/novel/:id/:sourceId?" element={<NovelDetail />} />
          <Route path="/downloads" element={<Downloads />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}
