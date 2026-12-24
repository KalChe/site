import React, { Suspense } from 'react';
import { BrowserRouter as Router, Navigate, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import ADNet from './pages/ADNet';
import NeuralGraph from './pages/NeuralGraph';

// the runner brings onnxruntime, so it loads on its route
const Run = React.lazy(() => import('./pages/Run'));

function App() {
  return (
    <Router>
      <Navbar />

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/adnet" element={<ADNet />} />
          {/* the name of this model until 2026-12-24 */}
          <Route path="/braingate" element={<Navigate to="/adnet" replace />} />
          <Route path="/neuralgraph" element={<NeuralGraph />} />
          <Route
            path="/run"
            element={
              <Suspense fallback={<p>Loading the runner.</p>}>
                <Run />
              </Suspense>
            }
          />
          <Route path="*" element={<p>There is no page at this address.</p>} />
        </Routes>
      </main>

      <footer>
        © Neural Tools · Research use only. Not for diagnosis. · <a href="https://github.com/KalChe/site">Code</a>
      </footer>
    </Router>
  );
}

export default App;
