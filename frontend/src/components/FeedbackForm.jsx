import React, { useState } from 'react';
import API_BASE_URL from '../config';

const FeedbackForm = ({ onClose }) => {
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFailed(false);

    try {
      const response = await fetch(`${API_BASE_URL}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          category: 'general',
        }),
      });

      if (!response.ok) {
        setFailed(true);
        return;
      }

      setSubmitted(true);
    } catch {
      setFailed(true);
    }
  };

  if (submitted) return <p>Thank you. Feedback recorded.</p>;

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="feedback-message">Tell me what went wrong or what is missing.</label>
      <textarea
        id="feedback-message"
        required
        autoFocus
        rows="4"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      {failed && <p className="error">Could not send the feedback. Please try again.</p>}
      <div className="actions">
        <button type="submit">Send feedback</button>
        <button type="button" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
};

export default FeedbackForm;
