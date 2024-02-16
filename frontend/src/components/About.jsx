import React from 'react';
import { motion } from 'framer-motion';

const About = () => {
  return (
    <section className="py-24 px-6 bg-secondary/5 rounded-3xl my-24 relative overflow-hidden">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
        <div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <span className="text-sm font-bold tracking-widest uppercase text-secondary/60 mb-4 block">
              Our Philosophy
            </span>
            <h2 className="text-4xl md:text-5xl font-serif text-primary mb-8 leading-tight">
              Mapping the <br />
              <span className="italic text-secondary">Invisible Geometry.</span>
            </h2>
          </motion.div>

          <div className="space-y-6 text-lg text-secondary/80 font-sans leading-relaxed">
            <p>
              Just as LLM failures stem from "trajectory trapping" in high-dimensional latent space,
              biological crises manifest as specific topological signatures that can be mapped,
              predicted, and understood.
            </p>
            <blockquote className="border-l-2 border-primary pl-6 py-2 mt-8 text-primary font-serif italic text-xl">
              "Democratizing neurological diagnostics by making the geometry of the brain visible to
              code."
            </blockquote>
          </div>
        </div>

        <div className="relative h-full min-h-[400px] flex items-center justify-center">
          {/* Abstract Visual Representation */}
          <div className="relative w-64 h-64 border border-primary/20 rounded-full flex items-center justify-center animate-float">
            <div className="absolute inset-0 border border-secondary/10 rounded-full scale-150" />
            <div className="absolute inset-0 border border-secondary/5 rounded-full scale-[2]" />
            <div className="w-48 h-48 bg-surface rounded-full shadow-soft flex items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-tr from-braingate/10 to-transparent" />
              <div className="w-2 h-2 bg-primary rounded-full z-10" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
