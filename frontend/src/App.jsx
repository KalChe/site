import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import BrainGate from './pages/BrainGate';
import EchoNet from './pages/EchoNet';
import NeuralGraph from './pages/NeuralGraph';
import Research from './pages/Research';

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
          </Routes>
        </main>

        <footer className="py-12 text-center border-t border-primary/5 mt-12 bg-white/50 backdrop-blur-sm">
          <p className="font-serif italic text-secondary text-2xl mb-4">
            "Defined by code quality, not insurance coverage"
          </p>
          <p className="text-sm text-secondary/60 font-sans tracking-wide">
            © Neural Tools. All rights reserved. Research use only.
          </p>
        </footer>
      </div>
    </Router>
  );
}

export default App;
