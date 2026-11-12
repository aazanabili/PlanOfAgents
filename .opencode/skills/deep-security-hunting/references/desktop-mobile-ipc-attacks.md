# Desktop, Mobile, WebView Bridge & Local IPC Attack Classes

Use this reference when auditing native or cross-platform clients (**Windows, Linux, Android, Apple iOS/macOS, Tauri, Electron, Flutter, React Native**).

## 1. Deep-Link, Callback, and Intent Attack Classes

- **Custom-Scheme & Deep-Link Ambiguity:** Can another local app or malicious webpage invoke a custom URI scheme (`myapp://...`) or unverified link that mutates state, imports untrusted files, or hijacks OAuth/SSO/payment callbacks?
  - *Required Control:* Bind callbacks to the initiating session/PKCE verifier (`S256`) and prefer OS-verified HTTPS Universal Links (Apple) / App Links (Android).
- **File-Open & Share-Intent Authority Confusion:** Does opening an untrusted file association, drag-and-drop payload, or Android `Intent` trigger automatic execution, path traversal, or privileged writes without user confirmation?

## 2. WebView & Native-Bridge Attack Classes (Tauri, Electron, Mobile WebViews)

- **Navigation-Origin to Bridge Confusion:** Can a remote frame, redirect, popup, or error page access a privileged JavaScript-to-Native bridge (`window.__TAURI__`, Electron `contextBridge`, Android `@JavascriptInterface`, iOS `WKScriptMessageHandler`, Flutter/RN MethodChannel)?
  - *Required Control:* Validate the caller's exact frame and origin **at every bridge invocation time**, not only on initial page load.
- **Over-Broad Native Bridge Capabilities:** Does the bridge expose generic filesystem read/write, shell execution, or raw IPC forwarding to the renderer?
  - *Required Control:* Restrict to narrow, typed, domain-specific commands with Rust/Kotlin/Swift schema validation.

## 3. Local IPC & Privileged Helper Attack Classes

- **IPC Peer-Authentication Gaps:** Do Windows Named Pipes, Unix Domain Sockets (`Linux`/`macOS`), Apple XPC, Android Binder, or loopback servers (`127.0.0.1`) accept connections without verifying OS peer credentials, DACLs (`FILE_PIPE_REJECT_REMOTE_CLIENTS`), socket directory permissions (`0700`), or cryptographic code-signing identity?
- **Privileged Helper as Confused Deputy:** Can a standard-user process trick a privileged service/daemon/updater (`LocalSystem` on Windows, `root`/polkit on Linux, `SMAppService` helper on macOS) into writing to arbitrary paths, loading untrusted DLLs/shared libraries, or executing attacker-controlled scripts?
- **Local File TOCTOU & Double-Fetch:** Does a privileged component check a file path or shared-memory buffer and then re-open or re-read it after a symlink/junction/reparse-point swap or concurrent buffer mutation?
  - *Required Control:* Use race-resistant file descriptors/handles and copy-then-validate shared buffers into private memory before parsing.

## 4. Account Switch, Logout & Device Lifecycle Leakage

- **Post-Logout / Account-Switch Survival:** Do SQLite/SQLCipher databases, IndexedDB caches, Service Workers, background sync queues, push notification tokens, home-screen widgets, or clipboard buffers retain Tenant A's data after switching to Tenant B or logging out?

