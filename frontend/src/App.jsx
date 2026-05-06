import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import BrainGate from './pages/BrainGate';
import EchoNet from './pages/EchoNet';
import NeuralGraph from './pages/NeuralGraph';
import Research from './pages/Research';

// the runner brings onnxruntime, so it loads on its route
const Run = React.lazy(() => import('./pages/Run'));

function App() {
  return (
    <Router>
      <div className="min-h-screen relative bg-background text-primary selection:bg-accent/20">
        <div className="bg-noise" />

        <Navbar />

        <main className="pt-32 pb-12 px-6 max-w-7xl mx-auto">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/research" element={<Research />} />
            <Route path="/braingate" element={<BrainGate />} />
            <Route path="/echonet" element={<EchoNet />} />
            <Route path="/neuralgraph" element={<NeuralGraph />} />
            <Route
              path="/run"
              element={
                <Suspense fallback={<p className="pt-8 text-secondary">Loading the runner.</p>}>
                  <Run />
                </Suspense>
              }
            />
            <Route
              path="*"
              element={<p className="pt-32 text-secondary">There is no page at this address.</p>}
            />
          </Routes>
        </main>

        <footer className="py-12 text-center border-t border-primary/5 mt-12 bg-white/50 backdrop-blur-sm">
          <p className="font-serif italic text-secondary text-2xl mb-4">
            Research use only. Not for diagnosis.
          </p>
          <p className="text-sm text-secondary/60 font-sans tracking-wide">
            © Neural Tools. Free to download. Research use only.
          </p>
        </footer>
      </div>
    </Router>
  );
}

export default App;
