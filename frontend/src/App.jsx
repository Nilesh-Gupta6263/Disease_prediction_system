import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import ErrorMessage from "./components/ErrorMessage.jsx";
import Home from "./pages/Home.jsx";
import SymptomChecker from "./pages/SymptomChecker.jsx";
import PredictionResult from "./components/PredictionResult.jsx";
import History from "./pages/History.jsx";
import About from "./pages/About.jsx";
import AIChat from "./components/AIChat.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Account from "./pages/Account.jsx";

function friendlyMessage(error, fallback) {
  const message = String(error?.message || "").toLowerCase();
  if (message.includes("failed to fetch") || message.includes("network")) {
    return "We couldn’t reach the prediction service. Check that the backend is running, then try again.";
  }
  if (message.includes("model is not trained") || message.includes("model_unavailable")) {
    return "The prediction model is currently unavailable. Please try again later.";
  }
  if (message.includes("at least two")) {
    return "Select at least two symptoms before requesting a prediction.";
  }
  if (message.includes("unsupported symptoms")) {
    return "One or more selected symptoms are no longer available. Refresh the symptom list and try again.";
  }
  return fallback;
}

function listFrom(response, key) {
  const value = response && !Array.isArray(response) ? response[key] ?? response : response;
  return Array.isArray(value) ? value : [];
}

export default function App() {
  const [page, setPage] = useState("home");
  const [features, setFeatures] = useState([]);
  const [symptomsLoading, setSymptomsLoading] = useState(true);
  const [symptomsError, setSymptomsError] = useState("");
  const [chosen, setChosen] = useState([]);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [predictionError, setPredictionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [afterLoginPage, setAfterLoginPage] = useState("home");
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const loadSymptoms = useCallback(async () => {
    setSymptomsLoading(true);
    setSymptomsError("");
    try {
      const response = await api.symptoms();
      setFeatures(listFrom(response, "symptoms"));
    } catch (error) {
      setSymptomsError(friendlyMessage(error, "We couldn’t load the symptom list. Please try again."));
    } finally {
      setSymptomsLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async (showLoading = true) => {
    if (showLoading) setHistoryLoading(true);
    setHistoryError("");
    try {
      const response = await api.history();
      setHistory(listFrom(response, "history"));
      return true;
    } catch (error) {
      setHistoryError(friendlyMessage(error, "We couldn’t load prediction history. Please try again."));
      if (error.status === 401) {
        setUser(null);
        setAfterLoginPage("history");
        setPage("login");
      }
      return false;
    } finally {
      if (showLoading) setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSymptoms();
    let active = true;
    async function restoreAuthentication() {
      try {
        const access = await api.restoreSession();
        if (access) {
          const identity = await api.me();
          if (active) setUser(identity);
        }
      } catch {
        api.clearSession();
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    restoreAuthentication();
    return () => { active = false; };
  }, [loadSymptoms]);

  useEffect(() => {
    if (authLoading) return;
    if (user) {
      loadHistory();
    } else {
      setHistory([]);
      setHistoryLoading(false);
    }
  }, [authLoading, user, loadHistory]);

  function navigate(nextPage) {
    if (["history", "account", "ai"].includes(nextPage) && !user) {
      setAfterLoginPage(nextPage);
      setPage("login");
    } else {
      setPage(nextPage);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function finishLogin(username, password) {
    await api.login(username, password);
    const identity = await api.me();
    setUser(identity);
    setLogoutError("");
    setPage(afterLoginPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function finishRegistration(account) {
    await api.register(account);
    await finishLogin(account.username, account.password);
  }

  async function logout() {
    if (logoutBusy) return;
    setLogoutBusy(true);
    setLogoutError("");
    try {
      await api.logout();
      setUser(null);
      setHistory([]);
      setPage("home");
    } catch (error) {
      if (error.status === 401) {
        setUser(null);
        setAfterLoginPage("account");
        setPage("login");
      } else {
        setLogoutError(error.message || "We couldn’t sign you out. Please try again.");
        setPage("account");
      }
    } finally {
      setLogoutBusy(false);
    }
  }

  async function predict() {
    if (chosen.length < 2 || busy) return;
    if (!user) {
      setAfterLoginPage("checker");
      setPage("login");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setBusy(true);
    setPredictionError("");
    try {
      const prediction = await api.predict(chosen);
      setResult(prediction);
      navigate("result");
      loadHistory(false);
    } catch (error) {
      if (error.status === 401) {
        setUser(null);
        setAfterLoginPage("checker");
        setPage("login");
        return;
      }
      setPredictionError(friendlyMessage(error, "We couldn’t complete the symptom check. Please review your selection and try again."));
    } finally {
      setBusy(false);
    }
  }

  async function deleteHistory(id) {
    try {
      await api.remove(id);
      setHistory((items) => items.filter((item) => String(item.id) !== String(id)));
      setHistoryError("");
      return true;
    } catch (error) {
      if (error.status === 401) {
        setUser(null);
        setAfterLoginPage("history");
        setPage("login");
      }
      return false;
    }
  }

  function toggleSymptom(symptom) {
    setChosen((previous) => previous.includes(symptom)
      ? previous.filter((item) => item !== symptom)
      : [...previous, symptom]);
    setPredictionError("");
  }

  function clearSelection() {
    setChosen([]);
    setQuery("");
    setPredictionError("");
  }

  function startAgain() {
    clearSelection();
    setResult(null);
    navigate("checker");
  }

  return (
    <div className={`app${page === "checker" ? " app--checker" : ""}`}>
      
      <Navbar page={page} setPage={navigate} user={user} authLoading={authLoading} onLogout={logout} />
      <div className={`page-frame${page === "checker" ? " page-frame--content-height" : ""}`}>
        {page === "home" && <Home onStart={() => navigate("checker")} />}
        {page === "checker" && (
          <SymptomChecker
            features={features}
            symptomsLoading={symptomsLoading}
            symptomsError={symptomsError}
            retrySymptoms={loadSymptoms}
            chosen={chosen}
            query={query}
            setQuery={setQuery}
            toggleSymptom={toggleSymptom}
            clearSelection={clearSelection}
            predict={predict}
            busy={busy}
            authLoading={authLoading}
            predictionError={predictionError}
          />
        )}
        {page === "result" && (
          <PredictionResult
            result={result}
            selectedSymptoms={chosen}
            onNewPrediction={startAgain}
            onViewHistory={() => navigate("history")}
          />
        )}
        {page === "history" && (
          <History
            history={history}
            loading={historyLoading}
            error={historyError}
            retry={() => loadHistory()}
            deleteHistory={deleteHistory}
            hasCurrentResult={Boolean(result)}
            onReturnToResult={() => navigate(result ? "result" : "checker")}
          />
        )}
        {page === "about" && <About />}
        {page === "ai" && <AIChat />}
        {page === "login" && <Login onLogin={finishLogin} onNavigate={navigate} />}
        {page === "register" && <Register onRegister={finishRegistration} onNavigate={navigate} />}
        {page === "account" && user && <Account user={user} onLogout={logout} busy={logoutBusy} error={logoutError} />}
      </div>
      <Footer onNavigate={navigate} />
    </div>
  );
}


