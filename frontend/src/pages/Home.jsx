import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Brain, Activity, Mic } from 'lucide-react';
import FeedbackModal from '../components/FeedbackModal';
import Hero from '../components/Hero';
import About from '../components/About';
import API_BASE_URL from '../config';
import DownloadSection from '../components/DownloadSection';

const ModelCard = ({ title, desc, path, delay, icon: Icon, theme }) => (
  <Link to={path} className="block h-full group">
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      whileHover={{ y: -4, boxShadow: '0 20px 40px -5px rgba(0,0,0,0.05)' }}
      className="bg-surface rounded-2xl p-8 h-full flex flex-col justify-between shadow-soft border border-slate-100 transition-all duration-300"
    >
      <div>
        <div className={`mb-6 p-4 rounded-full w-fit bg-${theme}/10 text-${theme}`}>
          <Icon size={32} strokeWidth={1.5} />
        </div>
        <h3 className="text-2xl font-serif font-bold mb-3 text-primary">{title}</h3>
        <p className="text-secondary/80 text-sm leading-relaxed mb-8">{desc}</p>
      </div>
      <div className="inline-flex items-center gap-2 text-sm font-medium text-primary transition-all group-hover:gap-3">
        <span>Explore Model</span> <ArrowRight size={16} className={`text-${theme}`} />
      </div>
    </motion.div>
  </Link>
);

const Home = () => {
  const [totalDownloads, setTotalDownloads] = useState(0);
  const [showFeedback, setShowFeedback] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE_URL}/stats`)
      .then((res) => res.json())
      .then((data) => {
        if (!data) {
          setTotalDownloads(0);
          return;
        }
        const total = (data.braingate || 0) + (data.echonet || 0) + (data.neuralgraph || 0);
        setTotalDownloads(total);
      })
      .catch((err) => {
        console.error(err);
        setTotalDownloads(0);
      });
  }, []);

  return (
    <div className="flex flex-col gap-24 pb-24">
      <Hero />

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
        <ModelCard
          title="BrainGate"
          desc="Alzheimers detection via Graph Attention Transformers on MRI scans."
          path="/braingate"
          delay={0.2}
          icon={Brain}
          theme="braingate"
        />
        <ModelCard
          title="EchoNet"
          desc="Voice-based fatigue detection using contrastive learning & transformers."
          path="/echonet"
          delay={0.4}
          icon={Mic}
          theme="echonet"
        />
        <ModelCard
          title="NeuralGraph"
          desc="Seizure detection using GNNs and RL personalization."
          path="/neuralgraph"
          delay={0.6}
          icon={Activity}
          theme="neuralgraph"
        />
      </section>

      <About />

      <DownloadSection />

      <section className="text-center pt-16 border-t border-secondary/10">
        <div className="text-secondary/60 font-sans font-medium text-sm mb-4 tracking-wide">
          Joined by global researchers
        </div>
        <div className="text-5xl md:text-6xl font-serif font-medium text-primary mb-12">
          {(totalDownloads || 0).toLocaleString()}
        </div>

        <button
          onClick={() => setShowFeedback(true)}
          className="bg-primary text-white px-8 py-3 rounded-full text-sm font-medium hover:bg-black transition-all hover:shadow-lg"
        >
          Submit Feedback
        </button>
      </section>

      {showFeedback && <FeedbackModal onClose={() => setShowFeedback(false)} />}
    </div>
  );
};

export default Home;
