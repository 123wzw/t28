import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Subgraphs from "@/pages/Subgraphs";
import Environment from "@/pages/Environment";
import History from "@/pages/History";
import SchemaDiff from "@/pages/SchemaDiff";
import ErrorToast from "@/components/ErrorToast";

export default function App() {
  return (
    <Router>
      <ErrorToast />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/subgraphs" element={<Subgraphs />} />
          <Route path="/environment" element={<Environment />} />
          <Route path="/history" element={<History />} />
          <Route path="/diff" element={<SchemaDiff />} />
        </Route>
      </Routes>
    </Router>
  );
}
