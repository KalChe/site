import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Check, ArrowLeft, X, Users, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';
import API_BASE_URL from '../config';

const ModelPage = ({ title, description, techSpecs, modelId, visual, themeColor = '#1A1A1A' }) => {
  const [downloads, setDownloads] = useState(0);
  const [hasDownloaded, setHasDownloaded] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    useCase: '',
  });

  useEffect(() => {
    fetch(`${API_BASE_URL}/stats/${modelId}`)
      .then((res) => res.json())
      .then((data) => setDownloads(data?.downloads || 0))
      .catch((err) => {
        console.error(err);
        setDownloads(0);
      });

    if (localStorage.getItem(`download_${modelId}`)) {
      setHasDownloaded(true);
    }
  }, [modelId]);

  const handleDownloadClick = () => {
    if (hasDownloaded) return;
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (hasDownloaded) return;

    try {
      const res = await fetch(`${API_BASE_URL}/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model_id: modelId,
          email: formData.email,
          use_case: formData.useCase,
        }),
      });

      // a failed request may not return JSON (a proxy error page, for one),
      // so read the body defensively and keep the form open for a retry
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setHasDownloaded(true);
        localStorage.setItem(`download_${modelId}`, 'true');
        setDownloads((prev) => prev + 1);
        setShowModal(false);

        const downloadUrl = `${API_BASE_URL}${data.download_url}`;
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = `${modelId}_weights_v1.0.pt`;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();

        setTimeout(() => {
          document.body.removeChild(link);
        }, 100);
      } else {
        alert(data.error || 'Download failed. You can try again.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error. Please try again.');
    }
  };

  return (
    <>
      <div className="min-h-screen pt-32 px-6 pb-24">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-secondary hover:text-primary mb-12 transition-colors font-medium"
        >
          <ArrowLeft size={16} /> Back to Suite
        </Link>

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-start">
          {/* Left Content */}
          <div className="flex flex-col h-full">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-10"
            >
              <h1 className="text-5xl md:text-7xl font-serif font-medium mb-8 text-primary leading-tight">
                {title}
              </h1>
              <div
                className="text-lg md:text-xl leading-relaxed text-secondary border-l-2 pl-6"
                style={{ borderColor: themeColor }}
              >
                {description}
              </div>
            </motion.div>

            <div className="prose prose-lg text-secondary/80 font-light leading-relaxed mb-12">
              {/* Tech Specs Renderer - Assuming it contains <p> and <ul> */}
              {techSpecs}
            </div>

            <div className="mt-auto pt-8 border-t border-secondary/10">
              <div className="flex flex-col sm:flex-row gap-6 items-center">
                <button
                  onClick={handleDownloadClick}
                  disabled={hasDownloaded}
                  className={`
                    w-full sm:w-auto py-4 px-8 rounded-full transition-all flex items-center justify-center gap-3 font-medium text-white shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-1
                    ${hasDownloaded ? 'bg-secondary cursor-default' : 'bg-primary hover:bg-black'}
                  `}
                >
                  {hasDownloaded ? <Check size={20} /> : <Download size={20} />}
                  {hasDownloaded ? 'Access Granted' : 'Download Suite'}
                </button>

                <div className="flex items-center gap-3 text-sm text-secondary/60">
                  <span>Joined by {(downloads || 0).toLocaleString()}+ researchers worldwide</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Visual */}
          <div className="relative aspect-square lg:h-[600px] rounded-3xl bg-surface shadow-soft border border-secondary/5 overflow-hidden flex items-center justify-center p-8">
            {/* Visual Container */}
            <div className="relative w-full h-full rounded-2xl overflow-hidden bg-background/50 border border-secondary/5">
              {visual}
            </div>
          </div>
        </div>
      </div>

      {/* Download Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary/20 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-surface rounded-2xl shadow-2xl p-8 md:p-12 max-w-lg w-full relative"
            >
              <button
                onClick={() => setShowModal(false)}
                className="absolute top-6 right-6 text-secondary/40 hover:text-primary transition-colors bg-secondary/5 p-2 rounded-full"
              >
                <X size={20} />
              </button>

              <h2 className="text-3xl font-serif font-medium mb-2 text-primary">Begin Analysis</h2>
              <p className="text-secondary/70 mb-8">
                Please provide your research details to access the {title} model weights.
              </p>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-secondary/60">
                    Academic Email
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-background border border-secondary/10 rounded-lg px-4 py-3 text-primary focus:border-primary/20 outline-none transition-colors"
                    placeholder="name@institution.edu"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-secondary/60">
                    Research Intent
                  </label>
                  <textarea
                    required
                    value={formData.useCase}
                    onChange={(e) => setFormData({ ...formData, useCase: e.target.value })}
                    className="w-full bg-background border border-secondary/10 rounded-lg px-4 py-3 text-primary focus:border-primary/20 outline-none transition-colors resize-none mb-2"
                    rows={3}
                    placeholder="Briefly describe how you intend to use this model..."
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-primary text-white rounded-xl font-medium hover:bg-black transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                >
                  Confirm & Download
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ModelPage;
