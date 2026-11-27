import { createRoot } from 'react-dom/client';

// Pages
import SidePanelPage from '@/sidePanel/pages/sidePanel';

document.addEventListener('DOMContentLoaded', () => {
  const rootElement = document.createElement('div');
  rootElement.id = 'app';
  document.body.appendChild(rootElement);

  const root = createRoot(rootElement);
  root.render(<SidePanelPage />);
});
