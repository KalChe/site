import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import FeedbackForm from '../components/FeedbackForm';

const MODELS = [
  {
    title: 'BrainGate',
    path: '/braingate',
    desc: 'Sorts single MRI slices into AD, MCI or CN with a graph attention network.',
  },
  {
    title: 'NeuralGraph',
    path: '/neuralgraph',
    desc: 'Seizure detection on EEG windows with a 1D convolutional network.',
  },
];

const STEPS = [
  {
    title: 'Get a model file.',
    text:
      'The Run page has a download link for the .onnx file of each model. It can also fetch an ' +
      '.onnx file from a public Hugging Face repo.',
  },
  {
    title: 'Load the model and your data.',
    text:
      'Drop the file on the Run page, or type the repo there. Then drop your data. NeuralGraph ' +
      'takes one CSV file and BrainGate takes PNG or JPEG images.',
  },
  {
    title: 'The model runs in the tab.',
    text:
      'The run starts once both are loaded. The results show on the page and can be saved as a ' +
      'CSV file.',
  },
];

const Home = () => {
  const [showFeedback, setShowFeedback] = useState(false);

  return (
    <>
      <h1>Research tools for MRI slices and EEG windows</h1>
      <p className="lead">
        The trained weights of BrainGate and NeuralGraph are free to download. Both models also run
        in your browser tab on your own files.
      </p>
      <p>Research use only. Not for diagnosis.</p>
      <p>
        <Link to="/run" className="button">
          Run a model in your browser
        </Link>
      </p>

      <section aria-labelledby="models">
        <h2 id="models">Models</h2>
        <ul className="models">
          {MODELS.map((model) => (
            <li key={model.path}>
              <Link to={model.path}>{model.title}</Link>
              <span>{model.desc}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-it-works">
        <h2 id="how-it-works">How a run works</h2>
        <ol>
          {STEPS.map((step) => (
            <li key={step.title}>
              <strong>{step.title}</strong> {step.text}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="about">
        <h2 id="about">About</h2>

        {showFeedback ? (
          <FeedbackForm onClose={() => setShowFeedback(false)} />
        ) : (
          <button type="button" className="link" onClick={() => setShowFeedback(true)}>
            Send feedback
          </button>
        )}
      </section>
    </>
  );
};

export default Home;
