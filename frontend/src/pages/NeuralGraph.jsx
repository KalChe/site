import React from 'react';
import ModelPage from './ModelPage';
import evidence from '../evidence.json';
import { count, percent } from '../format';

const result = evidence.neuralgraph;

export const summary = (manifest) => (
  <>
    {manifest.name} reads one window of scaled EEG values, a CSV row of {count(result.row_values)}{' '}
    numbers, and gives the probability that the window contains a seizure. The released weights are
    a 1D convolutional network with a classifier ({count(result.parameters)} parameters). It was
    trained on pre-scaled EEG windows from the{' '}
    <a href={manifest.training_data.url}>CHB-MIT Scalp EEG database</a>. On{' '}
    {count(result.test_windows)} test windows, {count(result.seizure_windows)} of them seizure, it
    gets {percent(result.accuracy)} accuracy, {percent(result.sensitivity)} sensitivity,{' '}
    {percent(result.specificity)} specificity and {percent(result.precision)} precision at a
    threshold of {result.threshold}, with an AUC-ROC of {result.auc_roc.toFixed(3)}.
  </>
);

const NeuralGraph = () => {
  return (
    <ModelPage title="NeuralGraph" modelId="neuralgraph" codeUrl="https://github.com/KalChe/seizure-model">
      {summary}
    </ModelPage>
  );
};

export default NeuralGraph;
