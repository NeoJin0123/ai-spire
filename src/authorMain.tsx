import {createRoot} from 'react-dom/client';
import AuthorApp from './components/AuthorApp.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<AuthorApp />);
