import React, { useRef } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import ModelPage from './ModelPage';

const EchoNetVisual = () => {
  const ref = useRef(null);
  const mouseX = useMotionValue(0);

  const handleMouseMove = (e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    mouseX.set(x);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      className="relative w-full h-full flex items-center justify-center gap-1 bg-surface cursor-ew-resize"
    >
      {/* Audio Waveform Visualization */}
      {[...Array(30)].map((_, i) => (
        <Bar key={i} index={i} mouseX={mouseX} total={30} />
      ))}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-full h-[1px] bg-secondary/10"></div>
      </div>
      <div className="absolute bottom-6 right-6 text-xs text-echonet/40 font-sans tracking-widest font-semibold">
        SPECTRAL ANALYSIS
      </div>
    </div>
  );
};

const Bar = ({ index, mouseX, total }) => {
  const width = 500; // Approximate width of container
  const barX = (index / total) * width;

  const height = useTransform(mouseX, (val) => {
    const dist = Math.abs(val - barX);
    const wave = Math.sin(index * 0.5 + Date.now() * 0.001) * 20; // Base animation
    const interaction = Math.max(0, 150 - dist) * 1.5; // Mouse influence
    return 20 + Math.random() * 50 + interaction;
  });

  const color = useTransform(mouseX, (val) => {
    const dist = Math.abs(val - barX);
    // Terracotta (echonet) : Stone-300
    return dist < 100 ? '#C2410C' : '#d6d3d1';
  });

  return <motion.div className="w-2 rounded-full" style={{ height, backgroundColor: color }} />;
};

const EchoNet = () => {
  return (
    <ModelPage
      title="EchoNet"
      modelId="echonet"
      themeColor="#C2410C"
      description="Language-agnostic vocal fatigue detection via Multi-Scale CNN + Transformers."
      techSpecs={
        <>
          <p className="mb-4 text-secondary/80">
            EchoNet is a language-agnostic vocal fatigue detector that analyzes acoustic biomarkers
            in human speech. It employs a hybrid <strong>Multi-Scale CNN + Transformer</strong>{' '}
            architecture with Contrastive Learning and Squeeze-Excitation attention to distinguish
            between alert and fatigued states, regardless of spoken language.
          </p>
          <ul className="space-y-3 text-sm text-secondary/70">
            <li className="flex items-start gap-2">
              <span className="text-echonet font-bold">Input:</span> Raw Audio (16kHz, 5-second
              segments)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-echonet font-bold">Architecture:</span> Multi-Scale CNN +
              4-Layer Transformer
            </li>
            <li className="flex items-start gap-2">
              <span className="text-echonet font-bold">Features:</span> 48+ Vocal Biomarkers (MFCCs,
              Jitter, Shimmer, HNR, Prosody)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-echonet font-bold">Performance:</span> 82.4% Accuracy, 81.3% F1,
              78.4% AUC-ROC
            </li>
            <li className="flex items-start gap-2">
              <span className="text-echonet font-bold">Deployment:</span> PyTorch (4.77M parameters,
              CPU/GPU)
            </li>
          </ul>
        </>
      }
      visual={<EchoNetVisual />}
    />
  );
};

export default EchoNet;
