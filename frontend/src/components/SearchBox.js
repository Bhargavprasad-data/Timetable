import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, X } from 'lucide-react';

const SearchBox = ({ 
  placeholder = 'Search...', 
  onSearch, 
  value = '', 
  onChange,
  className = '',
  size = 'default',
  clearable = true 
}) => {
  const [isFocused, setIsFocused] = useState(false);

  const sizes = {
    small: 'px-3 py-2 text-sm',
    default: 'px-4 py-3 text-base',
    large: 'px-6 py-4 text-lg'
  };

  const handleClear = () => {
    if (onChange) {
      onChange('');
    }
    if (onSearch) {
      onSearch('');
    }
  };

  const handleChange = (e) => {
    const newValue = e.target.value;
    if (onChange) {
      onChange(newValue);
    }
    if (onSearch) {
      onSearch(newValue);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        <Search 
          className={`absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 ${
            isFocused ? 'text-blue-500' : ''
          }`}
          size={size === 'small' ? 16 : size === 'large' ? 20 : 18}
        />
        
        <input
          type="text"
          value={value}
          onChange={handleChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className={`
            w-full pl-10 pr-10 ${sizes[size]}
            border-2 border-gray-200 rounded-lg
            focus:outline-none focus:border-blue-500
            transition-all duration-200
            bg-white
          `}
        />
        
        {clearable && value && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={handleClear}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={size === 'small' ? 14 : size === 'large' ? 18 : 16} />
          </motion.button>
        )}
      </div>
      
      {isFocused && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 p-2"
        >
          <div className="text-sm text-gray-500">
            Press Enter to search
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default SearchBox; 