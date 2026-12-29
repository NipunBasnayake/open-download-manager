import { createRoot } from 'react-dom/client';
import { DownloadManagerView } from '@src/components/downloads/download-manager-view';

createRoot(document.getElementById('root')!).render(<DownloadManagerView compact />);
