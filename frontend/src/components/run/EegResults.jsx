import React, { useState } from 'react';
import ProbabilityChart from './ProbabilityChart';
import { count } from '../../format';
import { atOrAbove, confusion, positive } from '../../run/results';

// the table stops here, the csv download has every row
const TABLE_ROWS = 200;

const ConfusionCounts = ({ counts, classes }) => {
  const [negative, positiveName] = classes;

  return (
    <>
      <h3>Against the labels in your file</h3>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <td />
              <th scope="col">Called {positiveName}</th>
              <th scope="col">Called {negative}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Label 1</th>
              <td>{count(counts.tp)} true positive</td>
              <td>{count(counts.fn)} false negative</td>
            </tr>
            <tr>
              <th scope="row">Label 0</th>
              <td>{count(counts.fp)} false positive</td>
              <td>{count(counts.tn)} true negative</td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
};

const WindowTable = ({ windows, manifest }) => {
  const hasLabels = windows[0].label !== null;
  const shown = windows.slice(0, TABLE_ROWS);

  return (
    <>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Window</th>
              <th scope="col">Line in file</th>
              <th scope="col">Probability of {manifest.classes[1]}</th>
              <th scope="col">At or above {manifest.threshold}</th>
              {hasLabels && <th scope="col">Label</th>}
            </tr>
          </thead>
          <tbody>
            {shown.map((window, index) => (
              <tr key={window.line}>
                <td>{count(index + 1)}</td>
                <td>{count(window.line)}</td>
                <td>{positive(window).toFixed(4)}</td>
                <td>{positive(window) >= manifest.threshold ? 'yes' : 'no'}</td>
                {hasLabels && <td>{window.label}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {windows.length > TABLE_ROWS && (
        <p className="hint">
          Showing the first {count(TABLE_ROWS)} of {count(windows.length)} windows. The CSV download
          has all of them.
        </p>
      )}
    </>
  );
};

const EegResults = ({ windows, manifest }) => {
  const [view, setView] = useState('chart');

  const called = atOrAbove(windows, manifest.threshold);
  const counts = confusion(windows, manifest.threshold);
  const name = manifest.classes[1];

  return (
    <>
      <p>
        {count(called)} of {count(windows.length)} windows are at or above the threshold of{' '}
        {manifest.threshold} for {name}.
      </p>

      <div className="actions">
        <button type="button" aria-pressed={view === 'chart'} onClick={() => setView('chart')}>
          Chart
        </button>
        <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')}>
          Table
        </button>
      </div>

      {view === 'chart' ? (
        <ProbabilityChart
          values={windows.map(positive)}
          lines={windows.map((window) => window.line)}
          threshold={manifest.threshold}
          yLabel={`Probability of ${name}`}
        />
      ) : (
        <WindowTable windows={windows} manifest={manifest} />
      )}

      {counts && <ConfusionCounts counts={counts} classes={manifest.classes} />}
    </>
  );
};

export default EegResults;
