import jsPDF from 'jspdf';
import 'jspdf-autotable';

// Export data to CSV
export const exportToCSV = (data, filename = 'export.csv') => {
  if (!data || data.length === 0) {
    console.warn('No data to export');
    return;
  }

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        // Handle values that contain commas or quotes
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',')
    )
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

// Export data to PDF
export const exportToPDF = (data, title = 'Export', filename = 'export.pdf') => {
  if (!data || data.length === 0) {
    console.warn('No data to export');
    return;
  }

  const doc = new jsPDF();
  
  // Add title
  doc.setFontSize(16);
  doc.text(title, 14, 20);
  
  // Add timestamp
  doc.setFontSize(10);
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);

  // Prepare table data
  const headers = Object.keys(data[0]);
  const tableData = data.map(row => 
    headers.map(header => row[header])
  );

  // Add table
  doc.autoTable({
    head: [headers],
    body: tableData,
    startY: 40,
    styles: {
      fontSize: 8,
      cellPadding: 2
    },
    headStyles: {
      fillColor: [102, 126, 234],
      textColor: 255
    }
  });

  // Save the PDF
  doc.save(filename);
};

// Export timetable to PDF
export const exportTimetableToPDF = (timetable, title = 'Timetable') => {
  const doc = new jsPDF();
  
  // Add title
  doc.setFontSize(18);
  doc.text(title, 14, 20);
  
  // Add timestamp
  doc.setFontSize(10);
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);

  // Define time slots
  const timeSlots = [
    '8:00 - 9:00',
    '9:00 - 10:00', 
    '10:00 - 11:00',
    '11:00 - 12:00',
    '12:00 - 1:00',
    '1:00 - 2:00',
    '2:00 - 3:00',
    '3:00 - 4:00'
  ];

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  // Create timetable data
  const tableData = timeSlots.map((time, index) => {
    const row = [time];
    days.forEach(day => {
      const slot = timetable[day]?.[index] || '';
      row.push(slot);
    });
    return row;
  });

  // Add table
  doc.autoTable({
    head: [['Time', ...days]],
    body: tableData,
    startY: 40,
    styles: {
      fontSize: 8,
      cellPadding: 2
    },
    headStyles: {
      fillColor: [102, 126, 234],
      textColor: 255
    },
    columnStyles: {
      0: { cellWidth: 30 }
    }
  });

  doc.save(`${title.toLowerCase().replace(/\s+/g, '_')}.pdf`);
};

// Export faculty schedule to PDF
export const exportFacultyScheduleToPDF = (schedule, facultyName) => {
  const doc = new jsPDF();
  
  // Add title
  doc.setFontSize(18);
  doc.text(`${facultyName}'s Schedule`, 14, 20);
  
  // Add timestamp
  doc.setFontSize(10);
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);

  // Create schedule data
  const timeSlots = [
    '8:00 - 9:00',
    '9:00 - 10:00', 
    '10:00 - 11:00',
    '11:00 - 12:00',
    '12:00 - 1:00',
    '1:00 - 2:00',
    '2:00 - 3:00',
    '3:00 - 4:00'
  ];

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  const tableData = timeSlots.map((time, index) => {
    const row = [time];
    days.forEach(day => {
      const slot = schedule[day]?.[index] || '';
      row.push(slot);
    });
    return row;
  });

  // Add table
  doc.autoTable({
    head: [['Time', ...days]],
    body: tableData,
    startY: 40,
    styles: {
      fontSize: 8,
      cellPadding: 2
    },
    headStyles: {
      fillColor: [102, 126, 234],
      textColor: 255
    },
    columnStyles: {
      0: { cellWidth: 30 }
    }
  });

  doc.save(`${facultyName.toLowerCase().replace(/\s+/g, '_')}_schedule.pdf`);
};

// Export student schedule to PDF
export const exportStudentScheduleToPDF = (schedule, studentName, year, semester, section) => {
  const doc = new jsPDF();
  
  // Add title
  doc.setFontSize(18);
  doc.text(`${studentName}'s Schedule`, 14, 20);
  
  // Add student info
  doc.setFontSize(10);
  doc.text(`Year: ${year} | Semester: ${semester} | Section: ${section}`, 14, 30);
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 40);

  // Create schedule data
  const timeSlots = [
    '8:00 - 9:00',
    '9:00 - 10:00', 
    '10:00 - 11:00',
    '11:00 - 12:00',
    '12:00 - 1:00',
    '1:00 - 2:00',
    '2:00 - 3:00',
    '3:00 - 4:00'
  ];

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  const tableData = timeSlots.map((time, index) => {
    const row = [time];
    days.forEach(day => {
      const slot = schedule[day]?.[index] || '';
      row.push(slot);
    });
    return row;
  });

  // Add table
  doc.autoTable({
    head: [['Time', ...days]],
    body: tableData,
    startY: 50,
    styles: {
      fontSize: 8,
      cellPadding: 2
    },
    headStyles: {
      fillColor: [102, 126, 234],
      textColor: 255
    },
    columnStyles: {
      0: { cellWidth: 30 }
    }
  });

  doc.save(`${studentName.toLowerCase().replace(/\s+/g, '_')}_schedule.pdf`);
}; 