import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API_BASE_URL from '../config';
import { loadManifest } from '../run/models';

// children builds the paragraph from the model's manifest
// downloadId is the name the download server knows the model by
const ModelPage = ({ title, modelId, downloadId = modelId, codeUrl, children }) => {
  const [manifest, setManifest] = useState(null);
  const [hasDownloaded, setHasDownloaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    useCase: '',
  });

  useEffect(() => {
    loadManifest(modelId).then(setManifest);
  }, [modelId]);

  useEffect(() => {
    if (localStorage.getItem(`download_${modelId}`)) {
      setHasDownloaded(true);
    }
  }, [modelId]);

  const handleDownloadClick = () => {
    if (hasDownloaded) return;
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (hasDownloaded) return;

    try {
      const res = await fetch(`${API_BASE_URL}/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model_id: downloadId,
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
        setShowForm(false);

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

  const field = (name) => ({
    id: `download-${name}`,
    required: true,
    value: formData[name],
    onChange: (e) => setFormData({ ...formData, [name]: e.target.value }),
  });

  return (
    <>
      <h1>{title}</h1>

      {manifest && <p>{children(manifest)}</p>}

      {manifest?.limits?.length > 0 && (
        <section aria-labelledby="model-limits">
          <h2 id="model-limits">Limits</h2>
          <ul>
            {manifest.limits.map((limit) => (
              <li key={limit}>{limit}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="actions">
        <button type="button" onClick={handleDownloadClick} disabled={hasDownloaded}>
          {hasDownloaded ? 'Downloaded' : 'Download weights (.pt)'}
        </button>
        <Link to={`/run?model=${modelId}`}>Run in your browser</Link>
        {codeUrl && <a href={codeUrl}>Code</a>}
      </div>

      {showForm && (
        <section aria-labelledby="download-form">
          <h2 id="download-form">Download {title} weights</h2>
          <p>Fill in the form to download the .pt file.</p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="download-email">Email</label>
            <input type="email" autoFocus {...field('email')} />

            <label htmlFor="download-useCase">Intended use</label>
            <textarea rows={3} {...field('useCase')} />

            <div className="actions">
              <button type="submit">Download weights</button>
              <button type="button" onClick={() => setShowForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}
    </>
  );
};

export default ModelPage;
