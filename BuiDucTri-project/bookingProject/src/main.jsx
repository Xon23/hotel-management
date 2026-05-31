import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';

// Import file chứa các biến màu CSS thuần của bạn
import './assets/Style/Variable.css'; 

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);