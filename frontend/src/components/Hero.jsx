import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const Hero = () => {
  return (
    <section className="min-h-[80vh] flex flex-col lg:flex-row items-center justify-between relative overflow-hidden py-12">
      <div className="z-10 w-full lg:w-1/2 space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        >
          <span className="inline-block py-1 px-3 rounded-full bg-secondary/5 text-secondary text-sm font-medium tracking-wide mb-6">
            Open Source Medical Intelligence
          </span>
          <h1 className="text-5xl lg:text-7xl font-serif font-medium leading-[1.1] mb-6 text-primary">
            Accessibility for <br />
            <span className="italic text-secondary">researchers</span> into <br />
            neural intelligence.
          </h1>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="text-xl text-secondary/80 max-w-lg leading-relaxed font-light"
        >
          Translating the geometry of artificial intelligence errors into the detection of
          biological crises.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="flex flex-wrap gap-4"
        >
          <Link
            to="/braingate"
            className="bg-primary text-white rounded-full px-8 py-4 font-medium hover:bg-black transition-all hover:shadow-lift flex items-center gap-2 group"
          >
            Begin Analysis
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link
            to="/research"
            className="bg-white text-primary border border-primary/10 rounded-full px-8 py-4 font-medium hover:bg-gray-50 transition-colors hover:shadow-soft"
          >
            View Research
          </Link>
        </motion.div>
      </div>

      <div className="w-full lg:w-1/2 h-[500px] relative flex items-center justify-center mt-12 lg:mt-0">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1 }}
          className="relative w-full h-full"
        >
          {/* Neural Network Visualization */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative w-96 h-96">
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 to-secondary/5 rounded-full animate-pulse blur-3xl" />

              {/* Central Hub */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-white rounded-full shadow-2xl border border-secondary/10 z-20 flex items-center justify-center">
                <div className="w-24 h-24 rounded-full border border-secondary/20 flex items-center justify-center">
                  <div className="w-2 h-2 bg-primary rounded-full animate-ping" />
                </div>
              </div>

              {/* Satellite Nodes */}
              {[...Array(6)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute w-12 h-12 bg-white rounded-full shadow-lg border border-secondary/5 flex items-center justify-center z-10"
                  style={{
                    top: '50%',
                    left: '50%',
                  }}
                  animate={{
                    x: Math.cos(i * 60 * (Math.PI / 180)) * 140,
                    y: Math.sin(i * 60 * (Math.PI / 180)) * 140,
                  }}
                  transition={{ duration: 2, delay: i * 0.1 }}
                >
                  <div className="w-1.5 h-1.5 bg-secondary/40 rounded-full" />
                </motion.div>
              ))}

              {/* Connecting Lines (Simulated via SVG) */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none -z-10 animate-spin-slow"
                style={{ animationDuration: '60s' }}
              >
                <circle
                  cx="50%"
                  cy="50%"
                  r="140"
                  stroke="currentColor"
                  strokeWidth="1"
                  className="text-secondary/10"
                  fill="none"
                />
                <path d="M192,192 L332,192" stroke="currentColor" className="text-secondary/5" />
              </svg>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;
