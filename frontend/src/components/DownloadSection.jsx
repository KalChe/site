import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Github } from 'lucide-react';
import { SHOW_DOWNLOAD_COUNTS } from '../config';
import { fetchStats, totalRequests } from '../stats';

const DownloadSection = () => {
  const [requests, setRequests] = useState(0);

  useEffect(() => {
    fetchStats('/stats').then((stats) => setRequests(totalRequests(stats)));
  }, []);

  return (
    <section className="py-24 px-6 bg-secondary/5 border-t border-secondary/5">
      <div className="max-w-4xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          {SHOW_DOWNLOAD_COUNTS && (
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full shadow-sm mb-6">
              <span className="text-secondary/60 text-xs font-semibold uppercase tracking-widest">
                {requests.toLocaleString()} download requests
              </span>
            </div>
          )}

          <h2 className="text-4xl md:text-5xl font-serif text-primary mb-6">
            Weights for three <br /> <span className="italic text-secondary">research models.</span>
          </h2>

          <p className="text-secondary/70 text-lg mb-10 max-w-2xl mx-auto">
            The trained weights for all three models are free to download from each model page.
            Preprocessing code and containers are not on this site.
          </p>

          <div className="flex flex-col gap-4 justify-center items-center">
            <div className="group flex items-center gap-3 bg-primary/80 text-white px-8 py-4 rounded-full font-medium cursor-default">
              <Github size={20} />

            </div>
            <span className="text-secondary/60 text-sm italic">* Work in progress</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default DownloadSection;
