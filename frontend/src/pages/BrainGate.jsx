import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import ModelPage from './ModelPage';

const BrainGateVisual = () => {
  const ref = useRef(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const handleMouseMove = (e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    mouseX.set(x);
    mouseY.set(y);
  };

  const springConfig = { damping: 25, stiffness: 150 };
  const x = useSpring(mouseX, springConfig);
  const y = useSpring(mouseY, springConfig);

  // Create a grid of points
  const points = [];
  const gridSize = 8;
  const spacing = 40;

  for (let i = 0; i < gridSize; i++) {
    for (let j = 0; j < gridSize; j++) {
      points.push({ x: (i - gridSize / 2) * spacing, y: (j - gridSize / 2) * spacing });
    }
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      className="relative w-full h-full flex items-center justify-center overflow-hidden cursor-crosshair bg-surface"
    >
      <div className="absolute inset-0 bg-gradient-to-tr from-braingate/5 to-transparent" />

      {/* Interactive Grid */}
      <div className="relative z-10">
        {points.map((point, i) => {
          return <Point key={i} baseX={point.x} baseY={point.y} mouseX={x} mouseY={y} />;
        })}
      </div>

      <div className="absolute bottom-6 left-6 text-xs text-braingate/40 font-sans tracking-widest font-semibold">
        TOPOLOGICAL MAP
      </div>
    </div>
  );
};

const Point = ({ baseX, baseY, mouseX, mouseY }) => {
  const x = useTransform(mouseX, (val) => baseX + val * 0.05 + baseX * 0.01 * val * 0.01);
  const y = useTransform(mouseY, (val) => baseY + val * 0.05 + baseY * 0.01 * val * 0.01);

  const scale = useTransform(mouseX, (val) => {
    const dist = Math.sqrt(Math.pow(val - baseX, 2) + Math.pow(mouseY.get() - baseY, 2));
    return Math.max(0.5, 1.5 - dist / 500);
  });

  const color = useTransform(mouseX, (val) => {
    const dist = Math.sqrt(Math.pow(val - baseX, 2) + Math.pow(mouseY.get() - baseY, 2));
    return dist < 150 ? '#4C1D95' : '#cbd5e1';
  });

  return (
    <motion.div
      style={{ x, y, scale, backgroundColor: color }}
      className="absolute w-2 h-2 rounded-full shadow-sm"
    />
  );
};

const BrainGate = () => {
  return (
    <ModelPage
      title="BrainGate"
      modelId="braingate"
      themeColor="#4C1D95"
      description="Explainable Multi-Scale Graph Attention for Alzheimer's Disease Classification."
      techSpecs={
        <>
          <p className="mb-4 text-secondary/80">
            BRAINGateNet is a graph-based deep learning framework designed to classify structural
            MRI scans into Alzheimer's Disease (AD), Mild Cognitive Impairment (MCI), and
            Cognitively Normal (CN) stages. It transforms 2D MRI slices into dynamic patch-based
            graphs, utilizing sinusoidal positional encodings and multi-head attention to capture
            both local intensity features and global topological relationships.
          </p>
          <ul className="space-y-3 text-sm text-secondary/70">
            <li className="flex items-start gap-2">
              <span className="text-braingate font-bold">Input:</span> T1-weighted MRI scans (ADNI
              Dataset).
            </li>
            <li className="flex items-start gap-2">
              <span className="text-braingate font-bold">Preprocessing:</span> Skull stripping, bias
              field correction, slice extraction.
            </li>
            <li className="flex items-start gap-2">
              <span className="text-braingate font-bold">Backbone:</span> Custom Graph Attention
              Network (GAT) with Patch Embedding.
            </li>
            <li className="flex items-start gap-2">
              <span className="text-braingate font-bold">Performance:</span> 94.7% Accuracy on AD vs
              CN classification.
            </li>
            <li className="flex items-start gap-2">
              <span className="text-braingate font-bold">Explainability:</span> Attention heatmaps
              highlighting hippocampal atrophy.
            </li>
          </ul>
        </>
      }
      visual={<BrainGateVisual />}
    />
  );
};

export default BrainGate;
