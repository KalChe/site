import React from 'react';
import { NavLink } from 'react-router-dom';

const Navbar = () => {
  return (
    <header>
      <nav>
        <NavLink to="/" end>
          Neural Tools
        </NavLink>
        <NavLink to="/braingate">BrainGate</NavLink>
        <NavLink to="/neuralgraph">NeuralGraph</NavLink>
        <NavLink to="/run">Run</NavLink>
      </nav>
    </header>
  );
};

export default Navbar;
