import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user, logout } = useAuth();

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold">Welcome, {user.name}</h1>
      <p className="text-gray-500">{user.shopName}</p>
      <button onClick={logout} className="mt-4 px-4 py-2 bg-gray-800 text-white rounded-lg">
        Log out
      </button>
    </div>
  );
}