import { useState } from "react";
import { API_BASE } from "./config";
import { lastLogin, saveAuth, getAuth } from "./auth";

// The spec behind the sign-in card: Cypress in the shape this console actually
// generates for GoodBooks, because the most characteristic artefact in this
// product's world is a generated spec. Decorative only — aria-hidden.
const SPEC = `Cypress.Commands.add('navigatePath', (module, screen) => {
  cy.get('[data-cy="side-menu"]').contains(module).click();
  cy.get(\`[data-cy="\${screen}-menu"]\`).should('be.visible').click();
});

describe('Admin > Activity Type', () => {
  beforeEach(() => {
    cy.login(Cypress.env('userCode'), Cypress.env('password'));
    cy.navigatePath('Admin', 'ActivityType');
  });

  it('creates an internal audit activity type', () => {
    cy.get('[data-cy="btn-bordered"]').click();
    cy.get('[data-cy="Name-PickList"]').clear().type('Internal audit');
    cy.get('[data-cy="save-button"]').click();
    cy.get('.toast--success').should('contain', 'Saved');
    cy.get('.ag-center-cols-viewport')
      .contains('Internal audit')
      .should('be.visible');
  });

  it('rejects a duplicate name', () => {
    cy.get('[data-cy="btn-bordered"]').click();
    cy.get('[data-cy="Name-PickList"]').type('Internal audit');
    cy.get('[data-cy="save-button"]').click();
    cy.get('.validation-message').should('contain', 'already exists');
  });
});

// 142 passed · 2 failed · 0 skipped — 26.56s`;

// Login screen. Same username / password people use for the ERP. The database is always UNISOFTGB5.
// The field is still sent to the backend as `userCode` - only the wording people see changed.
// The backend asks the ERP to check them; this page never talks to the ERP directly.
// All the look of this page is in the STYLES block at the bottom, so index.css does not need to change.
const DATABASE = "UNISOFTGB5";

export default function Login({ onLoggedIn }) {
  const last = lastLogin();
  const [userCode, setUserCode] = useState(last.userCode || "");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!userCode.trim() || !password) {
      setError("Enter your username and password.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userCode: userCode.trim(), database: DATABASE, password }),
      });
      let data = {};
      try { data = await res.json(); } catch { /* not JSON */ }
      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "Login failed. Please try again.");
        setBusy(false);
        return;
      }
      saveAuth(data.token, data.user, data.expiresInHours);
      setPassword("");
      onLoggedIn(getAuth());
    } catch {
      setError("Could not reach the QC server. Check that the backend is running.");
      setBusy(false);
    }
  };

  return (
    <div className="lg-page">
      <style>{STYLES}</style>
      <div className="lg-bg" aria-hidden="true">
        <span className="lg-bg-a" />
        <span className="lg-bg-b" />
        <span className="lg-bg-c" />
      </div>
      <pre className="lg-spec" aria-hidden="true">{SPEC}</pre>

      <form className="lg-card" onSubmit={submit}>
        {/* decorative corner shapes and dots */}
        <span className="lg-deco lg-deco-tl" aria-hidden="true" />

        <div className="lg-inner">
          <div className="lg-logo" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z" />
              <circle cx="12" cy="12" r="3.2" />
              <path d="m14.4 14.4 2.6 2.6" />
            </svg>
          </div>

          <h1 className="lg-title">QC Automation Console</h1>
          <p className="lg-sub">Sign in with your GoodBooks ERP credentials to continue.</p>

          <label className="lg-label" htmlFor="lg-user">Username</label>
          <div className="lg-field">
            <svg className="lg-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
            </svg>
            <input id="lg-user" className="lg-input" value={userCode} autoFocus autoComplete="username"
              placeholder="User Code/Mobile Number/Email Id" onChange={(e) => setUserCode(e.target.value)} />
          </div>

          <label className="lg-label" htmlFor="lg-pass">Password</label>
          <div className="lg-field">
            <svg className="lg-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="10.5" width="16" height="10" rx="2.5" />
              <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
            </svg>
            <input id="lg-pass" className="lg-input" type={showPw ? "text" : "password"} value={password}
              autoComplete="current-password" placeholder="Enter Password"
              onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="lg-eye" onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? "Hide password" : "Show password"} title={showPw ? "Hide password" : "Show password"}>
              {showPw ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 3l18 18" />
                  <path d="M10.6 6.2A9.8 9.8 0 0 1 12 6c5 0 8.5 4 9.5 6a14 14 0 0 1-3.2 3.9M6.4 7.7C4.3 9.1 2.9 11 2.5 12c1 2 4.5 6 9.5 6 1.3 0 2.5-.3 3.6-.7" />
                  <path d="M9.9 10a3 3 0 0 0 4.1 4.1" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.5 12C3.5 10 7 6 12 6s8.5 4 9.5 6c-1 2-4.5 6-9.5 6s-8.5-4-9.5-6z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>

          {error && <div className="lg-error" role="alert">{error}</div>}

          <button className="lg-btn" type="submit" disabled={busy}>
            {busy ? <><span className="lg-spin" aria-hidden="true" />Signing in…</> : "Sign in"}
          </button>

        </div>
      </form>
    </div>
  );
}

