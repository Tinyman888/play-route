import { createRoot } from 'react-dom/client';
import { App } from './App';
import { usePlayRoute } from './store';
import './styles.css';

void usePlayRoute.getState().start();
createRoot(document.getElementById('root')!).render(<App/>);
