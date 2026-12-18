
import { useState } from "react";
import {
  Bot, Eraser, MessageCircle, Send, ShieldAlert, Sparkles, User
} from "lucide-react";
import ErrorMessage from "./ErrorMessage.jsx";
import { api } from "../api.js";

const suggestions = [
  "What questions should I ask a doctor about a persistent cough?",
  "Explain what dehydration means in simple language.",
  "When should someone seek urgent medical help?",
];

export default function AIChat() {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(text = draft) {
    const content = text.trim();
    if (!content || busy) return;

    const next = [...messages, { role: "user", content }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setDraft("");
    setError("");
    setBusy(true);

    try {
      await api.aiChatStream(next.slice(-7), (chunk) => {
        setMessages((current) => {
          const last = current[current.length - 1];

          if (last?.role === "assistant") {
            return [
              ...current.slice(0, -1),
              { ...last, content: last.content + chunk },
            ];
          }

          return [...current, { role: "assistant", content: chunk }];
        });
      });
    } catch (requestError) {
      setMessages((current) => {
        const last = current[current.length - 1];
        return last?.role === "assistant" && !last.content
          ? current.slice(0, -2)
          : current;
      });

      setDraft(content);
      setError(
        requestError.message ||
        "The AI assistant is unavailable right now. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    send();
  }

  return (
    <main className="page-container page-content ai-page">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">GENERAL HEALTH AWARENESS</span>
          <h1>AI Health Assistant</h1>
          <p className="page-intro">
            Ask general health questions or request a plain-language
            explanation. Responses are educational, may contain errors,
            and are not medical advice.
          </p>
        </div>
        <span className="page-icon">
          <MessageCircle size={23} aria-hidden="true" />
        </span>
      </div>

      <section
        className="ai-chat surface-card"
        aria-label="AI health assistant conversation"
      >
        <div className="ai-chat-header">
          <span className="ai-avatar">
            <Bot size={19} aria-hidden="true" />
          </span>

          <div>
            <h2>Health awareness helper</h2>
            <p>FreeLLMAPI via Django backend</p>
          </div>

          {messages.length > 0 && (
            <button
              className="button button-quiet ai-clear"
              type="button"
              onClick={() => {
                setMessages([]);
                setError("");
              }}
              disabled={busy}
            >
              <Eraser size={15} aria-hidden="true" /> Clear
            </button>
          )}
        </div>

        <div
          className="ai-transcript"
          aria-live="polite"
          aria-relevant="additions text"
        >
          {messages.length === 0 ? (
            <div className="ai-welcome">
              <span className="ai-welcome-icon">
                <Sparkles size={22} aria-hidden="true" />
              </span>

              <h3>How can I help you learn?</h3>
              <p>
                Ask about common symptoms, health terms, prevention,
                or how to prepare for a professional consultation.
              </p>

              <div className="ai-suggestions">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => send(suggestion)}
                    disabled={busy}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message, index) => (
              <article
                className={`ai-message ai-message--${message.role}`}
                key={`${index}-${message.role}`}
              >
                <span className="ai-message-avatar">
                  {message.role === "assistant" ? (
                    <Bot size={16} aria-hidden="true" />
                  ) : (
                    <User size={16} aria-hidden="true" />
                  )}
                </span>

                <div className="ai-message-content">
                  <span className="ai-sender">
                    {message.role === "assistant" ? "AI assistant" : "You"}
                  </span>
                  <p>{message.content}</p>
                </div>
              </article>
            ))
          )}

          {busy && (
            <div className="ai-thinking" role="status">
              <span className="ai-thinking-dots" />
              Assistant is preparing a response…
            </div>
          )}
        </div>

        <ErrorMessage
          message={error}
          onDismiss={() => setError("")}
        />

        <form className="ai-composer" onSubmit={submit}>
          <label htmlFor="ai-question" className="sr-only">
            Your health-awareness question
          </label>

          <textarea
            id="ai-question"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={2000}
            rows={2}
            placeholder="Ask a general health question…"
            disabled={busy}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />

          <button
            className="button button-primary ai-send"
            type="submit"
            disabled={busy || !draft.trim()}
            aria-label="Send question"
          >
            {busy ? (
              <span className="button-spinner" aria-hidden="true" />
            ) : (
              <Send size={17} aria-hidden="true" />
            )}
          </button>

          <span className="ai-input-hint">
            Enter to send · Shift+Enter for a new line
          </span>
        </form>
      </section>

      <div className="medical-disclaimer ai-disclaimer">
        <ShieldAlert size={19} aria-hidden="true" />
        <p>
          <strong>Educational only.</strong> Don’t use AI output to diagnose,
          choose treatment, or delay care. Never share identifying or highly
          sensitive information. If symptoms are severe or life-threatening,
          contact local emergency services.
        </p>
      </div>

      <p className="ai-privacy-note">
        Messages are sent through this project's backend to the configured
        AI provider using FreeLLMAPI. Chat messages are not saved in the
        project's prediction history. The external provider may process
        submitted prompts under its own policies. Avoid sharing personal
        or identifying information.
      </p>
    </main>
  );
}
