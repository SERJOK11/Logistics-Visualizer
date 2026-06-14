import React from 'react';
import './ReportExport.css';

const ReportExport = ({ onExport }) => {
  return (
    <button className="export-button" onClick={onExport}>
      📥 Экспорт в Excel
    </button>
  );
};

export default ReportExport;

