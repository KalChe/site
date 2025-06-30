import React from 'react';
import ModelPage from './ModelPage';
import evidence from '../evidence.json';
import { count, oneOf, percent, word } from '../format';

const result = evidence.braingate;

// the weight file has one group of tensors per attention layer
const layers = result.tensor_groups.filter((name) => /^gat\d+$/.test(name)).length;

export const summary = (manifest) => {
  const { width, height } = manifest.preprocessing.resize;

  return (
    <>
      {manifest.name} sorts a single 2D MRI slice into one of {word(manifest.classes.length)}{' '}
      classes: {oneOf(manifest.classes)}. It scores a slice, not a whole scan or a person. The image
      is resized to {width} by {height} pixels and cut into patches, and each patch becomes a node
      in a graph that {word(layers)} graph attention layers read before a small classifier gives the
      answer ({count(result.parameters)} parameters). It was trained on grayscale JPEG slices. On{' '}
      {count(result.sample_slices)} slices that mix training and validation data it gets{' '}
      {percent(result.accuracy_in_batches)} in batches, as in the training notebook, and{' '}
      {percent(result.accuracy_one_image)} one image at a time, which is how the run page works. The
      split was by slice, not by subject, so neither number shows how it does on a new person.
    </>
  );
};

const BrainGate = () => {
  return (
    <ModelPage title="BrainGate" modelId="braingate" codeUrl="https://github.com/KalChe/mri-model">
      {summary}
    </ModelPage>
  );
};

export default BrainGate;
