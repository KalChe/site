import React from 'react';
import ModelPage from './ModelPage';
import evidence from '../evidence.json';
import { count, percent } from '../format';

const result = evidence.neuralgraph;

export const summary = (manifest) => {
  const [folder] = manifest.training_data.file.split('/');

  return (
    <>
      {manifest.name} reads one window of scaled EEG values, a CSV row of {count(result.row_values)}{' '}
      numbers, and gives the probability that the window contains a seizure. The released weights
      are a plain 1D convolutional network with a small classifier and no graph layers (
      {count(result.parameters)} parameters). It was trained on pre-scaled EEG windows from a CSV
      file in a folder named {folder}. On {count(result.test_windows)} test windows,{' '}
      {count(result.seizure_windows)} of them seizure, it gets {percent(result.accuracy)} accuracy,{' '}
      {percent(result.sensitivity)} sensitivity, {percent(result.specificity)} specificity and{' '}
      {percent(result.precision)} precision at a threshold of {result.threshold}, with an AUC-ROC of{' '}
      {result.auc_roc.toFixed(3)}. But {count(result.seizure_copies)} of those{' '}
      {count(result.seizure_windows)} seizure windows are exact copies of a training window, and
      with the {count(result.test_copies)} copied test windows left out it finds{' '}
      {count(result.found_without_copies)} of the {count(result.seizure_windows_without_copies)}{' '}
      seizure windows that remain ({percent(result.sensitivity_without_copies)}).
    </>
  );
};

const NeuralGraph = () => {
  return (
    <ModelPage title="NeuralGraph" modelId="neuralgraph" codeUrl="https://github.com/KalChe/seizure-model">
      {summary}
    </ModelPage>
  );
};

export default NeuralGraph;
