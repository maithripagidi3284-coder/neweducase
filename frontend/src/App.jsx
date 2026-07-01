import { useState, useEffect } from "react";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import AccountSettings from "./pages/AccountSettings";
import { connectAndAuth } from "./socket";

export default function App() {
  const [page, setPage] = useState("login");
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) connectAndAuth(token);
  }, []);

  if (page === "account" && user) {
    return <AccountSettings user={user} setUser={setUser} />;
  }

  if (page === "signup") {
    return (
      <Signup
        goToLogin={() => setPage("login")}
        onSignupSuccess={(u) => {
          setUser(u);
          setPage("account");
        }}
      />
    );
  }

  return (
    <Login
      goToSignup={() => setPage("signup")}
      onLoginSuccess={(u) => {
        setUser(u);
        setPage("account");
      }}
    />
  );
}
