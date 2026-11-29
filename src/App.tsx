import { Routes, Route } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import HomePage from './pages/home';
import IntroPage from './pages/intro';
import GlossaryPage from './pages/glossary';
import MistakesPage from './pages/mistakes';
import SyntaxPage from './pages/syntax';
import RegisterPage from './pages/register';
import ReadingPage from './pages/reading';
import InvokePage from './pages/invoke';
import FieldPage from './pages/field';
import ControlFlowPage from './pages/controlflow';
import ComparePage from './pages/compare';
import PlaygroundPage from './pages/playground';
import InstructionPage from './pages/instruction';
import CheatsheetPage from './pages/cheatsheet';

function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        {/* 第 0 章 · 入门准备 */}
        <Route path="/intro" element={<IntroPage />} />
        <Route path="/glossary" element={<GlossaryPage />} />
        <Route path="/mistakes" element={<MistakesPage />} />
        {/* 第 1 章 · 看懂一个文件 */}
        <Route path="/syntax" element={<SyntaxPage />} />
        <Route path="/register" element={<RegisterPage />} />
        {/* 第 2 章 · 读懂每条指令 */}
        <Route path="/reading" element={<ReadingPage />} />
        <Route path="/invoke" element={<InvokePage />} />
        <Route path="/field" element={<FieldPage />} />
        <Route path="/controlflow" element={<ControlFlowPage />} />
        {/* 第 3 章 · 融会贯通 */}
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/playground" element={<PlaygroundPage />} />
        <Route path="/instruction" element={<InstructionPage />} />
        <Route path="/cheatsheet" element={<CheatsheetPage />} />
      </Routes>
    </AppLayout>
  );
}

export default App;
