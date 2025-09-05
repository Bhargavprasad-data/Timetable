import React from 'react';
import { motion } from 'framer-motion';

const ProgressBar = ({ 
  progress = 0, 
  total = 100, 
  showPercentage = true, 
  color = 'blue',
  size = 'default',
  animated = true 
}) => {
  const percentage = Math.min((progress / total) * 100, 100);
  
  const colors = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    red: 'bg-red-500',
    yellow: 'bg-yellow-500',
    purple: 'bg-purple-500',
    pink: 'bg-pink-500'
  };

  const sizes = {
    small: 'h-1',
    default: 'h-2',
    large: 'h-3'
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-700">
          Progress
        </span>
        {showPercentage && (
          <span className="text-sm font-medium text-gray-700">
            {Math.round(percentage)}%
          </span>
        )}
      </div>
      
      <div className={`w-full bg-gray-200 rounded-full ${sizes[size]} overflow-hidden`}>
        <motion.div
          className={`${colors[color]} h-full rounded-full transition-all duration-300`}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ 
            duration: animated ? 0.5 : 0,
            ease: "easeOut"
          }}
        />
      </div>
      
      {progress > 0 && (
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>{progress}</span>
          <span>{total}</span>
        </div>
      )}
    </div>
  );
};

export default ProgressBar; 