import React from 'react';
import { createRoot } from 'react-dom/client';
import { HostView } from './views/HostView.js';
import { PlayerView } from './views/PlayerView.js';
import './style.css';
createRoot(document.getElementById('root')!).render(location.pathname==='/play'?<PlayerView/>:<HostView/>);

