import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Check, AlertTriangle, ArrowRight, Github } from 'lucide-react';
import API_BASE_URL from '../config';

const DownloadSection = () => {
  const [downloads, setDownloads] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [hasDownloaded, setHasDownloaded] = useState(false);
  const [formData, setFormData] = useState({ email: '', useCase: '' });
  const [status, setStatus] = useState('idle'); // idle, loading, success, error

  useEffect(() => {
    // Fetch stats
    fetch(`${API_BASE_URL}/stats`)
      .then((res) => res.json())
      .then((data) => {
        if (!data) {
          setDownloads(0);
          return;
        }
        const total = (data.braingate || 0) + (data.echonet || 0) + (data.neuralgraph || 0);
        setDownloads(total || 0);
      })
      .catch((err) => {
        console.error('Failed to fetch stats', err);
        setDownloads(0);
      });

    // Check local storage
    if (localStorage.getItem('neurograph_downloaded')) {
      setHasDownloaded(true);
    }
  }, []);

  const handleDownloadClick = () => {
    if (hasDownloaded) return;
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('loading');

    try {
      const response = await fetch(`${API_BASE_URL}/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          use_case: formData.useCase,
          user_info: {
            userAgent: navigator.userAgent,
            timestamp: new Date().toISOString(),
          },
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('success');
        setHasDownloaded(true);
        localStorage.setItem('neurograph_downloaded', 'true');
        setDownloads((prev) => prev + 1);

        // Simulate download
        const link = document.createElement('a');
        link.href = data.download_url; // In real app this would be a real file
        link.setAttribute('download', 'NeuroGraph_Installer.zip');
        document.body.appendChild(link);
        // link.click(); // Commented out for demo as file doesn't exist
        alert(`Download started! (Simulated URL: ${data.download_url})`);
        document.body.removeChild(link);

        setTimeout(() => setIsModalOpen(false), 2000);
      } else {
        setStatus('error');
        alert(data.detail || 'Download failed');
      }
    } catch (error) {
      setStatus('error');
      console.error(error);
    }
  };

  return (
    <section className="py-24 px-6 bg-secondary/5 border-t border-secondary/5">
      <div className="max-w-4xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full shadow-sm mb-6">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-secondary/60 text-xs font-semibold uppercase tracking-widest">
              {(downloads || 0).toLocaleString()} Active Researchers
            </span>
          </div>

          <h2 className="text-4xl md:text-5xl font-serif text-primary mb-6">
            Everything you need for <br />{' '}
            <span className="italic text-secondary">clinical deployment.</span>
          </h2>

          <p className="text-secondary/70 text-lg mb-10 max-w-2xl mx-auto">
            Open-source weights, pre-processing pipelines, and deployment containers for all three
            models are available for academic and non-commercial use.
          </p>

          <div className="flex flex-col gap-4 justify-center items-center">
            <div className="group flex items-center gap-3 bg-primary/80 text-white px-8 py-4 rounded-full font-medium cursor-default">
              <Github size={20} />
              <span>Code Repositories</span>
            </div>
            <span className="text-secondary/60 text-sm italic">* Work in progress</span>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary/20 backdrop-blur-sm p-4">
            {/* Modal functionality is now redirected to GitHub to simplify the "Suite" download or use the individual model modals */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-surface border border-secondary/10 p-8 rounded-2xl max-w-md w-full relative shadow-2xl"
            >
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-4 right-4 text-secondary/40 hover:text-primary transition-colors"
              >
                
              </button>
              <p className="text-center py-8 text-secondary">
                Please visit our GitHub repository for the full suite.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default DownloadSection;
