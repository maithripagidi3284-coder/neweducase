import { useState } from "react";
import { api } from "../api";
import { connectAndAuth } from "../socket";

const Field = ({ label, required, ...props }) => (
  <div className="mt-6 relative">
    <label className="absolute -top-2 left-3 bg-gray-50 px-1 text-xs text-purple-600">
      {label}
      {required && <span className="text-red-500">*</span>}
    </label>
    <input
      {...props}
      className="w-full border border-gray-300 rounded-md px-3 py-3 text-sm focus:outline-none focus:border-purple-500"
    />
  </div>
);

export default function Signup({ onSignupSuccess, goToLogin }) {
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    companyName: "",
    isAgency: "Yes",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api.signup(form);
      localStorage.setItem("token", data.token);
      connectAndAuth(data.token);
      onSignupSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-start justify-center bg-gray-50 px-4 pt-10">
      <form onSubmit={handleSubmit} className="w-full max-w-sm pb-10">
        <h1 className="text-3xl font-bold text-gray-900 leading-tight">
          Create your <br /> PopX account
        </h1>

        <Field label="Full Name" required placeholder="Marry Doe" value={form.fullName} onChange={update("fullName")} />
        <Field label="Phone number" required placeholder="Marry Doe" value={form.phone} onChange={update("phone")} />
        <Field label="Email address" required type="email" placeholder="Marry Doe" value={form.email} onChange={update("email")} />
        <Field label="Password" required type="password" placeholder="Marry Doe" value={form.password} onChange={update("password")} />
        <Field label="Company name" placeholder="Marry Doe" value={form.companyName} onChange={update("companyName")} />

        <div className="mt-6">
          <p className="text-sm text-gray-700">
            Are you an Agency?<span className="text-red-500">*</span>
          </p>
          <div className="flex gap-6 mt-2">
            {["Yes", "No"].map((opt) => (
              <label key={opt} className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="radio"
                  name="isAgency"
                  checked={form.isAgency === opt}
                  onChange={() => setForm({ ...form, isAgency: opt })}
                  className="accent-purple-600 w-4 h-4"
                />
                {opt}
              </label>
            ))}
          </div>
        </div>

        {error && <p className="text-red-500 text-sm mt-3">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-10 w-full bg-purple-700 hover:bg-purple-800 transition text-white font-semibold py-3 rounded-md disabled:opacity-50"
        >
          {loading ? "Creating..." : "Create Account"}
        </button>

        <p className="text-center text-sm text-gray-500 mt-4">
          Already registered?{" "}
          <button type="button" onClick={goToLogin} className="text-purple-600 font-medium">
            Login
          </button>
        </p>
      </form>
    </div>
  );
}