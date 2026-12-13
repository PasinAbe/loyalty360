import { Component } from "react";
// Stops one broken screen from blanking the whole app.
export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="center"><div className="card" style={{ maxWidth: 420 }}>
        <h3>Something went wrong</h3>
        <p style={{ color: "var(--muted)" }}>Please reload the page. If it keeps happening, tell the team.</p>
        <button className="btn" onClick={() => location.reload()}>Reload</button>
      </div></div>
    );
  }
}
