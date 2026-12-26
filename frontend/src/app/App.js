import '../styles/controls.css';
import '../styles/launcher.css';
import '../styles/editor.css';
import '../styles/responsive.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import RoomLauncher from '../features/rooms/RoomLauncher';
import EditorPage from '../features/editor/EditorPage';
import { ThemeProvider } from './ThemeContext';

function App() {
  return (
    <ThemeProvider>
      <Toaster
        position="bottom-right"
        gutter={8}
        containerStyle={{ bottom: 36, right: 16 }}
        toastOptions={{
          duration: 3000,
          className: 'cc-toast',
          success: {
            iconTheme: {
              primary: 'var(--success)',
              secondary: 'var(--bg-elevated)',
            },
          },
          error: {
            iconTheme: {
              primary: 'var(--danger)',
              secondary: 'var(--bg-elevated)',
            },
          },
        }}
      />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RoomLauncher />} />
          <Route path="/editor/:roomId" element={<EditorPage />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
