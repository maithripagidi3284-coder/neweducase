import { useState } from "react";
import { api } from "../api";
import { connectAndAuth } from "../socket";

export default function Login({ onLoginSuccess, goToSignup }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api.login(form);
      localStorage.setItem("token", data.token);
      connectAndAuth(data.token);
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-start justify-center bg-gray-50 px-4 pt-10">
      <form onSubmit={handleSubmit} className="w-full max-w-sm">
        <h1 className="text-3xl font-bold text-gray-900 leading-tight">
          Signin to your <br /> PopX account
        </h1>
        <p className="text-gray-400 mt-2 text-sm">
          Lorem ipsum dolor sit amet, consectetur adipiscing elit,
        </p>

        <div className="mt-8 relative">
          <label className="absolute -top-2 left-3 bg-gray-50 px-1 text-xs text-purple-600">
            Email Address
          </label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="Enter email address"
            className="w-full border border-gray-300 rounded-md px-3 py-3 text-sm focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="mt-6 relative">
          <label className="absolute -top-2 left-3 bg-gray-50 px-1 text-xs text-purple-600">
            Password
          </label>
          <input
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Enter password"
            className="w-full border border-gray-300 rounded-md px-3 py-3 text-sm focus:outline-none focus:border-purple-500"
          />
        </div>

        {error && <p className="text-red-500 text-sm mt-3">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-8 w-full bg-gray-300 hover:bg-purple-700 hover:text-white transition text-gray-600 font-semibold py-3 rounded-md disabled:opacity-50"
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <p className="text-center text-sm text-gray-500 mt-4">
          New here?{" "}
          <button type="button" onClick={goToSignup} className="text-purple-600 font-medium">
            Create an account
          </button>
        </p>
      </form>
    </div>
  );
}