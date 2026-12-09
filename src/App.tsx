import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import About from "./assets/pages/About";
import Home from "./assets/pages/Home";
import Music from "./assets/pages/Music";
import Shows from "./assets/pages/Shows";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/music" element={<Music />} />
        <Route path="/shows" element={<Shows />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
