import React from 'react';
import { motion } from 'framer-motion';

const Research = () => {
  return (
    <div className="min-h-screen pt-40 px-6 pb-20 flex flex-col items-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-2xl"
      >
        <span className="inline-block py-1 px-3 rounded-full bg-secondary/5 text-secondary text-sm font-medium tracking-wide mb-8">
          Library
        </span>
        <h1 className="text-5xl md:text-7xl font-serif font-medium mb-8 text-primary">
          Research & <br /> <span className="text-secondary italic">Publications</span>
        </h1>
        <p className="text-xl text-secondary/70 leading-relaxed mb-12">
          Technical methodology, validation, and whitepapers acting as the foundation for the Neural
          Tools suite.
        </p>

        <div className="p-12 border border-dashed border-secondary/20 rounded-2xl bg-secondary/5">
          <p className="text-secondary font-medium">Coming Soon</p>
          <p className="text-sm text-secondary/50 mt-2">
            The repository is currently being indexed.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Research;
