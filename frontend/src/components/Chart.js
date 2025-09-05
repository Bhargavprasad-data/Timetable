import React from 'react';
import { motion } from 'framer-motion';

const Chart = ({ 
  data, 
  type = 'bar', 
  width = 400, 
  height = 200, 
  color = '#667eea',
  title = '',
  className = ''
}) => {
  const maxValue = Math.max(...data.map(d => d.value));
  const minValue = Math.min(...data.map(d => d.value));

  const renderBarChart = () => {
    const barWidth = width / data.length - 10;
    const maxBarHeight = height - 40;

    return (
      <svg width={width} height={height} className={className}>
        {title && (
          <text x={width / 2} y={20} textAnchor="middle" className="text-sm font-medium fill-gray-700">
            {title}
          </text>
        )}
        
        {data.map((item, index) => {
          const barHeight = (item.value / maxValue) * maxBarHeight;
          const x = index * (barWidth + 10) + 5;
          const y = height - 20 - barHeight;

          return (
            <g key={index}>
              <motion.rect
                x={x}
                y={height - 20}
                width={barWidth}
                height={0}
                fill={color}
                initial={{ height: 0 }}
                animate={{ height: barHeight }}
                transition={{ duration: 0.8, delay: index * 0.1 }}
              />
              <text
                x={x + barWidth / 2}
                y={height - 5}
                textAnchor="middle"
                className="text-xs fill-gray-600"
              >
                {item.label}
              </text>
              <text
                x={x + barWidth / 2}
                y={y - 5}
                textAnchor="middle"
                className="text-xs fill-gray-700 font-medium"
              >
                {item.value}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  const renderLineChart = () => {
    const padding = 40;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    const xStep = chartWidth / (data.length - 1);

    const points = data.map((item, index) => ({
      x: padding + index * xStep,
      y: padding + chartHeight - (item.value / maxValue) * chartHeight
    }));

    const pathData = points.map((point, index) => 
      `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`
    ).join(' ');

    return (
      <svg width={width} height={height} className={className}>
        {title && (
          <text x={width / 2} y={20} textAnchor="middle" className="text-sm font-medium fill-gray-700">
            {title}
          </text>
        )}
        
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => (
          <line
            key={index}
            x1={padding}
            y1={padding + ratio * chartHeight}
            x2={width - padding}
            y2={padding + ratio * chartHeight}
            stroke="#e5e7eb"
            strokeWidth={1}
          />
        ))}
        
        {/* Line */}
        <motion.path
          d={pathData}
          fill="none"
          stroke={color}
          strokeWidth={3}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1 }}
        />
        
        {/* Points */}
        {points.map((point, index) => (
          <motion.circle
            key={index}
            cx={point.x}
            cy={point.y}
            r={4}
            fill={color}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
          />
        ))}
        
        {/* Labels */}
        {data.map((item, index) => (
          <text
            key={index}
            x={padding + index * xStep}
            y={height - 10}
            textAnchor="middle"
            className="text-xs fill-gray-600"
          >
            {item.label}
          </text>
        ))}
      </svg>
    );
  };

  const renderPieChart = () => {
    const radius = Math.min(width, height) / 2 - 40;
    const centerX = width / 2;
    const centerY = height / 2;
    let currentAngle = 0;

    const total = data.reduce((sum, item) => sum + item.value, 0);

    return (
      <svg width={width} height={height} className={className}>
        {title && (
          <text x={width / 2} y={20} textAnchor="middle" className="text-sm font-medium fill-gray-700">
            {title}
          </text>
        )}
        
        {data.map((item, index) => {
          const sliceAngle = (item.value / total) * 2 * Math.PI;
          const endAngle = currentAngle + sliceAngle;
          
          const x1 = centerX + radius * Math.cos(currentAngle);
          const y1 = centerY + radius * Math.sin(currentAngle);
          const x2 = centerX + radius * Math.cos(endAngle);
          const y2 = centerY + radius * Math.sin(endAngle);
          
          const largeArcFlag = sliceAngle > Math.PI ? 1 : 0;
          
          const pathData = [
            `M ${centerX} ${centerY}`,
            `L ${x1} ${y1}`,
            `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
            'Z'
          ].join(' ');
          
          const colors = ['#667eea', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
          const sliceColor = colors[index % colors.length];
          
          currentAngle = endAngle;
          
          return (
            <motion.path
              key={index}
              d={pathData}
              fill={sliceColor}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            />
          );
        })}
        
        {/* Legend */}
        <g transform={`translate(0, ${height - 60})`}>
          {data.map((item, index) => {
            const colors = ['#667eea', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
            const color = colors[index % colors.length];
            
            return (
              <g key={index} transform={`translate(${index * 80}, 0)`}>
                <rect width={12} height={12} fill={color} rx={2} />
                <text x={20} y={10} className="text-xs fill-gray-700">
                  {item.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    );
  };

  const renderChart = () => {
    switch (type) {
      case 'bar':
        return renderBarChart();
      case 'line':
        return renderLineChart();
      case 'pie':
        return renderPieChart();
      default:
        return renderBarChart();
    }
  };

  return (
    <div className="card">
      {renderChart()}
    </div>
  );
};

export default Chart; 