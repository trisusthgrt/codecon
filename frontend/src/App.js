import './App.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Home from './pages/Home';
import EditorPage from './pages/EditorPage';

function App() {
  return (
    <>
      <Toaster
        position="bottom-right"
        gutter={10}
        containerStyle={{ bottom: 40, right: 20 }}
        toastOptions={{
          duration: 3200,
          style: {
            background: '#171921',
            color: '#f4f4f6',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '10px',
            fontSize: '13.5px',
            fontWeight: 500,
            padding: '10px 14px',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.55)',
          },
          success: {
            iconTheme: {
              primary: '#34d399',
              secondary: '#041f15',
            },
          },
          error: {
            iconTheme: {
              primary: '#f87171',
              secondary: '#2b0d0d',
            },
          },
        }}
      />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/editor/:roomId" element={<EditorPage />} />
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;
