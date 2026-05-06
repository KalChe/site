import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';

const Navbar = () => {
  const location = useLocation();

  // on a narrow screen the logo is the link to the home page
  const links = [
    { path: '/', label: 'Suite', show: 'hidden lg:block' },
    { path: '/research', label: 'Research' },
    { path: '/braingate', label: 'BrainGate' },
    { path: '/echonet', label: 'EchoNet' },
    { path: '/neuralgraph', label: 'NeuralGraph' },
    { path: '/run', label: 'Run' },
  ];

  return (
    <div className="fixed top-4 lg:top-6 left-0 right-0 z-50 flex justify-center px-2 pointer-events-none">
      <nav className="max-w-full bg-surface/80 backdrop-blur-lg border border-white/20 shadow-soft rounded-3xl lg:rounded-full px-3 lg:px-6 py-2 lg:py-3 flex flex-col lg:flex-row items-center gap-1 lg:gap-8 pointer-events-auto">
        <Link
          to="/"
          className="font-serif font-bold text-lg lg:text-xl tracking-tight text-primary hover:text-accent transition-colors"
        >
          Neural Tools
        </Link>

        <div className="hidden lg:block h-4 w-px bg-primary/10 mx-2" />

        <div className="flex flex-wrap justify-center gap-0 lg:gap-1">
          {links.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`${link.show || ''} relative px-2 lg:px-4 py-1.5 lg:py-2 rounded-full text-xs lg:text-sm font-medium whitespace-nowrap transition-colors hover:text-primary`}
            >
              <span
                className={`${location.pathname === link.path ? 'text-primary' : 'text-secondary'} relative z-10`}
              >
                {link.label}
              </span>
              {location.pathname === link.path && (
                <motion.div
                  layoutId="active-pill"
                  className="absolute inset-0 bg-primary/5 rounded-full"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                />
              )}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
};

export default Navbar;
