import { Routes, Route } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import HomePage from './pages/home';
import RegisterPage from './pages/register';
import PlaygroundPage from './pages/playground';
import InstructionPage from './pages/instruction';
import ControlFlowPage from './pages/controlflow';
import ComparePage from './pages/compare';
import CheatsheetPage from './pages/cheatsheet';
import SyntaxPage from './pages/syntax';

function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/playground" element={<PlaygroundPage />} />
        <Route path="/instruction" element={<InstructionPage />} />
        <Route path="/controlflow" element={<ControlFlowPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/cheatsheet" element={<CheatsheetPage />} />
        <Route path="/syntax" element={<SyntaxPage />} />
      </Routes>
    </AppLayout>
  );
}

export default App;
