import React, { useEffect, useState } from 'react';
import { count } from '../../format';
import { topClass } from '../../run/results';

const ImageResult = ({ image, url, classes }) => {
  if (image.error) {
    return (
      <li>
        <p>
          <code>{image.name}</code>
        </p>
        <p className="error">{image.error}</p>
      </li>
    );
  }

  const top = topClass(image.probabilities);

  return (
    <li>
      {url && <img src={url} alt={`Thumbnail of ${image.name}`} />}

      <p>
        <code>{image.name}</code>
      </p>
      <p>
        {count(image.width)} x {count(image.height)} pixels. Top class:{' '}
        <strong>{classes[top]}</strong>
      </p>

      <dl className="bars">
        {classes.map((name, index) => (
          <div key={name}>
            <dt>{index === top ? <strong>{name}</strong> : name}</dt>
            <dd>
              <span
                aria-hidden="true"
                className="bar"
                style={{ width: `${image.probabilities[index] * 100}%` }}
              />
              {image.probabilities[index].toFixed(4)}
            </dd>
          </div>
        ))}
      </dl>
    </li>
  );
};

const MriResults = ({ images, files, manifest }) => {
  const [urls, setUrls] = useState([]);

  // thumbnails are local object urls, nothing is sent anywhere
  useEffect(() => {
    const made = files.map((file) => URL.createObjectURL(file));
    setUrls(made);

    return () => made.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const read = images.filter((image) => !image.error).length;

  return (
    <>
      <p>
        {count(read)} of {count(images.length)} images scored, one image per run.
      </p>

      <ul className="results">
        {images.map((image, index) => (
          <ImageResult key={index} image={image} url={urls[index]} classes={manifest.classes} />
        ))}
      </ul>
    </>
  );
};

export default MriResults;