const STYLES = `
/* every rule starts with .lg-page so the global input / button rules in index.css cannot override it */

/* Light, on the console's own chassis: the same greys, petrol, type and corner
   radii as every page inside, so signing in and working are one surface. */
.lg-page {
  position: fixed; inset: 0; overflow: auto;
  display: grid; place-items: center; padding: 24px;
  background: #f4f5f9;
  font-family: inherit;
  color: #171a2b;
}

/* The generated spec, full-bleed and barely there. */
.lg-page .lg-spec {
  position: absolute; margin: 0; z-index: 0; pointer-events: none; user-select: none;
  top: 40px; left: 44px; right: 0;
  font-family: "IBM Plex Mono", ui-monospace, monospace;
  font-size: 12.5px; line-height: 1.85; white-space: pre;
  color: #c7cbe0;
}

/* Soft sweeps across the bottom-right, carried over from the old sign-in but
   rebuilt in petrol on the chassis grey. They are kept to that quadrant so the
   spec watermark top-left stays legible, and they sit behind it. */
.lg-page .lg-bg { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }
.lg-page .lg-bg span { position: absolute; display: block; }
/* overhead light */
.lg-page .lg-bg-a {
  inset: 0;
  background: radial-gradient(95% 65% at 50% -8%, rgba(255, 255, 255, .85), rgba(244, 245, 249, 0) 60%);
}
/* the wave: a wide ellipse rolling in from the bottom-right corner */
.lg-page .lg-bg-b {
  width: 108vmax; height: 62vmax; right: -34vmax; bottom: -32vmax;
  border-radius: 50%; transform: rotate(-20deg);
  background: linear-gradient(135deg, rgba(79, 70, 229, .16), rgba(79, 70, 229, .05) 70%);
}
/* a lighter band cutting across it, which is what gives the fold its edge */
.lg-page .lg-bg-c {
  width: 36vmax; height: 150vmax; right: 6%; top: -26vmax;
  transform: rotate(32deg);
  background: linear-gradient(90deg, rgba(255, 255, 255, .55), rgba(255, 255, 255, 0));
}

.lg-page .lg-card {
  position: relative; z-index: 1; box-sizing: border-box; overflow: hidden;
  width: 100%; max-width: 380px; margin: auto;
  background: #ffffff; border-radius: 6px;
  border: 1px solid #e7e9f0;
  box-shadow: 0 14px 38px rgba(20, 24, 45, .12);
}
.lg-page .lg-inner { position: relative; z-index: 1; display: flex; flex-direction: column; padding: 30px 30px 28px; }

/* Standby lamp across the top of the plate. */
.lg-page .lg-deco { position: absolute; display: block; pointer-events: none; }
.lg-page .lg-deco-tl {
  width: 100%; height: 3px; top: 0; left: 0; border-radius: 0; transform: none;
  background: linear-gradient(90deg, #4f46e5 0 92px, #e7e9f0 92px);
}

/* Graphite tile with a light glyph - the same mark the sidebar carries. */
.lg-page .lg-logo {
  width: 40px; height: 40px; border-radius: 4px; margin: 0 auto 18px;
  display: flex; align-items: center; justify-content: center; color: #ffffff;
  background: #171a2b; border: none;
}
.lg-page .lg-title { margin: 0; text-align: center; font-size: 20px; font-weight: 600; color: #171a2b; letter-spacing: -.2px; }
.lg-page .lg-sub { margin: 7px 0 22px; text-align: center; font-size: 13.5px; line-height: 1.5; color: #565c75; }

.lg-page .lg-label {
  display: block; margin-bottom: 6px; font-size: 12.5px; font-weight: 500; color: #565c75;
}
.lg-page .lg-field { position: relative; display: flex; align-items: center; margin-bottom: 15px; }
.lg-page .lg-ico {
  position: absolute; left: 13px; top: 50%; transform: translateY(-50%);
  color: #8a90a6; pointer-events: none; display: block;
}
.lg-page .lg-field .lg-input {
  width: 100%; box-sizing: border-box; height: 44px; padding: 0 42px;
  font-size: 14.5px; font-weight: 400; font-family: inherit; color: #171a2b;
  background: #ffffff; border: 1px solid #d6d9e4; border-radius: 4px; outline: none; box-shadow: none;
  transition: border-color .15s, box-shadow .15s, background .15s;
}
.lg-page .lg-field .lg-input::placeholder { color: #a3a8bb; }
.lg-page .lg-field .lg-input:focus { background: #ffffff; border-color: #4f46e5; box-shadow: 0 0 0 3px rgba(79, 70, 229, .16); }
.lg-page .lg-field:focus-within .lg-ico { color: #4f46e5; }

.lg-page .lg-eye {
  position: absolute; right: 7px; top: 50%; transform: translateY(-50%);
  width: 32px; height: 32px; min-width: 0; padding: 0; margin: 0;
  display: flex; align-items: center; justify-content: center;
  background: transparent; border: none; box-shadow: none; border-radius: 4px;
  color: #8a90a6; cursor: pointer;
}
.lg-page .lg-eye:hover { color: #171a2b; background: rgba(20, 24, 45, .07); border: none; }
.lg-page .lg-eye:active { transform: translateY(-50%); }
.lg-page .lg-eye:focus-visible { outline: 2px solid #4f46e5; outline-offset: 1px; }

.lg-page .lg-error {
  margin: 0 0 14px; padding: 10px 12px; font-size: 13px; line-height: 1.45;
  color: #b42318; background: #fef2f2; border: 1px solid #f7c1bd; border-radius: 4px;
}

/* The one bold thing: --brand, the same petrol as Run and Fetch existing tests. */
.lg-page .lg-btn {
  height: 44px; width: 100%; margin-top: 6px; padding: 0 15px; cursor: pointer;
  display: flex; align-items: center; justify-content: center; gap: 10px;
  font-size: 14.5px; font-weight: 600; font-family: inherit; color: #ffffff;
  background: #4f46e5; border: 1px solid #4f46e5; border-radius: 4px; box-shadow: none;
  transition: background .13s, transform .1s;
}
.lg-page .lg-btn:hover:not(:disabled) { background: #4338ca; border-color: #4338ca; color: #ffffff; }
.lg-page .lg-btn:active:not(:disabled) { transform: translateY(1px); }
.lg-page .lg-btn:disabled { opacity: .5; cursor: default; }
.lg-page .lg-btn:focus-visible { outline: 2px solid #4f46e5; outline-offset: 3px; }
.lg-page .lg-spin {
  width: 15px; height: 15px; border-radius: 50%;
  border: 2.5px solid rgba(255, 255, 255, .32); border-top-color: #ffffff;
  animation: lg-rot .7s linear infinite;
}
@keyframes lg-rot { to { transform: rotate(360deg); } }

@media (prefers-reduced-motion: reduce) {
  .lg-page .lg-spin { animation: none; border-top-color: #ffffff; opacity: .9; }
  .lg-page .lg-btn, .lg-page .lg-field .lg-input { transition: none; }
}

@media (max-width: 760px) { .lg-page .lg-spec { display: none; } }
@media (max-width: 460px) { .lg-page .lg-inner { padding: 26px 20px 24px; } }
`;
