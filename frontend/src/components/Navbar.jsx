import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="bg-white border-b">
      <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="font-bold text-emerald-700 text-lg">Udhaar Khata</Link>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600 hidden sm:block">{user.shopName}</span>
          <button onClick={logout} className="text-sm text-gray-500 hover:text-gray-800">
            Log out
          </button>
          <Link to="/billing" className="text-sm text-emerald-700 font-medium">New bill</Link>
        </div>
      </div>
    </header>
  );
}