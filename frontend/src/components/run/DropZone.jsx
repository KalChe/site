import React, { useState } from 'react';

const DropZone = ({ id, label, hint, accept, multiple = false, onFiles }) => {
  const [over, setOver] = useState(false);

  const handleDrop = (event) => {
    event.preventDefault();
    setOver(false);
    onFiles(Array.from(event.dataTransfer.files));
  };

  const handlePick = (event) => {
    onFiles(Array.from(event.target.files));

    // lets the same file be picked again
    event.target.value = '';
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={handleDrop}
      className={over ? 'drop over' : 'drop'}
    >
      <label htmlFor={id}>{label}</label>
      <p id={`${id}-hint`} className="hint">
        {hint}
      </p>
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        aria-describedby={`${id}-hint`}
        onChange={handlePick}
      />
    </div>
  );
};

export default DropZone;
