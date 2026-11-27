import React from 'react';
import { createRoot } from 'react-dom/client';

// import CSS
import './index.css';

// Component
import App from './App';
// import reportWebVitals from "./reportWebVitals";

console.log('Hello my extension!!');

const rootElement = document.createElement('div');
rootElement.id = 'react-chrome-app';
document.documentElement.appendChild(rootElement);
// Tạo Shadow DOM
// const shadowRoot = rootElement.attachShadow({ mode: 'open' });
const root = createRoot(rootElement);
root.render(<App />);

// // If you want to start measuring performance in your app, pass a function
// // to log results (for example: reportWebVitals(console.log))
// // or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
// reportWebVitals();
