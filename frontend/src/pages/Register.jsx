import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", shopName: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(form);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white p-6 rounded-xl shadow space-y-4">
        <h1 className="text-2xl font-bold text-gray-800">Create your account</h1>

        {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}

        <input className="w-full border rounded-lg px-3 py-2" name="name" placeholder="Your name" value={form.name} onChange={update} required />
        <input className="w-full border rounded-lg px-3 py-2" name="shopName" placeholder="Shop name" value={form.shopName} onChange={update} required />
        <input className="w-full border rounded-lg px-3 py-2" name="phone" placeholder="Phone number" value={form.phone} onChange={update} required />
        <input className="w-full border rounded-lg px-3 py-2" name="password" type="password" placeholder="Password (min 6 characters)" value={form.password} onChange={update} required minLength={6} />

        <button disabled={submitting} className="w-full bg-emerald-600 text-white py-2 rounded-lg font-medium disabled:opacity-60">
          {submitting ? "Creating..." : "Sign up"}
        </button>

        <p className="text-sm text-center text-gray-500">
          Already have an account? <Link to="/login" className="text-emerald-600 font-medium">Log in</Link>
        </p>
      </form>
    </div>
  );
}