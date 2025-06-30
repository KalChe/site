import React, { useRef } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import ModelPage, { Fact } from './ModelPage';
import evidence from '../evidence.json';
import { millions, percent } from '../format';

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
      {[...Array(30)].map((_, i) => (
        <Bar key={i} index={i} mouseX={mouseX} total={30} />
      ))}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-full h-[1px] bg-secondary/10"></div>
      </div>
      <div className="absolute bottom-6 right-6 text-xs text-echonet/40 font-sans tracking-widest font-semibold">
        ILLUSTRATION ONLY
      </div>
    </div>
  );
};

const Bar = ({ index, mouseX, total }) => {
  // rough width of the panel in pixels
  const width = 500;
  const barX = (index / total) * width;

  const height = useTransform(mouseX, (val) => {
    const dist = Math.abs(val - barX);
    const interaction = Math.max(0, 150 - dist) * 1.5;
    return 20 + Math.random() * 50 + interaction;
  });

  const color = useTransform(mouseX, (val) => {
    const dist = Math.abs(val - barX);
    return dist < 100 ? '#C2410C' : '#d6d3d1';
  });

  return <motion.div className="w-2 rounded-full" style={{ height, backgroundColor: color }} />;
};

const result = evidence.echonet;
const [correct, clips] = result.test_accuracy_fraction;

const EchoNet = () => {
  return (
    <ModelPage
      title="EchoNet"
      modelId="echonet"
      themeColor="#C2410C"
      workInProgress
      description="A voice fatigue classifier with a multi-scale CNN and a transformer."
      summary={
        <>
          EchoNet is meant to tell alert speech from fatigued speech. Only the checkpoint is on this
          site. The training code and data are not in these repos yet, so several items below are
          still open.
        </>
      }
      visual={<EchoNetVisual />}
    >
      <Fact label="Task">
        Classification of one speech clip into {result.classes} classes.
      </Fact>

      <Fact label="Input">
        Audio sampled at {result.sample_rate_hz / 1000} kHz in {result.clip_seconds} second clips,
        per the config stored in the checkpoint. The checkpoint holds its own mel spectrogram step.
      </Fact>

      <Fact label="Architecture as released">
        Four convolution blocks with parallel kernel sizes and squeeze-and-excitation, a{' '}
        {result.transformer_layers}-layer transformer and a two-layer classifier. The file also
        holds a contrastive head and a second classifier named gender_adversarial.{' '}
        {millions(result.parameters)} learned parameters.
      </Fact>

      <Fact label="Trained on">
      </Fact>

      <Fact label="Reported results">
        Test accuracy {percent(result.test_accuracy)}, stored in the checkpoint at epoch{' '}
        {result.epoch}. The stored value equals {correct} of {clips}, so the test set may hold as
        few as {clips} clips.
      </Fact>

      <Fact label="Known limits">
        The training and evaluation code is not in these repos yet. No F1 or AUC result is in these
        repos. No test across languages is in these repos.
      </Fact>
    </ModelPage>
  );
};

export default EchoNet;
