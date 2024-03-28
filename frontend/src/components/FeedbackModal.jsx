import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import API_BASE_URL from '../config';

const FeedbackModal = ({ onClose }) => {
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await fetch(`${API_BASE_URL}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          category: 'general',
        }),
      });
      setSubmitted(true);
      setTimeout(onClose, 2000);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary/20 backdrop-blur-sm p-4">
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-surface rounded-2xl shadow-2xl p-8 max-w-md w-full relative"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-secondary/40 hover:text-primary transition-colors bg-secondary/5 p-2 rounded-full"
        >
          <X size={16} />
        </button>

        <h3 className="text-xl font-serif font-bold mb-2 text-primary">Usage Feedback</h3>
        <p className="text-secondary/70 text-sm mb-6">
          Help us improve the suite for the research community.
        </p>

        {submitted ? (
          <div className="text-center py-8 text-neuralgraph bg-neuralgraph/5 rounded-xl border border-neuralgraph/10">
            <p className="font-medium">Thank you. Feedback recorded.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <textarea
              required
              rows="4"
              className="w-full bg-background border border-secondary/10 rounded-xl p-4 text-primary focus:border-primary/20 focus:outline-none transition-colors resize-none"
              placeholder="Describe your issue or suggestion..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            ></textarea>
            <button
              type="submit"
              className="w-full bg-primary text-white rounded-lg py-3 hover:bg-black transition-colors font-medium shadow-lg hover:shadow-xl"
            >
              Submit Feedback
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
};

export default FeedbackModal;
