import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/roboto-mono';
import './styles/global.css';
import { App } from './App';

const root = createRoot(document.getElementById('root')!);

async function bootstrap() {
  if (import.meta.env.VITE_ENABLE_MOCKS !== 'false') {
    const { worker } = await import('./mocks/browser');
    await worker.start({ quiet: true });
  }

  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void bootstrap().catch(error => {
  console.error(error);
  root.render(<p role='alert' className='p-6'>Falha ao iniciar. Recarregue a página para tentar novamente.</p>);
});

