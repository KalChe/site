import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import ModelPage from './ModelPage';

const NeuralGraphVisual = () => {
  const ref = useRef(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const handleMouseMove = (e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left - rect.width / 2);
    mouseY.set(e.clientY - rect.top - rect.height / 2);
  };

  const springConfig = { damping: 20, stiffness: 200 };
  const x = useSpring(mouseX, springConfig);
  const y = useSpring(mouseY, springConfig);

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      className="relative w-full h-full flex items-center justify-center bg-surface overflow-hidden"
    >
      {/* Graph Network Visualization */}
      <svg className="absolute inset-0 w-full h-full p-8 overflow-visible">
        <defs>
          <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" style={{ stopColor: '#15803D', stopOpacity: 0.2 }} />
            <stop offset="100%" style={{ stopColor: '#15803D', stopOpacity: 0.8 }} />
          </linearGradient>
        </defs>

        <GraphConnection p1={{ x: 100, y: 100 }} p2={{ x: 300, y: 150 }} mouseX={x} mouseY={y} />
        <GraphConnection p1={{ x: 300, y: 150 }} p2={{ x: 200, y: 300 }} mouseX={x} mouseY={y} />
        <GraphConnection p1={{ x: 200, y: 300 }} p2={{ x: 100, y: 100 }} mouseX={x} mouseY={y} />
        <GraphConnection p1={{ x: 300, y: 150 }} p2={{ x: 400, y: 250 }} mouseX={x} mouseY={y} />
        <GraphConnection p1={{ x: 400, y: 250 }} p2={{ x: 200, y: 300 }} mouseX={x} mouseY={y} />

        {/* Nodes */}
        {[
          { x: 100, y: 100 },
          { x: 300, y: 150 },
          { x: 200, y: 300 },
          { x: 400, y: 250 },
        ].map((pos, i) => (
          <GraphNode key={i} cx={pos.x} cy={pos.y} mouseX={x} mouseY={y} index={i} />
        ))}
      </svg>

      <div className="absolute top-8 left-8 text-xs text-neuralgraph/40 font-sans tracking-widest font-semibold">
        CONNECTIVITY MATRIX
      </div>
    </div>
  );
};

const GraphNode = ({ cx, cy, mouseX, mouseY, index }) => {
  // Parallax effect
  const x = useTransform(mouseX, (val) => cx + val * (0.05 + index * 0.01));
  const y = useTransform(mouseY, (val) => cy + val * (0.05 + index * 0.01));

  return (
    <motion.circle
      cx={x}
      cy={y}
      r="8"
      fill="#15803D"
      stroke="rgba(0,0,0,0.1)"
      strokeWidth="2"
      whileHover={{ scale: 1.5 }}
    />
  );
};

const GraphConnection = ({ p1, p2, mouseX, mouseY }) => {
  // Calculate dynamic path based on node positions (simplified parallax)
  const x1 = useTransform(mouseX, (val) => p1.x + val * 0.05);
  const y1 = useTransform(mouseY, (val) => p1.y + val * 0.05);
  const x2 = useTransform(mouseX, (val) => p2.x + val * 0.06); // Slightly different factor for p2
  const y2 = useTransform(mouseY, (val) => p2.y + val * 0.06);

  return (
    <motion.line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke="#15803D"
      strokeWidth="2"
      strokeOpacity="0.2"
    />
  );
};

const NeuralGraph = () => {
  return (
    <ModelPage
      title="NeuralGraph"
      modelId="neuralgraph"
      themeColor="#15803D"
      description="Seizure detection via Spatial-Temporal Graph Neural Networks on EEG data."
      techSpecs={
        <>
          <p className="mb-4 text-secondary/80">
            NeuralGraph is a seizure detection system that uses{' '}
            <strong>Graph Neural Networks (GNNs)</strong> to analyze multi-channel EEG data by
            modeling brain regions as interconnected nodes. It captures spatial relationships
            between EEG channels and temporal patterns to identify seizure events with graph
            attention mechanisms.
          </p>
          <ul className="space-y-3 text-sm text-secondary/70">
            <li className="flex items-start gap-2">
              <span className="text-neuralgraph font-bold">Input:</span> Multi-channel EEG (CHB-MIT
              Database)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-neuralgraph font-bold">Architecture:</span> Spatial-Temporal GNN
              + Graph Attention
            </li>
            <li className="flex items-start gap-2">
              <span className="text-neuralgraph font-bold">Performance:</span> 90.7% Accuracy, 96.3%
              AUC-ROC, 90.2% Sensitivity
            </li>
            <li className="flex items-start gap-2">
              <span className="text-neuralgraph font-bold">Threshold:</span> Optimized at 0.3 (9.2%
              FP rate)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-neuralgraph font-bold">Deployment:</span> Edge-Ready (Raspberry
              Pi 4 Compatible)
            </li>
          </ul>
        </>
      }
      visual={<NeuralGraphVisual />}
    />
  );
};

export default NeuralGraph;
