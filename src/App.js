import { useState } from "react";
import Home from "./pages/Home";
import PDFConverter from "./pages/PDFConverter";
import Navigation from "./components/Navigation";
import "./styles/custom.css";
import "./styles/navigation.css";

export default function App() {
  const [currentPage, setCurrentPage] = useState('home');

  return (
    <>
      <Navigation currentPage={currentPage} onPageChange={setCurrentPage} />
      {currentPage === 'home' && <Home />}
      {currentPage === 'pdf-converter' && <PDFConverter />}
    </>
  );
}
