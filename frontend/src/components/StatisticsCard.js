import React from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

const StatisticsCard = ({ 
  title, 
  value, 
  change, 
  changeType = 'neutral', 
  icon: Icon,
  color = 'blue',
  formatValue = (val) => val,
  className = ''
}) => {
  const colors = {
    blue: {
      bg: 'bg-blue-50',
      text: 'text-blue-600',
      border: 'border-blue-200',
      icon: 'text-blue-500'
    },
    green: {
      bg: 'bg-green-50',
      text: 'text-green-600',
      border: 'border-green-200',
      icon: 'text-green-500'
    },
    red: {
      bg: 'bg-red-50',
      text: 'text-red-600',
      border: 'border-red-200',
      icon: 'text-red-500'
    },
    purple: {
      bg: 'bg-purple-50',
      text: 'text-purple-600',
      border: 'border-purple-200',
      icon: 'text-purple-500'
    },
    orange: {
      bg: 'bg-orange-50',
      text: 'text-orange-600',
      border: 'border-orange-200',
      icon: 'text-orange-500'
    }
  };

  const changeIcons = {
    up: <TrendingUp className="w-4 h-4" />,
    down: <TrendingDown className="w-4 h-4" />,
    neutral: <Minus className="w-4 h-4" />
  };

  const changeColors = {
    up: 'text-green-600',
    down: 'text-red-600',
    neutral: 'text-gray-600'
  };

  return (
    <motion.div
      whileHover={{ y: -5, scale: 1.02 }}
      className={`card ${colors[color].bg} ${colors[color].border} border ${className}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-2">
            {Icon && (
              <div className={`p-2 rounded-lg ${colors[color].bg}`}>
                <Icon className={`w-5 h-5 ${colors[color].icon}`} />
              </div>
            )}
            <div>
              <h3 className="text-sm font-medium text-gray-600 mb-1">
                {title}
              </h3>
              <p className={`text-2xl font-bold ${colors[color].text}`}>
                {formatValue(value)}
              </p>
            </div>
          </div>
          
          {change !== undefined && (
            <div className={`flex items-center space-x-1 ${changeColors[changeType]}`}>
              {changeIcons[changeType]}
              <span className="text-sm font-medium">
                {change > 0 ? '+' : ''}{change}%
              </span>
              <span className="text-xs text-gray-500">from last month</span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default StatisticsCard; 