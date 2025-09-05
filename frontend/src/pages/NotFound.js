import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, ArrowLeft, Search } from 'lucide-react';
import './NotFound.css';

const NotFound = () => {
  return (
    <div className="not-found-page">
      {/* Background Images */}
      <div className="not-found-background">
        <div className="not-found-background-circle"></div>
        <div className="not-found-background-circle"></div>
        <div className="not-found-background-circle"></div>
        <div className="not-found-background-circle"></div>
      </div>

      {/* Timetable Grid Pattern */}
      <div className="not-found-grid-pattern">
        <div className="not-found-grid">
          {Array.from({ length: 64 }).map((_, i) => (
            <div key={i} className="not-found-grid-cell"></div>
          ))}
        </div>
      </div>

      {/* Floating Elements */}
      <div className="not-found-floating-elements">
        <div className="not-found-floating-element"></div>
        <div className="not-found-floating-element"></div>
        <div className="not-found-floating-element"></div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="not-found-container"
      >
        {/* Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring" }}
          className="not-found-icon"
        >
          <div className="not-found-icon-inner">
            <Search className="w-16 h-16" />
          </div>
        </motion.div>

        {/* Error Code */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="not-found-error-code"
        >
          404
        </motion.h1>

        {/* Title */}
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="not-found-title"
        >
          Page Not Found
        </motion.h2>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="not-found-subtitle"
        >
          The page you're looking for doesn't exist or has been moved. 
          Please check the URL or navigate back to the homepage.
        </motion.p>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="not-found-actions"
        >
          <Link to="/" className="not-found-button not-found-button-primary">
            <Home className="w-4 h-4" />
            Go Home
          </Link>
          <button 
            onClick={() => window.history.back()} 
            className="not-found-button not-found-button-secondary"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default NotFound; 