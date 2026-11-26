const { useState, useEffect } = React;

// -------------------------------------------------------------------
// Helpers
// -------------------------------------------------------------------
async function apiFetch(path, options = {}, token = null) {
  const headers = options.headers ? { ...options.headers } : {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || "Request failed");
  return data;
}

function getInitials(name, username) {
  const parts = (name || username || "?").trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
}

function timeAgo(ts) {
  const diff = Math.max(0, Math.floor(Date.now() / 1000 - ts));
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 172800) return "1d ago";
  return `${Math.floor(diff / 86400)}d ago`;
}

function degreeLabel(deg) {
  if (deg === 1) return "1st";
  if (deg === 2) return "2nd";
  if (deg === 3) return "3rd";
  if (deg === null || deg === undefined) return "No link";
  return `${deg}th`;
}

function degreeClass(deg) {
  if (deg === 1) return "deg-pill deg-1";
  if (deg === 2) return "deg-pill deg-2";
  if (deg >= 3) return "deg-pill deg-3";
  return "deg-pill deg-none";
}

function Avatar({ name, username, size = "", labelOverride = null, onClick }) {
  return (
    <div
      className={`avatar ${size}`}
      onClick={onClick}
      title={username ? `@${username}` : ""}
    >
      {labelOverride || getInitials(name, username)}
    </div>
  );
}

// Inline SVG Icons
function Icon({ name, size = 20 }) {
  const p = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  if (name === "cap")
    return (
      <svg {...p} width={size} height={size}>
        <path d="M22 10l-10-5L2 10l10 5 10-5z" fill="currentColor" fillOpacity="0.2" />
        <path d="M6 12v5c3 2.5 9 2.5 12 0v-5" />
        <path d="M22 10v6" />
      </svg>
    );
  if (name === "home")
    return (
      <svg {...p}>
        <path d="M3 10.5L12 3l9 7.5" />
        <path d="M5 9.5V20h14V9.5" />
      </svg>
    );
  if (name === "search")
    return (
      <svg {...p}>
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
    );
  if (name === "connect")
    return (
      <svg {...p}>
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M3 19c0-2.8 2.5-4.5 6-4.5s6 1.7 6 4.5" />
        <path d="M15 14.5c2.5.3 4.5 1.8 4.5 4.5" />
      </svg>
    );
  if (name === "groups")
    return (
      <svg {...p}>
        <circle cx="12" cy="7" r="2.8" />
        <circle cx="6" cy="10" r="2.2" />
        <circle cx="18" cy="10" r="2.2" />
        <path d="M7.5 19c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4" />
        <path d="M2.5 19c0-1.8 1.3-3 3-3.2" />
        <path d="M21.5 19c0-1.8-1.3-3-3-3.2" />
      </svg>
    );
  if (name === "profile")
    return (
      <svg {...p}>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5" />
      </svg>
    );
  if (name === "bell")
    return (
      <svg {...p}>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8.5-3 8.5h18s-3-1.5-3-8.5" />
        <path d="M10.3 20a2 2 0 0 0 3.4 0" />
      </svg>
    );
  if (name === "menu")
    return (
      <svg {...p}>
        <line x1="4" y1="6" x2="20" y2="6" />
        <line x1="4" y1="12" x2="20" y2="12" />
        <line x1="4" y1="18" x2="20" y2="18" />
      </svg>
    );
  if (name === "back")
    return (
      <svg {...p}>
        <polyline points="15 18 9 12 15 6" />
      </svg>
    );
  if (name === "settings")
    return (
      <svg {...p}>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.5 1z" />
      </svg>
    );
  if (name === "user")
    return (
      <svg {...p}>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c0-3.2 3.1-5 7-5s7 1.8 7 5" />
      </svg>
    );
  if (name === "lock")
    return (
      <svg {...p}>
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
    );
  if (name === "eye")
    return (
      <svg {...p}>
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" />
        <circle cx="12" cy="12" r="2.5" />
      </svg>
    );
  if (name === "photo")
    return (
      <svg {...p}>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="8.5" cy="9.5" r="1.5" />
        <path d="M21 15l-5-5L5 20" />
      </svg>
    );
  return null;
}

