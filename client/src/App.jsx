import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import MeetingHome from "./pages/MeetingHome.jsx";
import Protected from "./components/Protected.jsx";
import Navbar from "./components/Navbar.jsx";


function App() {
  return (
    <BrowserRouter>
      {/* Navbar should be outside Routes so it shows on all pages */}
      <Navbar />
      <Routes>
  <Route path="/" element={<Home />} />
  <Route path="/login" element={<Login />} />
  <Route path="/signup" element={<Signup />} />
  <Route
    path="/dashboard"
    element={
      <Protected>
        <Dashboard />
      </Protected>
    }
  />
  <Route
    path="/meeting/:code"
    element={
      <Protected>
        <MeetingHome />
      </Protected>
    }
  />
</Routes>
    </BrowserRouter>
  );
}

export default App;
