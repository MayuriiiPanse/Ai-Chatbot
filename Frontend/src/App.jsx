import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import "./App.css";

const STICKERS = ["🤖", "✨", "💬", "🚀", "🧠", "🔍", "🎯", "💡", "📎", "📌"]; // quick stickers [memory:1]

function Typing() {
  return (
    <div className="typing">
      <span></span><span></span><span></span>
    </div>
  );
}

function Message({ role, text, time }) {
  return (
    <div className={`msg ${role === "user" ? "right" : "left"}`}>
      <div className="avatar">{role === "user" ? "🧑‍💻" : "🤖"}</div>
      <div className="bubble">
        <div className="text">{text}</div>
        <div className="meta">
          <span className="role">{role === "user" ? "You" : "Assistant"}</span>
          <span className="dot">•</span>
          <span className="time">{time}</span>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("theme");
    return saved || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  });
  const [socket, setSocket] = useState(null);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      id: crypto.randomUUID(),
      role: "assistant",
      text: "Welcome to Nova Chat ✨ Ask anything and press Enter to send.",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [isSending, setIsSending] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [typing, setTyping] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const canSend = useMemo(() => input.trim().length > 0 && !isSending, [input, isSending]);

  function now() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function handleSend() {
    if (!canSend) return;
    const content = input.trim();
    setIsSending(true);
    setShowPicker(false);

    const userMsg = {
      id: crypto.randomUUID(),
      role: "user",
      text: content,
      time: now(),
    };
    setMessages((prev) => [...prev, userMsg]);

    socket.emit("ai-message", content);

    setInput("");

    // Simulate AI typing + response
    setTyping(true);
   
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function insertEmoji(e) {
    setInput((p) => (p ? p + " " + e + " " : e + " "));
    setShowPicker(false);
  }

  useEffect(() => {
  const socketInstance = io("http://localhost:3000");
  setSocket(socketInstance);

  socketInstance.on("ai-message-response", (response) => {
    const botMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      text:typeof response === "string" ? response : response.response,
      time: now(), // ✅ must match your Message props
    };
    setMessages((prev) => [...prev, botMessage]);
    setTyping(false);
    setIsSending(false);
  });

  // cleanup when component unmounts
  return () => {
    socketInstance.disconnect();
  };
}, []);


  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logoRow">
          <span className="logo">🛰️</span>
          <span className="brand">Nova Chat</span>
        </div>
        <div className="sideActions">
          <button className="pill" onClick={() =>
            setMessages([{
              id: crypto.randomUUID(),
              role: "assistant",
              text: "New conversation started 🧠",
              time: now(),
            }])
          }>➕ New Chat</button>
          <button className="pill ghost" onClick={() => setTheme(t => t === "light" ? "dark" : "light")}>
            {theme === "light" ? "🌙 Dark" : "🌞 Light"}
          </button>
        </div>
        <div className="tips">
          <div className="tip">Try: “Summarize this article” ✨</div>
          <div className="tip">Ask: “Generate React code” 💡</div>
          <div className="tip">Explore: “Meal prep plan” 🧩</div>
        </div>
      </aside>

      <section className="stage">
        <header className="topbar">
          <div className="titleWrap">
            <div className="title">Chatbot AI</div>
            <div className="subtitle">Fast. Smart. Helpful.</div>
          </div>
          <div className="topActions">
            <button className="iconBtn" onClick={() => setShowPicker(s => !s)} title="Stickers">🧩</button>
            <button className="iconBtn" onClick={() => setTheme(t => t === "light" ? "dark" : "light")} title="Theme">
              {theme === "light" ? "🌙" : "🌞"}
            </button>
          </div>
        </header>

        <main className="chat">
          {messages.map(m => (
            <Message key={m.id} role={m.role} text={m.text} time={m.time} />
          ))}
          {typing && (
            <div className="msg left">
              <div className="avatar">🤖</div>
              <div className="bubble"><Typing /></div>
            </div>
          )}
          <div ref={endRef} />
        </main>

        <footer className="composer">
          <div className="inputWrap">
            {showPicker && (
              <div className="picker">
                {STICKERS.map(s => (
                  <button key={s} className="chip" onClick={() => insertEmoji(s)}>{s}</button>
                ))}
              </div>
            )}
            <textarea
              className="input"
              placeholder="Ask anything... Press Enter to send, Shift+Enter for new line"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
            />
            <button
              className={`send ${canSend ? "ready" : ""}`}
              onClick={handleSend}
              disabled={!canSend}
            >
              {isSending ? "Sending…" : "Send ➤"}
            </button>
          </div>
        </footer>
      </section>
    </div>
  )
}