// -------------------------------------------------------------------
// Recursive N-ary Comment Tree Component
// -------------------------------------------------------------------
function CommentNodeItem({ node, postId, token, onCommentAdded, onOpenProfile }) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");

  async function handleReply(e) {
    e.preventDefault();
    if (!replyText.trim()) return;
    try {
      await apiFetch(
        `/api/posts/${postId}/comments`,
        {
          method: "POST",
          body: JSON.stringify({ text: replyText, parent_comment_id: node.comment_id }),
        },
        token
      );
      setReplyText("");
      setReplyOpen(false);
      onCommentAdded();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="comment-item">
      <div className="row" style={{ gap: 6 }}>
        <button
          className="link-btn"
          style={{ fontSize: 13, color: "#c4b5fd" }}
          onClick={() => onOpenProfile(node.author)}
        >
          @{node.author}
        </button>
        <span className="muted" style={{ fontSize: 11.5 }}>
          · {timeAgo(node.created_at)}
        </span>
      </div>
      <div style={{ margin: "3px 0", color: "#e4e4e7" }}>{node.text}</div>
      <button
        className="btn-text"
        style={{ fontSize: 12, padding: 0, color: "#a855f7" }}
        onClick={() => setReplyOpen(!replyOpen)}
      >
        {replyOpen ? "Cancel" : "Reply"}
      </button>

      {replyOpen && (
        <form onSubmit={handleReply} className="row" style={{ marginTop: 6 }}>
          <input
            style={{ flex: 1, padding: "7px 10px" }}
            placeholder="Write a reply..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
          />
          <button type="submit" className="btn-purple btn-sm">
            Send
          </button>
        </form>
      )}

      {node.replies && node.replies.length > 0 && (
        <div className="comment-box">
          {node.replies.map((child) => (
            <CommentNodeItem
              key={child.comment_id}
              node={child}
              postId={postId}
              token={token}
              onCommentAdded={onCommentAdded}
              onOpenProfile={onOpenProfile}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------------
// Post Card
// -------------------------------------------------------------------
function PostCard({ post, currentUser, token, onRefresh, onOpenProfile }) {
  const [commentText, setCommentText] = useState("");
  const [commentsOpen, setCommentsOpen] = useState(false);

  const isMine = post.author === currentUser.username;

  async function handleLike() {
    try {
      await apiFetch(`/api/posts/${post.post_id}/like`, { method: "POST" }, token);
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this post?")) return;
    try {
      await apiFetch(`/api/posts/${post.post_id}`, { method: "DELETE" }, token);
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      await apiFetch(
        `/api/posts/${post.post_id}/comments`,
        {
          method: "POST",
          body: JSON.stringify({ text: commentText, parent_comment_id: null }),
        },
        token
      );
      setCommentText("");
      setCommentsOpen(true);
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="card">
      <div className="space-between" style={{ alignItems: "flex-start" }}>
        <div className="row">
          <Avatar
            name={post.author_name || post.author}
            username={post.author}
            onClick={() => onOpenProfile(post.author)}
          />
          <div>
            <button className="link-btn" onClick={() => onOpenProfile(post.author)}>
              {post.author_name || post.author}
            </button>
            <div className="muted" style={{ fontSize: 12, marginTop: 1 }}>
              {post.author_programme || "B.Tech"}
              {post.author_year ? ` · ${post.author_year}` : ""} · {timeAgo(post.created_at)}
            </div>
          </div>
        </div>
        {isMine && (
          <button className="btn-text danger" onClick={handleDelete}>
            Delete
          </button>
        )}
      </div>

      {post.text && (
        <p style={{ margin: "12px 0 0", lineHeight: 1.5, color: "#e4e4e7", fontSize: 14 }}>
          {post.text}
        </p>
      )}
      {post.image_url && <img className="post-img" src={post.image_url} alt="Post" />}

      <div className="row" style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid #211936" }}>
        <button
          className="btn-text"
          style={{ color: post.liked_by_me ? "#a855f7" : "#a1a1aa", paddingLeft: 0 }}
          onClick={handleLike}
        >
          {post.liked_by_me ? "♥" : "♡"} {post.like_count}
        </button>
        <button
          className="btn-text"
          style={{ color: commentsOpen ? "#c4b5fd" : "#a1a1aa" }}
          onClick={() => setCommentsOpen(!commentsOpen)}
        >
          💬 {post.comment_count}
        </button>
      </div>

      {commentsOpen && (
        <div style={{ marginTop: 10 }}>
          <form onSubmit={handleAddComment} className="row">
            <input
              style={{ flex: 1, padding: "8px 10px" }}
              placeholder="Write a comment..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <button type="submit" className="btn-purple btn-sm">
              Reply
            </button>
          </form>

          {post.comments && post.comments.length > 0 && (
            <div className="comment-box">
              {post.comments.map((c) => (
                <CommentNodeItem
                  key={c.comment_id}
                  node={c}
                  postId={post.post_id}
                  token={token}
                  onCommentAdded={onRefresh}
                  onOpenProfile={onOpenProfile}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------------
// Welcome, Login & Create Account Screens (Panels 1, 2, 3)
// -------------------------------------------------------------------
function AuthFlow({ onAuthSuccess }) {
  const [screen, setScreen] = useState("welcome"); // welcome | login | signup
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    username: "",
    password: "",
    confirmPassword: "",
    name: "",
    programme: "B.Tech CSE",
    year: "Year 2",
    bio: "",
    skills: "",
  });

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    try {
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username: form.username, password: form.password }),
      });
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSignup(e) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    try {
      const skillsArr = form.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const data = await apiFetch("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({
          username: form.username,
          password: form.password,
          name: form.name,
          programme: form.programme,
          year: form.year,
          bio: form.bio,
          skills: skillsArr,
        }),
      });
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    }
  }

  // Panel 1: Welcome Screen
  if (screen === "welcome") {
    return (
      <div className="welcome-wrap">
        <div style={{ marginTop: 40 }}>
          <div className="cap-badge">
            <Icon name="cap" size={34} />
          </div>
          <h1 className="brand-word">
            <span className="brand-accent">DEVORA</span>
          </h1>
          <p className="muted" style={{ marginTop: 8, fontSize: 13.5 }}>
            Connect • Collaborate • Share
          </p>

          {/* Campus Building Purple Line Art */}
          <svg
            viewBox="0 0 260 120"
            width="240"
            style={{ margin: "36px auto 0", display: "block", opacity: 0.9 }}
          >
            <line x1="20" y1="108" x2="240" y2="108" stroke="#6d28d9" strokeWidth="1.5" />
            <polygon points="130,22 86,46 174,46" fill="none" stroke="#8b5cf6" strokeWidth="1.6" />
            <line x1="130" y1="8" x2="130" y2="22" stroke="#a855f7" strokeWidth="1.6" />
            <polygon points="130,8 144,12 130,17" fill="#9333ea" />
            <rect x="86" y="46" width="88" height="62" fill="none" stroke="#7c3aed" strokeWidth="1.5" />
            <rect x="40" y="64" width="46" height="44" fill="none" stroke="#5b21b6" strokeWidth="1.4" />
            <rect x="174" y="64" width="46" height="44" fill="none" stroke="#5b21b6" strokeWidth="1.4" />
            <rect x="120" y="80" width="20" height="28" fill="none" stroke="#a855f7" strokeWidth="1.5" />
            <rect x="98" y="56" width="12" height="14" fill="none" stroke="#7c3aed" strokeWidth="1.3" />
            <rect x="150" y="56" width="12" height="14" fill="none" stroke="#7c3aed" strokeWidth="1.3" />
            <circle cx="28" cy="86" r="10" fill="none" stroke="#5b21b6" strokeWidth="1.4" />
            <line x1="28" y1="96" x2="28" y2="108" stroke="#5b21b6" strokeWidth="1.4" />
            <circle cx="232" cy="86" r="10" fill="none" stroke="#5b21b6" strokeWidth="1.4" />
            <line x1="232" y1="96" x2="232" y2="108" stroke="#5b21b6" strokeWidth="1.4" />
          </svg>
        </div>

        <button
          className="btn-purple"
          style={{ width: "100%", padding: "14px", fontSize: 15 }}
          onClick={() => setScreen("login")}
        >
          Get Started →
        </button>
      </div>
    );
  }

  // Panel 2: Login Screen
  if (screen === "login") {
    return (
      <div className="auth-screen">
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div className="cap-badge" style={{ width: 54, height: 54, borderRadius: 16 }}>
            <Icon name="cap" size={28} />
          </div>
          <h2 className="brand-word" style={{ fontSize: 22 }}>
            <span className="brand-accent">DEVORA</span>
          </h2>
          <h3 style={{ margin: "20px 0 6px", fontSize: 22 }}>Welcome Back 👋</h3>
          <div className="muted">Login to your student account</div>
        </div>

        {error && <div className="error">{error}</div>}

        <form onSubmit={handleLogin}>
          <div className="input-group">
            <span className="input-icon">
              <Icon name="user" size={18} />
            </span>
            <input
              className="input-with-icon"
              placeholder="Username"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
            />
          </div>

          <div className="input-group">
            <span className="input-icon">
              <Icon name="lock" size={18} />
            </span>
            <input
              className="input-with-icon"
              style={{ paddingRight: 40 }}
              type={showPw ? "text" : "password"}
              placeholder="Password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            <button
              type="button"
              className="input-eye"
              onClick={() => setShowPw(!showPw)}
              title="Toggle password"
            >
              <Icon name="eye" size={18} />
            </button>
          </div>

          <button
            type="submit"
            className="btn-purple"
            style={{ width: "100%", marginTop: 6, padding: "13px" }}
          >
            Login
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: 22 }} className="muted">
          New to DEVORA?{" "}
          <button
            type="button"
            className="btn-text"
            style={{ color: "#a855f7", padding: 0 }}
            onClick={() => {
              setError("");
              setScreen("signup");
            }}
          >
            Sign Up
          </button>
        </div>
      </div>
    );
  }

  // Panel 3: Create Your Account Screen
  return (
    <div className="auth-screen">
      <div style={{ textAlign: "center", marginBottom: 22 }}>
        <div className="cap-badge" style={{ width: 52, height: 52, borderRadius: 15 }}>
          <Icon name="cap" size={26} />
        </div>
        <h2 style={{ margin: "6px 0 4px", fontSize: 21 }}>Create Your Account</h2>
        <div className="muted">Join the DEVORA network</div>
      </div>

      {error && <div className="error">{error}</div>}

      <form onSubmit={handleSignup}>
        <div className="input-group">
          <span className="input-icon">
            <Icon name="user" size={18} />
          </span>
          <input
            className="input-with-icon"
            placeholder="Username"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            required
          />
        </div>

        <div className="input-group">
          <input
            placeholder="Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>

        <div className="row" style={{ marginBottom: 12 }}>
          <input
            style={{ flex: 1 }}
            placeholder="Programme (e.g., B.Tech CSE)"
            value={form.programme}
            onChange={(e) => setForm({ ...form, programme: e.target.value })}
          />
          <input
            style={{ flex: 1 }}
            placeholder="Year (e.g., 2nd Year)"
            value={form.year}
            onChange={(e) => setForm({ ...form, year: e.target.value })}
          />
        </div>

        <div className="input-group">
          <span className="input-icon">
            <Icon name="lock" size={18} />
          </span>
          <input
            className="input-with-icon"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
        </div>

        <div className="input-group">
          <span className="input-icon">
            <Icon name="lock" size={18} />
          </span>
          <input
            className="input-with-icon"
            type="password"
            placeholder="Confirm Password"
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            required
          />
        </div>

        <div className="input-group">
          <input
            placeholder="Skills (comma-separated: Python, DSA)"
            value={form.skills}
            onChange={(e) => setForm({ ...form, skills: e.target.value })}
          />
        </div>

        <div className="input-group">
          <textarea
            rows="2"
            placeholder="About you (short bio)"
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </div>

        <button type="submit" className="btn-purple" style={{ width: "100%", padding: "13px" }}>
          Sign Up
        </button>
      </form>

      <div style={{ textAlign: "center", marginTop: 18 }} className="muted">
        Already have an account?{" "}
        <button
          type="button"
          className="btn-text"
          style={{ color: "#a855f7", padding: 0 }}
          onClick={() => {
            setError("");
            setScreen("login");
          }}
        >
          Login
        </button>
      </div>
    </div>
  );
}

// -------------------------------------------------------------------
// Create Post Screen (Panel 5)
// -------------------------------------------------------------------
function CreatePostPage({ token, onBack, onPosted }) {
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [error, setError] = useState("");

  function handleFileChange(e) {
    const file = e.target.files[0] || null;
    setImageFile(file);
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const fd = new FormData();
    fd.append("text", text);
    if (imageFile) fd.append("image", imageFile);
    try {
      await apiFetch("/api/posts", { method: "POST", body: fd }, token);
      onPosted();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="topbar">
        <button className="icon-btn" onClick={onBack}>
          <Icon name="back" size={22} />
        </button>
        <h2 className="topbar-title">Create Post</h2>
        <div style={{ width: 32 }} />
      </div>

      <form className="page-pad" onSubmit={handleSubmit}>
        {error && <div className="error">{error}</div>}

        <textarea
          rows="7"
          placeholder="Share your project, idea or update..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          style={{ fontSize: 15, padding: 16 }}
        />

        {previewUrl && (
          <div style={{ marginTop: 10 }}>
            <img src={previewUrl} className="post-img" alt="Preview" />
            <button
              type="button"
              className="btn-text danger"
              onClick={() => {
                setImageFile(null);
                setPreviewUrl(null);
              }}
            >
              Remove Photo
            </button>
          </div>
        )}

        <div className="attach-grid">
          <label className="attach-box">
            <Icon name="photo" size={24} />
            <span>{imageFile ? "Change Photo" : "Add Photo"}</span>
            <input
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
          </label>
          <button
            type="button"
            className="attach-box"
            onClick={() => setText((t) => (t ? `${t} #project` : "#project "))}
          >
            <span style={{ fontSize: 20, color: "#a855f7" }}>#</span>
            <span>Add Project Tag</span>
          </button>
        </div>

        <button type="submit" className="btn-purple" style={{ width: "100%", padding: "14px" }}>
          Post
        </button>
      </form>
    </div>
  );
}

// -------------------------------------------------------------------
// Home Feed Screen (Panel 4)
// -------------------------------------------------------------------
function HomePage({
  currentUser,
  token,
  network,
  onOpenCreatePost,
  onOpenProfile,
  onOpenRequests,
  onOpenConnections,
}) {
  const [posts, setPosts] = useState([]);
  const [includeSelf, setIncludeSelf] = useState(true);

  async function loadFeed() {
    try {
      const data = await apiFetch(`/api/feed?include_self=${includeSelf}`, {}, token);
      setPosts(data.posts);
    } catch {}
  }

  useEffect(() => {
    loadFeed();
  }, [includeSelf]);

  return (
    <div>
      <div className="topbar">
        <button className="icon-btn" onClick={onOpenConnections} title="Connections menu">
          <Icon name="menu" size={21} />
        </button>
        <div style={{ fontWeight: 800, fontSize: 18, letterSpacing: "0.6px" }}>
          <span className="brand-accent">DEVORA</span>
        </div>
        <button className="icon-btn" onClick={onOpenRequests} title="Connection requests">
          <Icon name="bell" size={21} />
          {network.incoming_requests.length > 0 && (
            <span className="notif-dot">{network.incoming_requests.length}</span>
          )}
        </button>
      </div>

      {/* Connected Peers Strip (Real Connections Only) */}
      <div className="story-strip">
        <div className="story-item" onClick={onOpenCreatePost}>
          <Avatar name={currentUser.name} username={currentUser.username} size="story" labelOverride="+" />
          <span className="story-label">New Post</span>
        </div>
        {network.connections.map((c) => (
          <div className="story-item" key={c.username} onClick={() => onOpenProfile(c.username)}>
            <Avatar name={c.name} username={c.username} size="story" />
            <span className="story-label">{c.name.split(" ")[0]}</span>
          </div>
        ))}
      </div>

      <div className="page-pad">
        {/* Quick Composer Bar */}
        <div
          className="card"
          style={{ padding: "11px 14px", cursor: "pointer" }}
          onClick={onOpenCreatePost}
        >
          <div className="space-between">
            <div className="row" style={{ flex: 1 }}>
              <Avatar name={currentUser.name} username={currentUser.username} size="sm" />
              <span className="muted">Share your project or idea...</span>
            </div>
            <span style={{ color: "#a855f7", display: "flex" }}>
              <Icon name="photo" size={20} />
            </span>
          </div>
        </div>

        <div className="space-between" style={{ marginBottom: 10 }}>
          <span className="muted" style={{ fontSize: 12 }}>
            Newest first (Max-Heap)
          </span>
          <label className="muted" style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 5, cursor: "pointer" }}>
            <input
              type="checkbox"
              style={{ width: "auto", margin: 0 }}
              checked={includeSelf}
              onChange={(e) => setIncludeSelf(e.target.checked)}
            />
            Show mine
          </label>
        </div>

        {posts.length === 0 ? (
          <div className="card muted" style={{ textAlign: "center", padding: "28px 16px" }}>
            No posts yet. Tap above to share your first project or connect with classmates!
          </div>
        ) : (
          posts.map((p) => (
            <PostCard
              key={p.post_id}
              post={p}
              currentUser={currentUser}
              token={token}
              onRefresh={loadFeed}
              onOpenProfile={onOpenProfile}
            />
          ))
        )}
      </div>
    </div>
  );
}

// -------------------------------------------------------------------
// Search Screen (Panel 9: Students / Posts / Groups)
// -------------------------------------------------------------------
function SearchPage({ token, onOpenProfile, onRefreshNetwork }) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("students");
  const [students, setStudents] = useState([]);
  const [posts, setPosts] = useState([]);
  const [groups, setGroups] = useState([]);

  useEffect(() => {
    if (!query.trim()) {
      setStudents([]);
      setPosts([]);
      setGroups([]);
      return;
    }
    let active = true;
    if (scope === "students") {
      apiFetch(`/api/search?q=${encodeURIComponent(query)}`, {}, token)
        .then((res) => active && setStudents(res.results))
        .catch(() => {});
    } else if (scope === "posts") {
      apiFetch(`/api/posts/search?q=${encodeURIComponent(query)}`, {}, token)
        .then((res) => active && setPosts(res.posts))
        .catch(() => {});
    } else if (scope === "groups") {
      apiFetch("/api/groups", {}, token)
        .then((res) => {
          if (!active) return;
          const all = [...res.my_groups, ...res.discover_groups];
          const q = query.trim().toLowerCase();
          setGroups(all.filter((g) => g.name.toLowerCase().includes(q) || g.description.toLowerCase().includes(q)));
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [query, scope]);

  async function quickConnect(username) {
    try {
      await apiFetch(`/api/connections/request/${username}`, { method: "POST" }, token);
      const res = await apiFetch(`/api/search?q=${encodeURIComponent(query)}`, {}, token);
      setStudents(res.results);
      onRefreshNetwork();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div>
      <div className="topbar">
        <div style={{ width: 24 }} />
        <h2 className="topbar-title">Search</h2>
        <div style={{ width: 24 }} />
      </div>

      <div className="page-pad">
        <div className="input-group">
          <span className="input-icon">
            <Icon name="search" size={18} />
          </span>
          <input
            className="input-with-icon"
            style={{ paddingRight: 36 }}
            placeholder="Search prefix (Trie)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          {query && (
            <button type="button" className="input-eye" onClick={() => setQuery("")}>
              ✕
            </button>
          )}
        </div>

        <div className="seg-tabs three">
          <button
            className={`seg-btn ${scope === "students" ? "active" : ""}`}
            onClick={() => setScope("students")}
          >
            Students
          </button>
          <button
            className={`seg-btn ${scope === "posts" ? "active" : ""}`}
            onClick={() => setScope("posts")}
          >
            Posts
          </button>
          <button
            className={`seg-btn ${scope === "groups" ? "active" : ""}`}
            onClick={() => setScope("groups")}
          >
            Groups
          </button>
        </div>

        {!query.trim() ? (
          <div className="card muted" style={{ textAlign: "center" }}>
            Type a prefix to search {scope} in memory.
          </div>
        ) : scope === "students" ? (
          students.length === 0 ? (
            <div className="card muted">No matching students found.</div>
          ) : (
            students.map((u) => (
              <div className="card" key={u.username} style={{ padding: "12px 14px" }}>
                <div className="space-between">
                  <div
                    className="row"
                    style={{ flex: 1, cursor: "pointer" }}
                    onClick={() => onOpenProfile(u.username)}
                  >
                    <Avatar name={u.name} username={u.username} />
                    <div>
                      <div style={{ fontWeight: 600 }}>{u.name}</div>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {u.programme} · {u.year}
                      </div>
                    </div>
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    <span className={degreeClass(u.degree)}>
                      {u.degree === 0 ? "You" : degreeLabel(u.degree)}
                    </span>
                    {u.relation === "none" && (
                      <button
                        className="btn-dark btn-sm"
                        onClick={() => quickConnect(u.username)}
                        title="Send Request"
                      >
                        +
                      </button>
                    )}
                    {u.relation === "connected" && (
                      <span
                        style={{
                          background: "#7c3aed",
                          color: "#fff",
                          width: 26,
                          height: 26,
                          borderRadius: 999,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 12,
                        }}
                      >
                        ✓
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )
        ) : scope === "posts" ? (
          posts.length === 0 ? (
            <div className="card muted">No matching posts found.</div>
          ) : (
            posts.map((p) => (
              <div className="card" key={p.post_id}>
                <button className="link-btn" onClick={() => onOpenProfile(p.author)}>
                  {p.author_name} (@{p.author})
                </button>
                <p style={{ margin: "6px 0 0", color: "#e4e4e7", fontSize: 14 }}>{p.text}</p>
              </div>
            ))
          )
        ) : groups.length === 0 ? (
          <div className="card muted">No matching groups found.</div>
        ) : (
          groups.map((g) => (
            <div className="card" key={g.group_id}>
              <div style={{ fontWeight: 700 }}>{g.name}</div>
              <div className="muted">{g.member_count} members</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// -------------------------------------------------------------------
// Connections Hub & Sub-screens (Panels 7 & 8)
// -------------------------------------------------------------------
function ConnectionsPage({
  token,
  initialView = "menu",
  network,
  onRefreshNetwork,
  onOpenProfile,
}) {
  const [view, setView] = useState(initialView); // menu | requests | connections | discover | mutuals | degree
  const [targetUser, setTargetUser] = useState("");
  const [pathResult, setPathResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  async function doAction(path, method = "POST") {
    setError("");
    try {
      await apiFetch(path, { method }, token);
      onRefreshNetwork();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCheckDegree(e) {
    e.preventDefault();
    setError("");
    setPathResult(null);
    if (!targetUser.trim()) return;
    try {
      const res = await apiFetch(`/api/connections/path/${targetUser.trim()}`, {}, token);
      setPathResult(res);
    } catch (err) {
      setError(err.message);
    }
  }

  // Sub-screen: Connection Requests (Panel 8)
  if (view === "requests") {
    return (
      <div>
        <div className="topbar">
          <button className="icon-btn" onClick={() => setView("menu")}>
            <Icon name="back" size={22} />
          </button>
          <h2 className="topbar-title">
            Connection Requests ({network.incoming_requests.length})
          </h2>
          <div style={{ width: 28 }} />
        </div>
        <div className="page-pad">
          {error && <div className="error">{error}</div>}
          {network.incoming_requests.length === 0 ? (
            <div className="card muted">No pending incoming requests.</div>
          ) : (
            network.incoming_requests.map((u) => (
              <div className="card" key={u.username}>
                <div className="row" style={{ marginBottom: 12 }}>
                  <Avatar
                    name={u.name}
                    username={u.username}
                    onClick={() => onOpenProfile(u.username)}
                  />
                  <div>
                    <button className="link-btn" onClick={() => onOpenProfile(u.username)}>
                      {u.name}
                    </button>
                    <div className="muted" style={{ fontSize: 12.5 }}>
                      {u.programme} · {u.year}
                    </div>
                  </div>
                </div>
                <div className="row" style={{ gap: 10 }}>
                  <button
                    className="btn-purple btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => doAction(`/api/connections/accept/${u.username}`)}
                  >
                    Accept
                  </button>
                  <button
                    className="btn-dark btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => doAction(`/api/connections/reject/${u.username}`)}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}

          {network.sent_requests.length > 0 && (
            <>
              <div className="muted" style={{ margin: "16px 0 8px", fontWeight: 600 }}>
                Sent Requests ({network.sent_requests.length})
              </div>
              {network.sent_requests.map((u) => (
                <div className="card" key={u.username}>
                  <div className="space-between">
                    <div className="row">
                      <Avatar name={u.name} username={u.username} />
                      <div>
                        <button className="link-btn" onClick={() => onOpenProfile(u.username)}>
                          {u.name}
                        </button>
                        <div className="muted">Pending approval</div>
                      </div>
                    </div>
                    <button
                      className="btn-dark btn-sm"
                      onClick={() => doAction(`/api/connections/cancel/${u.username}`)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    );
  }

  // Sub-screen: My Connections
  if (view === "connections") {
    return (
      <div>
        <div className="topbar">
          <button className="icon-btn" onClick={() => setView("menu")}>
            <Icon name="back" size={22} />
          </button>
          <h2 className="topbar-title">My Connections ({network.connections.length})</h2>
          <div style={{ width: 28 }} />
        </div>
        <div className="page-pad">
          {error && <div className="error">{error}</div>}
          {network.connections.length === 0 ? (
            <div className="card muted">No connections yet.</div>
          ) : (
            network.connections.map((u) => (
              <div className="card" key={u.username}>
                <div className="space-between">
                  <div className="row" style={{ flex: 1 }}>
                    <Avatar
                      name={u.name}
                      username={u.username}
                      onClick={() => onOpenProfile(u.username)}
                    />
                    <div>
                      <button className="link-btn" onClick={() => onOpenProfile(u.username)}>
                        {u.name}
                      </button>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {u.programme} · {u.mutual_count} mutual
                      </div>
                    </div>
                  </div>
                  <button
                    className="btn-text danger"
                    onClick={() => doAction(`/api/connections/${u.username}`, "DELETE")}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Sub-screen: People You May Know (Jaccard + Max-Heap)
  if (view === "discover") {
    return (
      <div>
        <div className="topbar">
          <button className="icon-btn" onClick={() => setView("menu")}>
            <Icon name="back" size={22} />
          </button>
          <h2 className="topbar-title">People You May Know</h2>
          <div style={{ width: 28 }} />
        </div>
        <div className="page-pad">
          {error && <div className="error">{error}</div>}
          {network.suggestions.length === 0 ? (
            <div className="card muted">No recommendations right now.</div>
          ) : (
            network.suggestions.map((s) => (
              <div className="card" key={s.username}>
                <div className="space-between" style={{ marginBottom: 10 }}>
                  <div className="row">
                    <Avatar
                      name={s.user.name}
                      username={s.username}
                      onClick={() => onOpenProfile(s.username)}
                    />
                    <div>
                      <button className="link-btn" onClick={() => onOpenProfile(s.username)}>
                        {s.user.name}
                      </button>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {s.user.programme} · {s.mutual_count} mutual
                      </div>
                    </div>
                  </div>
                  <span className="pill">Jaccard {s.jaccard_score.toFixed(2)}</span>
                </div>
                <div className="row" style={{ gap: 10 }}>
                  <button
                    className="btn-purple btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => doAction(`/api/connections/request/${s.username}`)}
                  >
                    Connect
                  </button>
                  <button
                    className="btn-dark btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => onOpenProfile(s.username)}
                  >
                    View Profile
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Sub-screen: Connection Degree & Mutuals (BFS)
  if (view === "degree" || view === "mutuals") {
    return (
      <div>
        <div className="topbar">
          <button className="icon-btn" onClick={() => setView("menu")}>
            <Icon name="back" size={22} />
          </button>
          <h2 className="topbar-title">
            {view === "degree" ? "Connection Degree (BFS)" : "Mutual Connections"}
          </h2>
          <div style={{ width: 28 }} />
        </div>
        <div className="page-pad">
          {error && <div className="error">{error}</div>}
          <form onSubmit={handleCheckDegree} className="row" style={{ marginBottom: 14 }}>
            <input
              style={{ flex: 1 }}
              placeholder="Enter target username"
              value={targetUser}
              onChange={(e) => setTargetUser(e.target.value)}
            />
            <button type="submit" className="btn-purple btn-sm">
              Check
            </button>
          </form>

          {pathResult && (
            <div className="card">
              {pathResult.degree === null ? (
                <div className="muted">No connection path to @{pathResult.target}.</div>
              ) : (
                <>
                  <div className="space-between">
                    <strong>Degree</strong>
                    <span className={degreeClass(pathResult.degree)}>
                      {degreeLabel(pathResult.degree)} degree
                    </span>
                  </div>
                  <div style={{ marginTop: 10, fontSize: 14 }}>
                    <b>Shortest chain:</b> {pathResult.shortest_path.join(" → ")}
                  </div>
                </>
              )}
              <div style={{ marginTop: 12 }} className="muted">
                <b>Mutual connections ({pathResult.mutual_connections.length}):</b>{" "}
                {pathResult.mutual_connections.length === 0
                  ? "None"
                  : pathResult.mutual_connections.map((m) => m.name).join(", ")}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Panel 7: Connections Menu
  return (
    <div>
      <div className="topbar">
        <div style={{ width: 24 }} />
        <h2 className="topbar-title">Connections</h2>
        <div style={{ width: 24 }} />
      </div>

      <div className="page-pad">
        <button className="menu-row" onClick={() => setView("requests")}>
          <div className="row">
            <span style={{ color: "#a855f7", display: "flex" }}>
              <Icon name="connect" size={20} />
            </span>
            <span style={{ fontWeight: 600 }}>Connection Requests</span>
          </div>
          <div className="row">
            {network.incoming_requests.length > 0 && (
              <span
                style={{
                  background: "#9333ea",
                  color: "#fff",
                  borderRadius: 999,
                  padding: "2px 8px",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {network.incoming_requests.length}
              </span>
            )}
            <span className="muted">›</span>
          </div>
        </button>

        <button className="menu-row" onClick={() => setView("connections")}>
          <div className="row">
            <span style={{ color: "#a855f7", display: "flex" }}>
              <Icon name="connect" size={20} />
            </span>
            <span style={{ fontWeight: 600 }}>
              My Connections ({network.connections.length})
            </span>
          </div>
          <span className="muted">›</span>
        </button>

        <button className="menu-row" onClick={() => setView("discover")}>
          <div className="row">
            <span style={{ color: "#a855f7", display: "flex" }}>
              <Icon name="user" size={20} />
            </span>
            <span style={{ fontWeight: 600 }}>People You May Know</span>
          </div>
          <span className="muted">›</span>
        </button>

        <button className="menu-row" onClick={() => setView("mutuals")}>
          <div className="row">
            <span style={{ color: "#a855f7", display: "flex" }}>
              <Icon name="groups" size={20} />
            </span>
            <span style={{ fontWeight: 600 }}>Mutual Connections</span>
          </div>
          <span className="muted">›</span>
        </button>

        <button className="menu-row menu-row-highlight" onClick={() => setView("degree")}>
          <div>
            <div style={{ fontWeight: 700, marginBottom: 4, color: "#f5f3ff" }}>
              Connection Degree
            </div>
            <div className="muted" style={{ fontSize: 12.5 }}>
              Find how you are connected to another student (1st, 2nd, 3rd degree) via BFS
            </div>
          </div>
          <span className="muted">›</span>
        </button>
      </div>
    </div>
  );
}

// -------------------------------------------------------------------
// Groups Screen (Panel 10: My Groups / Discover / Create / Communities)
// -------------------------------------------------------------------
function GroupsPage({ token, onOpenProfile }) {
  const [subTab, setSubTab] = useState("my");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [data, setData] = useState({ my_groups: [], discover_groups: [], communities: [] });
  const [error, setError] = useState("");

  async function loadGroups() {
    try {
      const res = await apiFetch("/api/groups", {}, token);
      setData(res);
    } catch {}
  }

  useEffect(() => {
    loadGroups();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    try {
      await apiFetch(
        "/api/groups",
        { method: "POST", body: JSON.stringify({ name, description }) },
        token
      );
      setName("");
      setDescription("");
      setCreating(false);
      setSubTab("my");
      loadGroups();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleGroup(groupId, isMember) {
    try {
      await apiFetch(
        `/api/groups/${groupId}/${isMember ? "leave" : "join"}`,
        { method: "POST" },
        token
      );
      loadGroups();
    } catch (err) {
      alert(err.message);
    }
  }

  const shownList = subTab === "my" ? data.my_groups : data.discover_groups;

  return (
    <div>
      <div className="topbar">
        <div style={{ width: 28 }} />
        <h2 className="topbar-title">Groups</h2>
        <button className="icon-btn" onClick={() => setCreating(!creating)} title="Create group">
          <span style={{ fontSize: 22, lineHeight: 1 }}>{creating ? "✕" : "+"}</span>
        </button>
      </div>

      <div className="page-pad">
        {creating && (
          <form className="card" onSubmit={handleCreate}>
            <h3 style={{ marginTop: 0, fontSize: 16 }}>Create Group</h3>
            {error && <div className="error">{error}</div>}
            <input
              style={{ marginBottom: 10 }}
              placeholder="Group name (e.g., DSA Study Circle)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <textarea
              rows="2"
              placeholder="Short description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <button type="submit" className="btn-purple btn-sm" style={{ marginTop: 10 }}>
              Create Group
            </button>
          </form>
        )}

        <div className="seg-tabs">
          <button
            className={`seg-btn ${subTab === "my" ? "active" : ""}`}
            onClick={() => setSubTab("my")}
          >
            My Groups
          </button>
          <button
            className={`seg-btn ${subTab === "discover" ? "active" : ""}`}
            onClick={() => setSubTab("discover")}
          >
            Discover
          </button>
        </div>

        {shownList.length === 0 ? (
          <div className="card muted" style={{ textAlign: "center" }}>
            {subTab === "my"
              ? "You haven't joined any groups yet. Tap + to create one!"
              : "No other groups available right now."}
          </div>
        ) : (
          shownList.map((g) => (
            <div className="card" key={g.group_id}>
              <div className="space-between">
                <div className="row" style={{ flex: 1 }}>
                  <div className="group-icon">{g.name.slice(0, 2).toUpperCase()}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{g.name}</div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {g.member_count} {g.member_count === 1 ? "member" : "members"}
                      {g.description ? ` · ${g.description}` : ""}
                    </div>
                  </div>
                </div>
                <button
                  className={g.is_member ? "btn-dark btn-sm" : "btn-purple btn-sm"}
                  onClick={() => toggleGroup(g.group_id, g.is_member)}
                >
                  {g.is_member ? "Leave" : "Join"}
                </button>
              </div>
            </div>
          ))
        )}

        <div className="muted" style={{ margin: "18px 0 8px", fontSize: 12, fontWeight: 600 }}>
          CONNECTED COMMUNITIES (GRAPH COMPONENTS)
        </div>
        {data.communities.length === 0 ? (
          <div className="card muted">
            Connect students together to automatically form graph communities.
          </div>
        ) : (
          data.communities.map((members, idx) => (
            <div className="card" key={idx}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>
                Community #{idx + 1} ({members.length} students)
              </div>
              <div className="row" style={{ gap: 6 }}>
                {members.map((m) => (
                  <button
                    key={m.username}
                    className="pill"
                    style={{ cursor: "pointer" }}
                    onClick={() => onOpenProfile(m.username)}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// -------------------------------------------------------------------
// Profile & Settings Screen (Panel 6)
// -------------------------------------------------------------------
function ProfilePage({
  username,
  currentUser,
  token,
  network,
  onOpenProfile,
  onUserUpdated,
  onBackStack,
  onLogout,
  onRefreshNetwork,
}) {
  const [profile, setProfile] = useState(null);
  const [likedPosts, setLikedPosts] = useState([]);
  const [profileTab, setProfileTab] = useState("posts"); // posts | liked
  const [editing, setEditing] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [pwForm, setPwForm] = useState({ current: "", next: "" });
  const [pwMsg, setPwMsg] = useState("");
  const [error, setError] = useState("");

  async function loadProfile(recordHistory = true) {
    setError("");
    try {
      const data = await apiFetch(
        `/api/users/${username}?record_history=${recordHistory}`,
        {},
        token
      );
      setProfile(data);
      setEditForm({
        name: data.user.name,
        programme: data.user.programme,
        year: data.user.year,
        bio: data.user.bio,
        skills: data.user.skills.join(", "),
      });
      if (username === currentUser.username) {
        const liked = await apiFetch("/api/posts/liked", {}, token);
        setLikedPosts(liked.posts);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadProfile(true);
    setEditing(false);
    setSettingsOpen(false);
    setProfileTab("posts");
  }, [username]);

  async function handleRelationAction(path, method = "POST") {
    try {
      await apiFetch(path, { method }, token);
      loadProfile(false);
      onRefreshNetwork();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    try {
      const skillsArr = editForm.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await apiFetch(
        "/api/users/me",
        {
          method: "PUT",
          body: JSON.stringify({
            name: editForm.name,
            programme: editForm.programme,
            year: editForm.year,
            bio: editForm.bio,
            skills: skillsArr,
          }),
        },
        token
      );
      onUserUpdated(res.user);
      setEditing(false);
      loadProfile(false);
    } catch (err) {
      alert(err.message);
    }
  }

  async function handlePasswordChange(e) {
    e.preventDefault();
    setPwMsg("");
    try {
      await apiFetch(
        "/api/auth/change-password",
        {
          method: "POST",
          body: JSON.stringify({
            current_password: pwForm.current,
            new_password: pwForm.next,
          }),
        },
        token
      );
      setPwForm({ current: "", next: "" });
      setPwMsg("Password updated securely.");
    } catch (err) {
      setPwMsg(err.message);
    }
  }

  if (error) return <div className="page-pad"><div className="error">{error}</div></div>;
  if (!profile) return <div className="page-pad muted">Loading profile...</div>;

  const u = profile.user;
  const isSelf = profile.relation === "self";
  const displayedPosts = profileTab === "posts" ? profile.posts : likedPosts;

  return (
    <div>
      <div className="topbar">
        {!isSelf ? (
          <button className="icon-btn" onClick={onBackStack} title="Back (Stack)">
            <Icon name="back" size={22} />
          </button>
        ) : (
          <div style={{ width: 28 }} />
        )}
        <h2 className="topbar-title">Profile</h2>
        {isSelf ? (
          <button
            className="icon-btn"
            onClick={() => setSettingsOpen(!settingsOpen)}
            title="Account settings"
          >
            <Icon name="settings" size={20} />
          </button>
        ) : (
          <div style={{ width: 28 }} />
        )}
      </div>

      <div className="page-pad">
        {settingsOpen && isSelf && (
          <div className="card">
            <h3 style={{ marginTop: 0, fontSize: 16 }}>Account Settings</h3>
            <form onSubmit={handlePasswordChange}>
              <input
                type="password"
                placeholder="Current password"
                style={{ marginBottom: 8 }}
                value={pwForm.current}
                onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })}
                required
              />
              <input
                type="password"
                placeholder="New password"
                style={{ marginBottom: 10 }}
                value={pwForm.next}
                onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })}
                required
              />
              {pwMsg && <div className="muted" style={{ marginBottom: 8 }}>{pwMsg}</div>}
              <div className="row" style={{ gap: 8 }}>
                <button type="submit" className="btn-purple btn-sm" style={{ flex: 1 }}>
                  Update Password
                </button>
                <button type="button" className="btn-dark btn-sm" onClick={onLogout}>
                  Log Out
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="row" style={{ gap: 14, alignItems: "center" }}>
          <Avatar name={u.name} username={u.username} size="lg" />
          <div>
            <h2 style={{ margin: "0 0 2px", fontSize: 20 }}>{u.name}</h2>
            <div className="muted">
              {u.programme} · {u.year}
            </div>
            <div className="muted" style={{ fontSize: 12 }}>@{u.username}</div>
          </div>
        </div>

        <div className="stats-row">
          <div>
            <div className="stat-val">{profile.posts.length}</div>
            <div className="stat-lbl">Posts</div>
          </div>
          <div>
            <div className="stat-val">{profile.connection_count}</div>
            <div className="stat-lbl">Connections</div>
          </div>
          <div>
            <div className="stat-val">
              {isSelf ? network.sent_requests.length : profile.mutual_connections.length}
            </div>
            <div className="stat-lbl">{isSelf ? "Pending" : "Mutuals"}</div>
          </div>
        </div>

        {!editing ? (
          <>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>About Me</div>
            <p className="muted" style={{ margin: "0 0 12px", color: "#d4d4d8", lineHeight: 1.5 }}>
              {u.bio || "No bio added yet."}
            </p>

            {u.skills.length > 0 && (
              <>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>Skills</div>
                <div className="row" style={{ gap: 6, marginBottom: 14 }}>
                  {u.skills.map((skill) => (
                    <span className="pill" key={skill}>
                      {skill}
                    </span>
                  ))}
                </div>
              </>
            )}

            {isSelf ? (
              <button
                className="btn-dark"
                style={{ width: "100%", marginBottom: 14 }}
                onClick={() => setEditing(true)}
              >
                Edit Profile
              </button>
            ) : (
              <div className="row" style={{ gap: 10, marginBottom: 14 }}>
                {profile.relation === "none" && (
                  <button
                    className="btn-purple"
                    style={{ flex: 1 }}
                    onClick={() => handleRelationAction(`/api/connections/request/${u.username}`)}
                  >
                    Send Request
                  </button>
                )}
                {profile.relation === "request_sent" && (
                  <button
                    className="btn-dark"
                    style={{ flex: 1 }}
                    onClick={() => handleRelationAction(`/api/connections/cancel/${u.username}`)}
                  >
                    Cancel Request
                  </button>
                )}
                {profile.relation === "request_received" && (
                  <button
                    className="btn-purple"
                    style={{ flex: 1 }}
                    onClick={() => handleRelationAction(`/api/connections/accept/${u.username}`)}
                  >
                    Accept Request
                  </button>
                )}
                {profile.relation === "connected" && (
                  <button
                    className="btn-dark"
                    style={{ flex: 1, color: "#fca5a5" }}
                    onClick={() =>
                      handleRelationAction(`/api/connections/${u.username}`, "DELETE")
                    }
                  >
                    Remove Connection
                  </button>
                )}
              </div>
            )}
          </>
        ) : (
          <form className="card" onSubmit={handleSaveProfile}>
            <input
              style={{ marginBottom: 8 }}
              placeholder="Full Name"
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              required
            />
            <div className="row" style={{ marginBottom: 8 }}>
              <input
                style={{ flex: 1 }}
                placeholder="Programme"
                value={editForm.programme}
                onChange={(e) => setEditForm({ ...editForm, programme: e.target.value })}
              />
              <input
                style={{ flex: 1 }}
                placeholder="Year"
                value={editForm.year}
                onChange={(e) => setEditForm({ ...editForm, year: e.target.value })}
              />
            </div>
            <textarea
              rows="2"
              style={{ marginBottom: 8 }}
              placeholder="Bio"
              value={editForm.bio}
              onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
            />
            <input
              style={{ marginBottom: 10 }}
              placeholder="Skills (comma-separated)"
              value={editForm.skills}
              onChange={(e) => setEditForm({ ...editForm, skills: e.target.value })}
            />
            <div className="row" style={{ gap: 8 }}>
              <button type="submit" className="btn-purple btn-sm" style={{ flex: 1 }}>
                Save
              </button>
              <button
                type="button"
                className="btn-dark btn-sm"
                style={{ flex: 1 }}
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* BFS Shortest Chain Card for Other Profiles */}
        {!isSelf && (
          <div className="card">
            <div className="space-between">
              <strong style={{ fontSize: 14 }}>Connection Degree (BFS)</strong>
              <span className={degreeClass(profile.degree)}>
                {profile.degree === null ? "Not connected" : `${degreeLabel(profile.degree)} degree`}
              </span>
            </div>
            {profile.degree !== null && (
              <div className="chain-row">
                {(profile.shortest_path_users || []).map((nodeUser, idx) => (
                  <React.Fragment key={nodeUser.username}>
                    {idx > 0 && <span style={{ color: "#a855f7" }}>→</span>}
                    <div className="chain-node" onClick={() => onOpenProfile(nodeUser.username)}>
                      <Avatar
                        name={nodeUser.name}
                        username={nodeUser.username}
                        size="sm"
                        labelOverride={nodeUser.username === currentUser.username ? "You" : null}
                      />
                      <span className="muted" style={{ fontSize: 11 }}>
                        {nodeUser.name.split(" ")[0]}
                      </span>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Posts / Liked Sub-tabs */}
        <div className="seg-tabs" style={isSelf ? {} : { gridTemplateColumns: "1fr" }}>
          <button
            className={`seg-btn ${profileTab === "posts" ? "active" : ""}`}
            onClick={() => setProfileTab("posts")}
          >
            Posts
          </button>
          {isSelf && (
            <button
              className={`seg-btn ${profileTab === "liked" ? "active" : ""}`}
              onClick={() => setProfileTab("liked")}
            >
              Liked
            </button>
          )}
        </div>

        {displayedPosts.length === 0 ? (
          <div className="card muted" style={{ textAlign: "center" }}>
            No posts yet.
          </div>
        ) : (
          displayedPosts.map((p) => (
            <PostCard
              key={p.post_id}
              post={p}
              currentUser={currentUser}
              token={token}
              onRefresh={() => loadProfile(false)}
              onOpenProfile={onOpenProfile}
            />
          ))
        )}
      </div>
    </div>
  );
}

// -------------------------------------------------------------------
// Root App (5-Tab Purple & Black Shell)
// -------------------------------------------------------------------
function App() {
  const [token, setToken] = useState(() => localStorage.getItem("devora_token") || "");
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("home"); // home | search | connect | groups | profile | create_post
  const [connectView, setConnectView] = useState("menu");
  const [viewedUsername, setViewedUsername] = useState("");
  const [network, setNetwork] = useState({
    connections: [],
    incoming_requests: [],
    sent_requests: [],
    suggestions: [],
  });

  async function refreshNetwork(tok) {
    if (!tok) return;
    try {
      const res = await apiFetch("/api/connections", {}, tok);
      setNetwork(res);
    } catch {}
  }

  useEffect(() => {
    if (!token) return;
    apiFetch("/api/auth/me", {}, token)
      .then((res) => {
        setUser(res.user);
        setViewedUsername(res.user.username);
        refreshNetwork(token);
      })
      .catch(() => {
        localStorage.removeItem("devora_token");
        setToken("");
        setUser(null);
      });
  }, []);

  function handleAuthSuccess(newToken, newUser) {
    localStorage.setItem("devora_token", newToken);
    setToken(newToken);
    setUser(newUser);
    setViewedUsername(newUser.username);
    setTab("home");
    refreshNetwork(newToken);
  }

  async function handleLogout() {
    await apiFetch("/api/auth/logout", { method: "POST" }, token).catch(() => {});
    localStorage.removeItem("devora_token");
    setToken("");
    setUser(null);
  }

  function openProfile(uname) {
    setViewedUsername(uname);
    setTab("profile");
  }

  async function handleBackStack() {
    const res = await apiFetch("/api/nav/back", { method: "POST" }, token).catch(() => null);
    if (res && res.previous_username) {
      setViewedUsername(res.previous_username);
    } else {
      setTab("home");
    }
  }

  if (!token || !user) {
    return <AuthFlow onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="phone-shell">
      {tab === "home" && (
        <HomePage
          currentUser={user}
          token={token}
          network={network}
          onOpenCreatePost={() => setTab("create_post")}
          onOpenProfile={openProfile}
          onOpenRequests={() => {
            setConnectView("requests");
            setTab("connect");
          }}
          onOpenConnections={() => {
            setConnectView("menu");
            setTab("connect");
          }}
        />
      )}

      {tab === "create_post" && (
        <CreatePostPage
          token={token}
          onBack={() => setTab("home")}
          onPosted={() => setTab("home")}
        />
      )}

      {tab === "search" && (
        <SearchPage
          token={token}
          onOpenProfile={openProfile}
          onRefreshNetwork={() => refreshNetwork(token)}
        />
      )}

      {tab === "connect" && (
        <ConnectionsPage
          token={token}
          initialView={connectView}
          network={network}
          onRefreshNetwork={() => refreshNetwork(token)}
          onOpenProfile={openProfile}
        />
      )}

      {tab === "groups" && <GroupsPage token={token} onOpenProfile={openProfile} />}

      {tab === "profile" && (
        <ProfilePage
          username={viewedUsername || user.username}
          currentUser={user}
          token={token}
          network={network}
          onOpenProfile={openProfile}
          onUserUpdated={setUser}
          onBackStack={handleBackStack}
          onLogout={handleLogout}
          onRefreshNetwork={() => refreshNetwork(token)}
        />
      )}

      {tab !== "create_post" && (
        <nav className="bottom-nav">
          <button
            className={`tab-btn ${tab === "home" ? "active" : ""}`}
            onClick={() => setTab("home")}
          >
            <Icon name="home" size={20} />
            <span>Home</span>
          </button>
          <button
            className={`tab-btn ${tab === "search" ? "active" : ""}`}
            onClick={() => setTab("search")}
          >
            <Icon name="search" size={20} />
            <span>Search</span>
          </button>
          <button
            className={`tab-btn ${tab === "connect" ? "active" : ""}`}
            onClick={() => {
              setConnectView("menu");
              setTab("connect");
            }}
          >
            <Icon name="connect" size={20} />
            <span>Connect</span>
          </button>
          <button
            className={`tab-btn ${tab === "groups" ? "active" : ""}`}
            onClick={() => setTab("groups")}
          >
            <Icon name="groups" size={20} />
            <span>Groups</span>
          </button>
          <button
            className={`tab-btn ${tab === "profile" ? "active" : ""}`}
            onClick={() => openProfile(user.username)}
          >
            <Icon name="profile" size={20} />
            <span>Profile</span>
          </button>
        </nav>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
