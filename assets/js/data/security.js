// Security & IAM Interview Questions Data (110 Curated Problems)
window.INTERVIEW_DATA_SECURITY = [
  {
    "id": "sec-1",
    "title": "OAuth 2.0 Authorization Code Flow with PKCE",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Hard",
    "question": "Explain the OAuth 2.0 Authorization Code Flow with PKCE (RFC 7636). Why is PKCE mandatory for Single Page Apps (SPA) and mobile apps?",
    "answer": "Public clients (SPAs, mobile apps) cannot securely store a `client_secret` (it can be decompiled or inspected in browser memory).\n\nPKCE (Proof Key for Code Exchange) eliminates the client secret:\n1. Client generates a cryptographically random secret string `code_verifier` (43-128 chars).\n2. Computes `code_challenge = BASE64URL(SHA256(code_verifier))` with `code_challenge_method = S256`.\n3. Client sends authorization request with `code_challenge`.\n4. Authorization Server stores `code_challenge` and issues `authorization_code`.\n5. Client exchanges code for tokens, sending `code` AND original `code_verifier` in plain text over TLS.\n6. Authorization Server computes SHA256 of received verifier and compares to stored challenge. If equal, issues tokens.\nMitigates authorization code interception attacks by malicious apps on mobile or rogue browser extensions.",
    "keyPoints": [
      "PKCE eliminates client_secret for public clients (SPAs and mobile apps)",
      "code_challenge is SHA-256 hash of random code_verifier",
      "Server validates verifier against challenge at token endpoint",
      "RFC 7636 is now best practice for ALL OAuth 2.0 clients (confidential and public)"
    ],
    "tags": [
      "OAuth2",
      "PKCE",
      "OIDC",
      "Security",
      "Authentication"
    ]
  },
  {
    "id": "sec-2",
    "title": "OpenID Connect (OIDC) ID Token vs OAuth 2.0 Access Token",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Medium",
    "question": "What is the fundamental difference between an OpenID Connect (OIDC) ID Token and an OAuth 2.0 Access Token? Who is the intended audience for each?",
    "answer": "OAuth 2.0 is an AUTHORIZATION framework; OpenID Connect is an IDENTITY layer on top of OAuth 2.0.\n\n1. ID Token (OIDC):\n- Audience (`aud`): THE CLIENT APPLICATION.\n- Format: Always a signed JWT containing user profile claims (`sub`, `email`, `name`, `auth_time`).\n- Purpose: Proves to the client application that the user authenticated successfully. The client decrypts/verifies it and displays user info.\n- Anti-pattern: NEVER pass an ID token as a Bearer token to API resource servers!\n\n2. Access Token (OAuth 2.0):\n- Audience (`aud`): THE RESOURCE SERVER (API Gateway / Backend Microservices).\n- Format: Opaque string or signed JWT containing scopes and permissions.\n- Purpose: Grants permission to call protected API endpoints on behalf of the user.",
    "keyPoints": [
      "ID token is for the client application to know who logged in",
      "Access token is for the API resource server to authorize API calls",
      "Never send ID tokens to backend resource servers as API credentials",
      "OIDC standardizes user authentication claims (sub, email, profile)"
    ],
    "tags": [
      "OAuth2",
      "OIDC",
      "JWT",
      "IAM",
      "API Security"
    ]
  },
  {
    "id": "sec-3",
    "title": "Refresh Token Rotation and Replay Detection",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Hard",
    "question": "How does Refresh Token Rotation work in Single Page Applications? How does the Authorization Server detect and mitigate token replay attacks?",
    "answer": "Refresh tokens in browser storage (localStorage/sessionStorage) are vulnerable to XSS exfiltration.\n\nRefresh Token Rotation Mechanism:\n1. When client exchanges refresh token `RT1` for new access token, Authorization Server issues a NEW access token AND a NEW refresh token `RT2`.\n2. Server immediately invalidates `RT1`.\n\nReplay Attack Detection:\n- If an attacker stole `RT1` and attempts to use it AFTER the legitimate client already exchanged it for `RT2` (or vice versa), the server detects a REPLAY OF AN ALREADY INVALIDATED TOKEN.\n- Severe Security Response: Server immediately revokes `RT2` and ALL tokens in that entire family/session!\n- Attacker and legitimate user are logged out, forcing re-authentication and neutralizing stolen credentials.",
    "keyPoints": [
      "Every refresh token exchange invalidates the old token and issues a new one",
      "Using an invalidated token triggers replay detection",
      "Replay detection revokes the entire token family immediately",
      "Essential defense for SPAs and mobile applications"
    ],
    "tags": [
      "OAuth2",
      "Refresh Tokens",
      "Token Rotation",
      "Auth0",
      "XSS"
    ]
  },
  {
    "id": "sec-4",
    "title": "JWT Security: alg:none, Key Confusion (RSA vs HMAC), and Signature Verification",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Hard",
    "question": "Detail critical JWT implementation vulnerabilities: the `alg:none` attack, algorithm confusion (RS256 vs HS256), and improper `kid` handling.",
    "answer": "1. `alg:none` Vulnerability:\nAttacker modifies JWT header: `{\"alg\": \"none\"}`, modifies payload (e.g. `\"role\": \"admin\"`), and strips the signature. Vulnerable libraries accept unsigned tokens as valid if not explicitly configured to reject 'none'.\n\n2. Key Confusion Attack (RS256 vs HS256):\n- Normal setup: Authorization Server signs with Private RSA Key; API Server verifies with Public RSA Key (RS256).\n- Attack: Attacker alters header to `{\"alg\": \"HS256\"}` (symmetric HMAC). API server uses the Public RSA Key as the HMAC secret string! Since public key is publicly readable, attacker signs their own forged JWT using the public key as HMAC secret.\n- Defense: Hardcode expected verification algorithm `RS256`; never read algorithm dynamically from untrusted token header.\n\n3. `kid` (Key ID) SQL / Directory Traversal Injection:\nAttacker tampers with `kid` header: `{\"kid\": \"../../../../dev/null\"}`. Server reads empty file as key (HMAC secret becomes empty string `\"\"`). Defense: Whitelist valid key IDs against JWKS.",
    "keyPoints": [
      "Never trust alg header blindly; strictly enforce allowed algorithms on server",
      "Algorithm confusion allows signing arbitrary tokens using public key as HMAC secret",
      "Sanitize kid parameter against path traversal and SQL injection",
      "Validate iss, aud, exp, and nbf claims strictly on every request"
    ],
    "tags": [
      "JWT",
      "Vulnerabilities",
      "Cryptography",
      "OAuth2",
      "OWASP"
    ]
  },
  {
    "id": "sec-5",
    "title": "JWKS (JSON Web Key Set) Architecture and Key Rotation",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Medium",
    "question": "How does JWKS (JSON Web Key Set) work for distributed JWT verification? How should resource servers cache and rotate keys without downtime?",
    "answer": "JWKS Endpoint (e.g. `https://tenant.auth0.com/.well-known/jwks.json`):\nExposes Authorization Server's public keys as a JSON array of RSA/EC keys with metadata: `kty`, `use: 'sig'`, `alg`, `kid`, `n`, `e`.\n\nResource Server Verification Flow:\n1. Incoming JWT contains `kid` in header.\n2. Resource Server looks up `kid` in local in-memory JWKS cache.\n3. If found: verifies signature locally without network round-trip (<1ms).\n4. If `kid` not in cache (Key Rotation event):\n   - Rate-limited fetch to `.well-known/jwks.json` to refresh cache.\n   - If `kid` now present: verify.\n   - If still missing: reject token.\nKey Rotation: Authorization server publishes new key to JWKS days before using it. During transition, signs with new key; old keys remain in JWKS until all existing tokens expire (zero downtime).",
    "keyPoints": [
      "Public keys published at standardized /.well-known/jwks.json endpoint",
      "In-memory caching eliminates remote HTTP calls for JWT validation",
      "Dynamic cache refresh on unknown kid handles key rotation seamlessly",
      "Rate limit JWKS cache refreshes to prevent Denial of Service via fake kid values"
    ],
    "tags": [
      "JWKS",
      "JWT",
      "OAuth2",
      "Auth0",
      "Cryptography"
    ]
  },
  {
    "id": "sec-6",
    "title": "OAuth 2.0 Client Credentials Grant (M2M)",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Medium",
    "question": "Explain the Client Credentials Grant (RFC 6749) for Machine-to-Machine (M2M) communication. How do you secure client secrets in Kubernetes?",
    "answer": "Use Case: Service-to-service communication without user context (e.g., Cron job syncing BigQuery to Postgres, backend microservice calling payment service).\n\nFlow:\n1. Client service sends POST to `/oauth/token` with `grant_type=client_credentials`, `client_id`, `client_secret`, and requested `audience` / `scope`.\n2. Authorization Server validates credentials and returns signed Access Token with requested M2M scopes.\n3. Client caches access token in memory until expiration (avoids requesting token per HTTP call).\n\nSecuring Secrets in Kubernetes:\n- Never store in plaintext Git repos.\n- Use HashiCorp Vault, AWS Secrets Manager, or GCP Secret Manager.\n- In Kubernetes: External Secrets Operator (ESO) synchronizes secrets into K8s Secret objects; mounted as memory-backed files (`tmpfs`) or environment variables.",
    "keyPoints": [
      "Direct server-to-server authentication with no end-user involved",
      "Clients must cache access tokens in memory until near expiration",
      "Store M2M client credentials in enterprise KMS / HashiCorp Vault",
      "Workload Identity / IRSA provides secretless M2M authentication in cloud environments"
    ],
    "tags": [
      "OAuth2",
      "M2M",
      "Kubernetes",
      "Vault",
      "Cloud Security"
    ]
  },
  {
    "id": "sec-7",
    "title": "State and Nonce Parameters in OAuth 2.0 / OIDC",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Medium",
    "question": "How do the `state` parameter in OAuth 2.0 and the `nonce` parameter in OIDC prevent Cross-Site Request Forgery (CSRF) and Token Replay attacks?",
    "answer": "1. `state` Parameter (OAuth 2.0 - CSRF Protection):\n- Client generates random cryptographically strong string, stores in secure cookie/session, and passes `state` in authorization URL.\n- Identity Provider echoes `state` back in redirect URL callback.\n- Client verifies callback `state` matches stored `state`.\n- Attack Mitigated: Prevents login CSRF (attacker tricking victim into linking victim's account to attacker's social profile).\n\n2. `nonce` Parameter (OIDC - Replay Protection):\n- Client generates random string, stores in session, passes `nonce` in auth request.\n- IdP embeds `nonce` claim INSIDE the signed ID Token payload.\n- Client verifies ID Token `nonce` matches session `nonce`.\n- Attack Mitigated: Prevents an attacker from intercepting a legitimate user's ID token and replaying it against the client to impersonate them.",
    "keyPoints": [
      "state parameter binds authorization request to user session preventing CSRF",
      "IdP echoes state parameter untouched in callback query params",
      "nonce is cryptographically bound inside the signed ID token payload",
      "Verifying nonce prevents token replay impersonation"
    ],
    "tags": [
      "OAuth2",
      "OIDC",
      "CSRF",
      "Security",
      "Tokens"
    ]
  },
  {
    "id": "sec-8",
    "title": "DPoP (Demonstrating Proof-of-Possession - RFC 9449)",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Hard",
    "question": "What is DPoP (Demonstrating Proof-of-Possession)? How does it convert Bearer tokens into Sender-Constrained tokens to prevent token theft abuse?",
    "answer": "The Problem with Bearer Tokens:\nBearer tokens are like cash: whoever holds the token can use it. If an attacker intercepts a Bearer access token via network sniffing, log leak, or SSRF, they have full API access.\n\nDPoP Solution (RFC 9449):\n1. Client generates ephemeral asymmetric key pair (e.g. Ed25519 or ES256) in memory.\n2. When calling API, client creates a signed DPoP Proof JWT with its private key containing HTTP method, URL, timestamp, and unique `jti`.\n3. Access token is cryptographically bound to the public key thumbprint (`jkt` claim).\n4. Resource Server verifies:\n   - Access token matches DPoP public key thumbprint.\n   - DPoP proof signature is valid for that public key.\n   - HTTP method and URL match actual request.\n5. Stolen Token Defense: Even if an attacker steals the access token, they CANNOT use it without the client's private key!",
    "keyPoints": [
      "Converts Bearer tokens to Sender-Constrained tokens",
      "Cryptographically binds access tokens to client ephemeral key pair",
      "DPoP proof JWT validates HTTP method and URL preventing relay attacks",
      "Defeats token theft via API log leakage and SSRF"
    ],
    "tags": [
      "DPoP",
      "OAuth2",
      "Cryptography",
      "API Security",
      "Tokens"
    ]
  },
  {
    "id": "sec-9",
    "title": "Token Exchange (RFC 8693) for Microservices Delegation",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Hard",
    "question": "How does OAuth 2.0 Token Exchange (RFC 8693) solve service-to-service impersonation and delegation chains across microservices?",
    "answer": "Problem: User calls Service A with Access Token. Service A needs to call downstream Service B and Service C on user's behalf. If Service A passes the user's original token, Service B has full access to ALL user scopes (violates least privilege and enables malicious downstream services).\n\nRFC 8693 Token Exchange Flow:\n1. Service A sends POST to `/oauth/token` with:\n   - `grant_type = urn:ietf:params:oauth:grant-type:token-exchange`\n   - `subject_token = User's original token`\n   - `audience = Service B`\n   - `scope = specific_read_scope`\n2. Authorization Server issues a NEW tailored token for Service B where:\n   - `sub` = User ID (delegation preserved)\n   - `act` (actor claim) = Service A\n   - `aud` = Service B only\n   - Scopes strictly down-scoped for Service B.",
    "keyPoints": [
      "Down-scopes permissions as requests travel across microservice chains",
      "Actor claim (act) tracks delegation audit trail (Service A acting for User)",
      "Prevents downstream microservices from impersonating user broadly",
      "Audience restriction prevents token reuse on unintended services"
    ],
    "tags": [
      "OAuth2",
      "Token Exchange",
      "Microservices",
      "Zero Trust",
      "IAM"
    ]
  },
  {
    "id": "sec-10",
    "title": "Backchannel Logout vs Frontchannel Logout (OIDC)",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Medium",
    "question": "How do OIDC Backchannel Logout and Frontchannel Logout notify Relying Parties (RPs) when a user logs out of a central Identity Provider?",
    "answer": "1. Frontchannel Logout (Browser-based):\n- User logs out of IdP.\n- IdP loads a page containing hidden `<iframe>` tags pointing to each registered RP's logout endpoint.\n- Browser executes logout requests carrying RP session cookies.\n- Fragile: Blocked by modern browser third-party cookie restrictions (Safari ITP, Chrome Privacy Sandbox) and ad-blockers.\n\n2. Backchannel Logout (Server-to-Server - Production Standard):\n- User logs out of IdP.\n- IdP directly sends an HTTP POST `logout_token` (signed JWT) directly to each RP's registered backchannel logout URL.\n- RP verifies signature, extracts `sub` and `sid` (session ID), and terminates user session in its backend store (Redis/DB).\n- Robust, reliable, and completely unaffected by browser cookie policies.",
    "keyPoints": [
      "Frontchannel logout uses hidden browser iframes; fragile under modern cookie restrictions",
      "Backchannel logout uses reliable server-to-server HTTP POST requests",
      "logout_token is a signed JWT containing sub and session ID (sid)",
      "RP terminates session in server-side session store immediately"
    ],
    "tags": [
      "OIDC",
      "Logout",
      "Session Management",
      "Auth0",
      "Security"
    ]
  },
  {
    "id": "sec-11",
    "title": "Auth0 Architecture: Custom Actions, Rules, and Hooks",
    "category": "Identity Providers",
    "difficulty": "Medium",
    "question": "Explain Auth0 extensibility using Actions (Node.js runtime). How do you implement custom claims injection, breached password blocking, and dynamic role assignment?",
    "answer": "Auth0 Actions Architecture:\nServerless Node.js functions triggered at specific points in identity lifecycle: Post-Login, Pre-User-Registration, Post-Change-Password, Custom-Credentials-Exchange.\n\nKey Use Cases:\n1. Custom Claims Injection: In `onExecutePostLogin`, inject namespaced custom claims (`api.idToken.setCustomClaim('https://api.example.com/roles', user.app_metadata.roles)`).\n2. Breached Password Detection: Query HaveIBeenPwned API during registration; block compromised credentials (`api.access.deny('Password compromised in public breach')`).\n3. Disposable Email Blocking: Query domain against disposable email blacklist; reject fraud registrations.\n4. MFA Step-Up Trigger: `if (event.request.geoip.countryCode !== user.app_metadata.homeCountry) api.multifactor.enable('any');`.",
    "keyPoints": [
      "Actions execute in isolated serverless Node.js runtimes during auth pipeline",
      "Custom claims must use namespaced URIs to prevent collision",
      "Post-login triggers evaluate risk signals and enforce step-up MFA",
      "Pre-registration actions block disposable emails and breached passwords"
    ],
    "tags": [
      "Auth0",
      "Identity Providers",
      "IAM",
      "Actions",
      "Serverless"
    ]
  },
  {
    "id": "sec-12",
    "title": "Enterprise Federation: SAML 2.0 vs OIDC",
    "category": "Identity Providers",
    "difficulty": "Medium",
    "question": "Compare SAML 2.0 and OpenID Connect (OIDC) for enterprise B2B single sign-on (SSO). Detail XML vs JSON, message flows, and Okta/Azure AD integration.",
    "answer": "SAML 2.0 (Security Assertion Markup Language):\n- XML-based protocol created in 2005. Standard for legacy enterprise IdPs (ADFS, Ping, Okta).\n- Flow: SP-initiated or IdP-initiated. SAML Response with signed XML Assertion posted via HTTP POST binding through browser form submit.\n- Drawbacks: Heavy XML payloads, complex XML digital signatures (XMLDSig vulnerabilities, XXE), poor native mobile support.\n\nOIDC (OpenID Connect):\n- Modern standard built on OAuth 2.0 + JSON / REST / JWT.\n- Flow: Authorization Code Flow with PKCE.\n- Benefits: Lightweight JSON, native mobile/SPA support, standardized discovery endpoint (`/.well-known/openid-configuration`).\n\nEnterprise Pattern: Auth0 / Keycloak acts as Federation Broker: translates SAML 2.0 from customer Azure AD into modern OIDC JWTs for internal microservices.",
    "keyPoints": [
      "SAML 2.0 uses XML assertions and HTTP POST bindings through browser",
      "OIDC uses modern JSON Web Tokens and RESTful endpoints",
      "XML signatures in SAML are historically prone to XXE and canonicalization attacks",
      "Modern IAM platforms broker SAML enterprise connections into OIDC JWTs"
    ],
    "tags": [
      "SAML",
      "OIDC",
      "SSO",
      "Azure AD",
      "Okta",
      "Enterprise"
    ]
  },
  {
    "id": "sec-13",
    "title": "SCIM (System for Cross-domain Identity Management)",
    "category": "Identity Providers",
    "difficulty": "Medium",
    "question": "What is SCIM 2.0? How does automated user provisioning and deprovisioning work between enterprise IdPs (Okta/Azure AD) and SaaS applications?",
    "answer": "Problem without SCIM: When an employee is fired, disabling them in Okta stops SSO login, but their local user account, API keys, and background sessions inside 50 distinct SaaS apps remain active.\n\nSCIM 2.0 Solution (RFC 7643 / 7644):\nRESTful JSON protocol for managing user identity lifecycle:\n- Endpoints: `/Users`, `/Groups`.\n- Provisioning: When employee joins, Okta sends `POST /Users` to SaaS application.\n- Attribute Sync: When department changes, Okta sends `PATCH /Users/{id}`.\n- Instant Deprovisioning: When employee leaves, Okta sends `DELETE /Users/{id}` or `PATCH {active: false}`. SaaS app instantly revokes all tokens, kills sessions, and deactivates access.",
    "keyPoints": [
      "SCIM 2.0 automates user provisioning, profile updates, and deprovisioning",
      "Solves zombie accounts remaining active after employee termination",
      "Standard REST/JSON schema (/Users, /Groups) supported by Okta and Azure AD",
      "Crucial requirement for enterprise SaaS compliance (SOC 2, ISO 27001)"
    ],
    "tags": [
      "SCIM",
      "Provisioning",
      "Okta",
      "Enterprise",
      "IAM"
    ]
  },
  {
    "id": "sec-14",
    "title": "FIDO2, WebAuthn, and Passkeys: Phishing-Resistant Authentication",
    "category": "Identity Providers",
    "difficulty": "Hard",
    "question": "How do Passkeys (FIDO2 / WebAuthn) work under the hood? Explain why public-key cryptography and domain origin binding eliminate phishing attacks.",
    "answer": "Why Passkeys are Immune to Phishing:\nTraditional passwords, SMS codes, and even TOTP authenticator codes can be stolen by reverse-proxy phishing kits (e.g. Evilginx) that proxy victim to real login page.\n\nWebAuthn Architecture:\n1. Registration:\n- Authenticator (TouchID, FaceID, YubiKey) generates asymmetric key pair `(PubKey, PrivKey)`.\n- Private key NEVER leaves hardware secure enclave (TPM / Secure Enclave).\n- Public key registered with server.\n\n2. Authentication Flow:\n- Server sends random challenge.\n- Browser passes challenge + Domain Origin (`https://login.example.com`) to Authenticator.\n- Authenticator signs challenge ONLY IF the origin matches the domain the key was created for.\n- Attacker on fake domain `https://login-example-phishing.com`: Authenticator signs for phishing domain; real server rejects signature because origin mismatch is cryptographically signed!",
    "keyPoints": [
      "Private key never leaves the device hardware secure enclave",
      "Browser cryptographically binds the origin domain into the signed assertion",
      "Completely neutralizes adversary-in-the-middle (Evilginx) phishing attacks",
      "Standardized by FIDO Alliance and W3C WebAuthn"
    ],
    "tags": [
      "Passkeys",
      "WebAuthn",
      "FIDO2",
      "Phishing",
      "Cryptography"
    ]
  },
  {
    "id": "sec-15",
    "title": "Multi-Factor Authentication (MFA): TOTP vs SMS vs Push vs WebAuthn",
    "category": "Identity Providers",
    "difficulty": "Medium",
    "question": "Rank MFA methods from weakest to strongest. Detail SIM Swapping attacks, MFA Fatigue (Push bombing), and TOTP shared secret storage.",
    "answer": "Ranking (Weakest to Strongest):\n1. SMS / Voice MFA (Weakest):\n- Highly vulnerable to SIM Swapping (bribing/tricking telecom carrier to reassign phone number) and SS7 telecom interception. NIST deprecated SMS for high-security.\n2. Push Notifications (Medium):\n- Vulnerable to MFA Fatigue / Push Bombing (attacker floods victim with 100 push alerts at 3 AM until victim clicks 'Approve'). Mitigated by Number Matching.\n3. TOTP (Time-Based One-Time Password - RFC 6238):\n- HMAC-SHA1 of shared secret + 30-second time step. Strong, but vulnerable to real-time reverse-proxy phishing kits.\n4. FIDO2 / WebAuthn / Passkeys (Strongest):\n- Hardware-backed public key cryptography bound to domain origin. Phishing resistant.",
    "keyPoints": [
      "SMS is vulnerable to SIM swapping and SS7 mobile network exploits",
      "Push notifications require number matching to mitigate MFA fatigue attacks",
      "TOTP generates 6-digit codes every 30 seconds via HMAC-SHA1",
      "FIDO2 / WebAuthn is the only phishing-resistant MFA standard"
    ],
    "tags": [
      "MFA",
      "TOTP",
      "WebAuthn",
      "Security",
      "SIM Swap"
    ]
  },
  {
    "id": "sec-16",
    "title": "Adaptive / Risk-Based Authentication",
    "category": "Identity Providers",
    "difficulty": "Medium",
    "question": "How does Adaptive Authentication evaluate risk signals to trigger step-up challenges? Explain Impossible Travel and Device Fingerprinting.",
    "answer": "Risk Assessment Engine evaluates signals in real time during login:\n1. Impossible Travel (Velocity Check): User logs in from Berlin at 10:00 AM, then from Tokyo at 10:30 AM. Physical travel is impossible -> high risk trigger.\n2. IP Reputation & Geolocation: Known Tor exit nodes, datacenter proxy IPs (AWS/DigitalOcean), or high-fraud regions.\n3. Device Fingerprinting: Canvas fingerprint, WebGL, user-agent, screen resolution, browser headers hash.\n4. Behavioral Biometrics: Keystroke dynamics, typing rhythm.\nAction Policy:\n- Low Risk: Silent login with passkey/password.\n- Medium Risk: Step-up challenge (require WebAuthn / TOTP).\n- High Risk: Block login immediately and send security alert email.",
    "keyPoints": [
      "Impossible travel evaluates time-distance velocity between consecutive logins",
      "Proxy and Tor exit node detection filters automated bot networks",
      "Risk scoring dynamically prompts for step-up MFA only when anomalies appear",
      "Balances user login friction with fraud prevention"
    ],
    "tags": [
      "Adaptive Auth",
      "Fraud Detection",
      "Auth0",
      "Risk Scoring",
      "IAM"
    ]
  },
  {
    "id": "sec-17",
    "title": "RBAC vs ABAC vs ReBAC (Google Zanzibar)",
    "category": "Access Control",
    "difficulty": "Hard",
    "question": "Compare RBAC (Role-Based), ABAC (Attribute-Based), and ReBAC (Relationship-Based Access Control / Google Zanzibar). When does RBAC fail in modern platforms?",
    "answer": "1. RBAC (Role-Based Access Control):\n- Permissions assigned to roles (Admin, Editor, Viewer); roles assigned to users.\n- Failure Mode (Role Explosion): Enterprise needs 'Editor in Germany for Brand A on Mondays'. RBAC requires creating hundreds of combinatorial roles (`Editor_DE_BrandA`, `Editor_FR_BrandB`), making management unmaintainable.\n\n2. ABAC (Attribute-Based Access Control - XACML / OPA):\n- Dynamic policy evaluating attributes of Subject (department, clearance), Resource (classification, owner), Action (read, export), and Environment (time, IP, location).\n- Policy: `allow IF user.brand == resource.brand AND user.location == 'DE' AND time.hour BETWEEN 9 AND 17`.\n\n3. ReBAC (Relationship-Based Access Control - Google Zanzibar):\n- Authorization modeled as a directed graph of relationships between objects and users (`user:alice` is `member` of `group:security_leads`, which has `editor` relation to `document:system_spec`).\n- Evaluated via graph reachability algorithms.",
    "keyPoints": [
      "RBAC leads to combinatorial role explosion in complex multi-tenant domains",
      "ABAC evaluates dynamic attributes of subject, resource, action, and environment",
      "ReBAC models permissions as relationship graph tuples (Google Zanzibar)",
      "Open Policy Agent (OPA) is the de-facto standard implementation for ABAC"
    ],
    "tags": [
      "RBAC",
      "ABAC",
      "ReBAC",
      "Zanzibar",
      "Authorization",
      "OPA"
    ]
  },
  {
    "id": "sec-18",
    "title": "PEP (Policy Enforcement Point) vs PDP (Policy Decision Point)",
    "category": "Access Control",
    "difficulty": "Medium",
    "question": "Explain the XACML authorization architecture: PEP, PDP, PAP, and PIP. How do you implement this in a microservice API Gateway?",
    "answer": "Architectural Roles:\n1. PEP (Policy Enforcement Point):\n- Intercepts incoming user request (e.g. Envoy Proxy / API Gateway).\n- Extracts context (user JWT, target URL, HTTP method, client IP).\n- Queries PDP: 'Can user X perform action Y on resource Z?'. Enforces allow/deny decision.\n\n2. PDP (Policy Decision Point):\n- The brain (e.g. Open Policy Agent - OPA).\n- Evaluates policy against request data and attributes. Returns boolean `allow: true/false`.\n\n3. PIP (Policy Information Point):\n- Data source supplying extra attributes (e.g. Redis cache holding user department or vehicle fleet status).\n\n4. PAP (Policy Administration Point):\n- Where security policies are authored, versioned in Git, and deployed (GitOps for policies).",
    "keyPoints": [
      "Decouples authorization logic from application business code",
      "PEP intercepts requests at the gateway; PDP evaluates policy rules",
      "PIP supplies external context and runtime attributes",
      "Enables central auditing and instant policy changes without redeploying microservices"
    ],
    "tags": [
      "PEP",
      "PDP",
      "OPA",
      "Architecture",
      "Authorization"
    ]
  },
  {
    "id": "sec-19",
    "title": "Open Policy Agent (OPA) and Rego Policy Language",
    "category": "Access Control",
    "difficulty": "Medium",
    "question": "How does Open Policy Agent (OPA) unify policy enforcement across Kubernetes, API Gateways, and microservices? Write a conceptual Rego rule.",
    "answer": "Open Policy Agent (OPA):\nOpen-source general-purpose policy engine. Treats policy as code using declarative language Rego.\n\nRego Policy Example:\n```rego\npackage httpapi.authz\ndefault allow = false\n\n# Allow if user has admin role\nallow {\n    input.user.roles[_] == \"admin\"\n}\n\n# Allow if user belongs to same company brand as EV charging station\nallow {\n    input.method == \"POST\"\n    input.path = [\"stations\", station_id, \"start-charging\"]\n    station := data.stations[station_id]\n    input.user.brand == station.brand\n}\n```\nDeployments: Run as a local sidecar container alongside microservices with in-memory policy evaluation (<1ms latency).",
    "keyPoints": [
      "Declarative policy-as-code evaluated in memory with sub-millisecond latency",
      "Decouples compliance and access rules from service application code",
      "Unifies API authorization, Kubernetes admission control, and Terraform checks",
      "Rego evaluates rules against input document and cached external data"
    ],
    "tags": [
      "OPA",
      "Rego",
      "Authorization",
      "Kubernetes",
      "Policy as Code"
    ]
  },
  {
    "id": "sec-20",
    "title": "BOLA (Broken Object Level Authorization / IDOR)",
    "category": "Access Control",
    "difficulty": "Hard",
    "question": "What is BOLA (Broken Object Level Authorization / IDOR), ranked #1 in OWASP API Security? How do you prevent it at architectural scale?",
    "answer": "What is BOLA / IDOR:\nOccurs when an API endpoint accepts an object ID directly from user input (`GET /api/v1/invoices/98432`) and retrieves the record without verifying that the authenticated user actually OWNS or has permission to access that specific object!\nAttacker simply increments the ID (`98433`, `98434`) to download all invoices across the entire system.\n\nArchitectural Prevention:\n1. Server-Side Ownership Validation in Data Layer:\n`SELECT * FROM invoices WHERE id = :invoice_id AND tenant_id = :authenticated_user_tenant_id;`\n2. ABAC Policy Enforcement: PDP verifies user tenant matches resource tenant before returning data.\n3. Unguessable IDs: Use UUIDv4 or encrypted obfuscated IDs instead of sequential auto-incrementing integers (mitigates bulk enumeration, but does NOT replace authorization checks).",
    "keyPoints": [
      "Ranked #1 vulnerability in OWASP API Security Top 10",
      "Missing ownership verification allows unauthorized record scraping",
      "Always scope database queries with authenticated tenant/user IDs",
      "Never rely solely on UUID obscurity without server-side permission checks"
    ],
    "tags": [
      "BOLA",
      "IDOR",
      "OWASP",
      "API Security",
      "Authorization"
    ]
  },
  {
    "id": "sec-21",
    "title": "Breached Password Detection using k-Anonymity",
    "category": "Account Security",
    "difficulty": "Hard",
    "question": "How does Breached Password Detection work using k-Anonymity (Troy Hunt's HaveIBeenPwned API)? How do you protect user password privacy while checking against billions of compromised passwords?",
    "answer": "Problem: Checking if a user's password is in a breach database without revealing the user's password to the third-party API service.\n\nk-Anonymity Hashing Protocol:\n1. Client/Server hashes password with SHA-1: e.g. `SHA1('password123') = CBFDAC6008F9CAB4083784CBD1874F76618D2A97`.\n2. Extract first 5 characters (Prefix): `CBFDA`.\n3. Send ONLY the 5-character prefix to HaveIBeenPwned API: `GET https://api.pwnedpasswords.com/range/CBFDA`.\n4. API returns list of ~500 hash suffixes that share that prefix along with their breach count:\n   `C6008F9CAB4083784CBD1874F76618D2A97: 124508`\n5. Local server searches the returned list for its remaining 35-character suffix.\n6. Privacy Guarantee: The third party NEVER learns the user's password or full hash! They only see a 5-char prefix shared by thousands of different passwords.",
    "keyPoints": [
      "k-Anonymity checks breached passwords without exposing user password or full hash",
      "Sends only first 5 chars of SHA-1 hash to remote API",
      "Remote API returns matching suffixes; local server performs match search",
      "Production-standard control to block compromised passwords at signup without leaking credentials"
    ],
    "tags": [
      "Passkeys",
      "Breached Passwords",
      "k-Anonymity",
      "Cryptography",
      "Account Security"
    ]
  },
  {
    "id": "sec-22",
    "title": "Disposable and Temporary Email Sign-Up Blocking",
    "category": "Account Security",
    "difficulty": "Medium",
    "question": "Why do fraudsters use disposable email domains? How do you architect a high-throughput disposable email detection service for millions of sign-ups?",
    "answer": "Why Fraudsters Use Disposable Emails:\nServices like Mailinator, 10MinuteMail, and GuerrillaMail generate throwaway inboxes. Attackers use them to abuse free trials, claim promotional credits, create bot accounts, and bypass email verification.\n\nArchitecture for High-Scale Detection:\n1. In-Memory Bloom Filter / Radix Tree: Store ~50,000 known disposable domains in Redis / local memory for sub-millisecond lookup during registration.\n2. MX Record Inspection: Many new throwaway domains share MX mail exchanger servers (e.g. `mail.mailinator.com`). Resolve MX record on cache miss; block domain if MX matches known provider.\n3. Threat Intelligence Feed: Background cron updates blacklist hourly from open-source lists and commercial feeds.\n4. Rejection Policy: Return HTTP 400 'Please use a valid permanent email address' before creating Auth0 or database records.",
    "keyPoints": [
      "Stops promo abuse, fake accounts, and credential stuffing registration bots",
      "In-memory Bloom filter provides sub-millisecond domain checks at high scale",
      "MX record inspection catches newly registered disposable domains sharing mail servers",
      "Cuts fraudulent user registration and database bloat by over 80%"
    ],
    "tags": [
      "Disposable Email",
      "Fraud Prevention",
      "Auth0",
      "Account Security"
    ]
  },
  {
    "id": "sec-23",
    "title": "Credential Stuffing Attacks vs Brute Force: Detection and Defense",
    "category": "Account Security",
    "difficulty": "Medium",
    "question": "What is the difference between Brute Force and Credential Stuffing? How do distributed botnets bypass simple IP rate limiters?",
    "answer": "Brute Force:\nAttacking a SINGLE account by trying thousands of passwords sequentially. Easily stopped by account lockout after 5 failed attempts or IP rate limiting.\n\nCredential Stuffing:\nAutomated attack using billions of username/password pairs leaked from other websites. Since users reuse passwords, attackers spray credentials across millions of different accounts.\nDistributed Botnets: Attackers rotate through 100,000 residential proxy IP addresses, testing only 1 or 2 accounts per IP per hour. Traditional IP-based rate limiting fails completely!\n\nDefense Architecture:\n1. Breached Password Screening (HaveIBeenPwned).\n2. Device Fingerprinting and Behavioral Analysis.\n3. Progressive Delays & Proof of Work (PoW) computational puzzles.\n4. WAF Bot Management (Cloudflare Bot Management / AWS WAF Bot Control).\n5. Mandatory MFA on new device / anomalous IP detection.",
    "keyPoints": [
      "Credential stuffing tests leaked credentials across many different accounts",
      "Residential proxy botnets easily bypass simple IP-based rate limiters",
      "Defense requires behavioral scoring, device fingerprinting, and WAF bot management",
      "Mandatory MFA and breached password detection eliminate attack profitability"
    ],
    "tags": [
      "Credential Stuffing",
      "Bot Detection",
      "WAF",
      "Account Security"
    ]
  },
  {
    "id": "sec-24",
    "title": "Session Hijacking, Session Fixation, and Token Invalidation",
    "category": "Account Security",
    "difficulty": "Medium",
    "question": "How do Session Hijacking and Session Fixation attacks occur? How do you implement global session invalidation across distributed microservices?",
    "answer": "Session Fixation:\nAttacker sets a known session ID in victim's browser (via link or XSS) before login. When victim authenticates, app fails to change session ID, allowing attacker to use the known session.\nDefense: Always regenerate session ID upon successful authentication.\n\nSession Hijacking:\nAttacker steals valid session token via XSS, packet sniffing, or malware.\nDefense: `HttpOnly`, `Secure`, and `SameSite=Strict` cookie flags; TLS encryption.\n\nGlobal Session Invalidation across Distributed Microservices:\nProblem: JWTs are stateless and self-contained; if user clicks 'Log out of all devices' or changes password, existing valid JWTs still work until expiration!\nArchitecture:\n- Store a `token_version` (or `last_password_reset_timestamp`) in the user record in Redis/DB.\n- Embed `token_version` in JWT claims.\n- When user resets password, increment `token_version` in Redis.\n- API Gateway checks JWT `token_version` against Redis cache: if token version is older, reject immediately.",
    "keyPoints": [
      "Always regenerate session ID upon user authentication to prevent fixation",
      "HttpOnly cookies prevent JavaScript access protecting tokens from XSS",
      "Stateless JWT revocation requires token version checking via in-memory Redis cache",
      "Logout of all devices increments user token version invalidating all active JWTs"
    ],
    "tags": [
      "Session Management",
      "JWT",
      "Security",
      "XSS"
    ]
  },
  {
    "id": "sec-25",
    "title": "Server-Side Request Forgery (SSRF) and Cloud Metadata Protection (IMDSv2)",
    "category": "Web & API Security",
    "difficulty": "Hard",
    "question": "Explain Server-Side Request Forgery (SSRF). How did the Capital One breach occur, and how does AWS IMDSv2 mitigate metadata theft?",
    "answer": "What is SSRF:\nAttacker tricks a backend server into making HTTP requests to internal, non-public network destinations (e.g. `http://localhost:8080/admin` or cloud metadata services).\n\nThe Capital One Breach:\nWAF misconfiguration allowed SSRF. Attacker instructed server to fetch `http://169.254.169.254/latest/meta-data/iam/security-credentials/`, stealing the EC2 instance's IAM role temporary credentials and downloading 100M customer records from S3!\n\nAWS IMDSv2 Defense (Session-Oriented):\nIMDSv1 allowed simple GET requests. IMDSv2 requires two steps:\n1. `PUT /latest/api/token` with header `X-aws-ec2-metadata-token-ttl-seconds: 21600` to get session token.\n2. Subsequent GET requests must include token in header.\n3. Network Hop Limit: Token request packets have IP TTL (Time To Live) set to 1, preventing external reverse proxies from forwarding metadata requests!",
    "keyPoints": [
      "SSRF forces backend servers to query internal network endpoints",
      "Cloud metadata IP 169.254.169.254 holds temporary IAM credentials",
      "IMDSv2 requires PUT request with header and enforces hop limits",
      "Validate and whitelist outbound URLs using strict IP address checking"
    ],
    "tags": [
      "SSRF",
      "AWS",
      "IMDSv2",
      "Cloud Security",
      "OWASP"
    ]
  },
  {
    "id": "sec-26",
    "title": "Cross-Site Scripting (XSS) and Content Security Policy (CSP)",
    "category": "Web & API Security",
    "difficulty": "Medium",
    "question": "Compare Stored, Reflected, and DOM-based XSS. How does a strict Content Security Policy (CSP) with nonces eliminate script injection?",
    "answer": "XSS Types:\n1. Stored XSS: Malicious payload permanently saved in database (e.g. comment field); served to every visitor.\n2. Reflected XSS: Payload reflected off web server in error message or search query parameter (`?q=<script>...`).\n3. DOM-based XSS: Vulnerability in client-side JS directly executing untrusted data (`document.write(location.hash)`).\n\nContent Security Policy (CSP):\nHTTP header instructing browser which script sources are permitted.\nStrict CSP with Nonce:\n`Content-Security-Policy: script-src 'nonce-rAnd0m123' 'strict-dynamic'; object-src 'none'; base-uri 'none';`\nBrowser ONLY executes `<script nonce=\"rAnd0m123\">` containing the cryptographically random, per-request nonce generated by the server. Any attacker-injected script lacks the nonce and is blocked by the browser engine!",
    "keyPoints": [
      "Stored XSS persists in database; Reflected reflects in immediate response; DOM executes client-side",
      "HttpOnly cookie flags prevent JavaScript from stealing session cookies via XSS",
      "Strict CSP with cryptographic nonces blocks unauthorized inline scripts",
      "Context-aware HTML output encoding neutralizes injected tags"
    ],
    "tags": [
      "XSS",
      "CSP",
      "Web Security",
      "OWASP"
    ]
  },
  {
    "id": "sec-27",
    "title": "Cross-Site Request Forgery (CSRF) & SameSite Cookie Protection",
    "category": "Web & API Security",
    "difficulty": "Medium",
    "question": "How do CSRF attacks work? Contrast Anti-CSRF Synchronizer Tokens with modern SameSite Cookie flags (Strict, Lax, None).",
    "answer": "CSRF Attack:\nVictim is logged into `bank.com` with active session cookie. Victim visits malicious site `evil.com`. `evil.com` executes `<form action=\"https://bank.com/transfer\" method=\"POST\"><input name=\"amount\" value=\"10000\"/></form>`. Browser automatically attaches `bank.com` cookies, executing unauthorized transfer.\n\nMitigations:\n1. `SameSite` Cookie Attribute (Modern Standard):\n- `SameSite=Strict`: Cookie NEVER sent on cross-site requests. Maximum security, but clicking link from external email won't keep user logged in.\n- `SameSite=Lax` (Browser Default): Cookie sent on top-level GET navigations (clicking link), but NOT on cross-site POST, PUT, or DELETE!\n- `SameSite=None`: Cookie sent cross-site; requires `Secure` flag.\n2. Anti-CSRF Synchronizer Tokens: Unique cryptographically random token per session; verified in hidden POST form field or custom header (`X-CSRF-Token`).",
    "keyPoints": [
      "CSRF abuses browser automatic cookie transmission on cross-origin requests",
      "SameSite=Lax blocks cross-origin POST, PUT, and DELETE requests by default",
      "SameSite=Strict blocks cookies on all cross-origin requests including links",
      "Custom headers (X-CSRF-Token) prevent CSRF because browsers block cross-origin custom headers without CORS"
    ],
    "tags": [
      "CSRF",
      "Cookies",
      "SameSite",
      "Web Security",
      "OWASP"
    ]
  },
  {
    "id": "sec-28",
    "title": "CORS (Cross-Origin Resource Sharing) Misconfigurations",
    "category": "Web & API Security",
    "difficulty": "Medium",
    "question": "Explain the mechanics of CORS preflight OPTIONS requests. Detail dangerous misconfigurations: `Access-Control-Allow-Origin: *` with credentials, and Origin reflection.",
    "answer": "CORS Mechanics:\nSecurity policy implemented by BROWSERS to restrict web apps running at one origin from querying APIs at another origin.\nPreflight: For non-simple requests (JSON POST, custom headers, PUT, DELETE), browser sends `OPTIONS` preflight request with `Origin` and `Access-Control-Request-Method` headers. Server replies with allowed origins and methods.\n\nDangerous Misconfigurations:\n1. Reflecting `Origin` Header: Server naively copies incoming `Origin: https://evil.com` into `Access-Control-Allow-Origin: https://evil.com` AND sets `Access-Control-Allow-Credentials: true`. Allows any website to read sensitive user API responses!\n2. Wildcard with Credentials: Browsers explicitly reject `Access-Control-Allow-Origin: *` combined with `Allow-Credentials: true`.\n3. Regex Bypass: Regex like `api.example.com` matches `api.example.com.evil.com` without proper dot escaping.",
    "keyPoints": [
      "CORS is enforced by the browser, not the server",
      "Preflight OPTIONS request checks permissions before sending actual payload",
      "Never reflect untrusted Origin header into Allow-Origin response header",
      "Strictly validate origin against explicit server-side domain whitelists"
    ],
    "tags": [
      "CORS",
      "Web Security",
      "API Security",
      "OWASP"
    ]
  },
  {
    "id": "sec-29",
    "title": "SQL Injection & Advanced Second-Order SQLi",
    "category": "Web & API Security",
    "difficulty": "Easy",
    "question": "How do Parameterized Queries / Prepared Statements eliminate SQL Injection? What is Second-Order SQL Injection?",
    "answer": "Why Parameterized Queries Work:\nInstead of string concatenation (`\"SELECT * FROM users WHERE user = '\" + input + \"'\"`), Prepared Statements send SQL command structure and user data separately to the database engine.\nThe database compiles the SQL query plan FIRST with placeholders (`?` or `$1`). User input is treated strictly as literal data values, NEVER as executable SQL syntax, making injection impossible!\n\nSecond-Order SQL Injection:\nAttacker injects payload (e.g. `admin'--`) that is safely stored in database without immediate execution. Later, a secondary administrative job or report queries that stored data and concatenates it into an unsafe dynamic SQL statement, triggering execution.",
    "keyPoints": [
      "Parameterized queries compile SQL query plan prior to binding user data",
      "Input data can never alter query execution plan structure",
      "ORM alone does not guarantee safety if raw SQL queries are concatenated",
      "Second-order SQLi executes stored malicious data in downstream processes"
    ],
    "tags": [
      "SQL Injection",
      "SQLi",
      "Databases",
      "OWASP",
      "Security"
    ]
  },
  {
    "id": "sec-30",
    "title": "Password Hashing: Argon2id vs bcrypt vs PBKDF2",
    "category": "Cryptography",
    "difficulty": "Medium",
    "question": "Why are fast hashing algorithms (MD5, SHA-256) catastrophic for password storage? Compare Argon2id, bcrypt, and PBKDF2.",
    "answer": "Fast Hashes are Fatal for Passwords:\nSHA-256 and MD5 are designed to be fast (billions of hashes/sec on GPUs). An attacker with an RTX 4090 GPU can test 100 billion SHA-256 passwords per second, cracking 8-character passwords in minutes!\n\nSlow, Memory-Hard Key Derivation Functions:\n1. Argon2id (Winner of Password Hashing Competition - Gold Standard):\n- Hybrid memory-hard function resistant to both GPU and ASIC attacks.\n- Configurable time cost, memory cost (e.g. 64MB RAM), and parallelism.\n2. bcrypt:\n- Based on Blowfish key setup. Work factor doubles computation time with each increment (`2^cost`). CPU-intensive, but lacks modern memory-hardness of Argon2.\n3. PBKDF2:\n- HMAC repeated thousands of times (NIST recommends >600,000 iterations for PBKDF2-HMAC-SHA256). Vulnerable to ASIC acceleration compared to Argon2id.",
    "keyPoints": [
      "Fast hashing functions (MD5, SHA-256) are easily cracked on GPU clusters",
      "Argon2id is the modern industry gold standard (memory-hard against ASICs)",
      "Work factor / cost must be tuned to take ~250ms per hash on production servers",
      "Unique random cryptographic salt per user prevents rainbow table attacks"
    ],
    "tags": [
      "Argon2id",
      "bcrypt",
      "Password Hashing",
      "Cryptography",
      "Security"
    ]
  },
  {
    "id": "sec-31",
    "title": "Envelope Encryption with AWS KMS / GCP KMS / HashiCorp Vault",
    "category": "Cryptography",
    "difficulty": "Hard",
    "question": "Explain Envelope Encryption. Why is it used for encrypting large datasets, and how do KMS Master Keys protect Data Encryption Keys (DEKs)?",
    "answer": "The Problem: Encrypting gigabytes of data directly inside a Cloud KMS is slow, expensive, and subject to KMS API payload size limits (typically 4KB).\n\nEnvelope Encryption Architecture:\n1. Client calls KMS: `GenerateDataKey(KeyId=KMS_Master_Key)`.\n2. KMS returns TWO keys:\n   - Plaintext Data Encryption Key (DEK)\n   - Encrypted Data Encryption Key (encrypted under KMS Master Key / KEK).\n3. Client encrypts the large file locally using the Plaintext DEK with AES-256-GCM (ultra-fast symmetric encryption in RAM).\n4. Client ZEROES the Plaintext DEK from memory immediately!\n5. Client stores the Encrypted DEK alongside the encrypted ciphertext file.\n6. Decryption: Client sends Encrypted DEK to KMS to decrypt; uses resulting plaintext DEK to decrypt file.",
    "keyPoints": [
      "KMS Master Key (KEK) never leaves the Hardware Security Module (HSM)",
      "Data Encryption Key (DEK) encrypts local payload with high-speed AES-GCM",
      "Plaintext DEK is wiped from RAM immediately after encryption",
      "Encrypted DEK is safely stored alongside the ciphertext envelope"
    ],
    "tags": [
      "Envelope Encryption",
      "KMS",
      "Vault",
      "AWS",
      "Cryptography"
    ]
  },
  {
    "id": "sec-32",
    "title": "Mutual TLS (mTLS) and Public Key Infrastructure (PKI)",
    "category": "Cryptography",
    "difficulty": "Medium",
    "question": "How does Mutual TLS (mTLS) authenticate both client and server? Walk through the cryptographic certificate exchange and verification.",
    "answer": "Standard One-Way TLS:\nClient verifies Server's X.509 certificate against trusted Certificate Authorities (CAs). Server does not verify client identity at transport layer.\n\nMutual TLS (mTLS) Handshake:\n1. Client connects; Server sends its Certificate.\n2. Server sends `CertificateRequest` to Client.\n3. Client sends its X.509 Certificate.\n4. Client sends `CertificateVerify` message containing digital signature over all previous handshake messages using client's Private Key.\n5. Server verifies client certificate against its internal trusted Private CA, and verifies client signature with client's public key.\n6. Result: Both parties cryptographically prove identity before a single byte of application HTTP data is transmitted! Standard in Service Meshes (Istio) and banking APIs.",
    "keyPoints": [
      "Server and client both present and cryptographically verify X.509 certificates",
      "Establishes mutual identity and encryption at transport layer",
      "Eliminates need for application-layer API keys in internal microservices",
      "Automated certificate issuance and rotation via SPIFFE / Cert-Manager"
    ],
    "tags": [
      "mTLS",
      "PKI",
      "TLS",
      "Zero Trust",
      "Service Mesh"
    ]
  },
  {
    "id": "sec-33",
    "title": "GDPR Compliance: Right to be Forgotten and Cryptographic Erasure",
    "category": "Compliance & Privacy",
    "difficulty": "Hard",
    "question": "How do you implement the GDPR 'Right to be Forgotten' (Article 17) in immutable distributed storage systems like Kafka commit logs and database backups?",
    "answer": "The Conflict: GDPR Article 17 demands permanent deletion of personal data upon user request. But Kafka commit logs and WORM backup archives are IMMUTABLE by design\u2014deleting a single user record from an immutable append-only log is physically impossible without corrupting log offsets!\n\nCryptographic Erasure (Crypto-Shredding):\n1. Every user is assigned a unique symmetric encryption key (User Data Key - UDK).\n2. All Personally Identifiable Information (PII) for that user is encrypted with their UDK before being written to Kafka, databases, or backups.\n3. UDKs are stored in a dedicated secure Key Management database.\n4. When user exercises 'Right to be Forgotten':\n   - Permanently delete the user's UDK from the Key Management DB!\n   - Without the key, all historical user PII across all Kafka logs, immutable backups, and data lakes is mathematically unrecoverable (effectively destroyed).\n   - Meets regulatory GDPR Article 17 deletion requirements without touching immutable log files.",
    "keyPoints": [
      "Crypto-shredding solves GDPR deletion in immutable logs and backups",
      "Encrypt user PII using a unique per-user encryption key",
      "Deleting the user key renders all encrypted data cryptographically unrecoverable",
      "Avoids destructive rewriting of multi-terabyte Kafka topics and backup tapes"
    ],
    "tags": [
      "GDPR",
      "Crypto-Shredding",
      "Privacy",
      "Kafka",
      "Compliance"
    ]
  },
  {
    "id": "sec-34",
    "title": "Kubernetes Security: RBAC, NetworkPolicies, and Workload Identity",
    "category": "Cloud Security",
    "difficulty": "Medium",
    "question": "How do you harden a multi-tenant Kubernetes cluster? Detail Kubernetes RBAC, Pod Security Standards, NetworkPolicies, and Cloud Workload Identity.",
    "answer": "Harden K8s in 4 Dimensions:\n1. Workload Identity (GCP Workload Identity / AWS IRSA):\n- Binds Kubernetes ServiceAccount to Cloud IAM Role via OIDC token federation. Pods access cloud resources without hardcoded secret keys!\n2. Kubernetes RBAC: Least privilege Roles and RoleBindings; disallow cluster-admin grants; audit `secrets` read permissions.\n3. NetworkPolicies (Default Deny East-West):\n- By default, all K8s pods can communicate with all other pods. NetworkPolicies enforce firewall rules: only Frontend pods can talk to Backend; only Backend can talk to DB.\n4. Pod Security Standards (Restricted):\n- Enforce non-root execution (`runAsNonRoot: true`), read-only root filesystems, drop `ALL` Linux capabilities, disallow privileged containers.",
    "keyPoints": [
      "Cloud Workload Identity eliminates static IAM access keys in containers",
      "Default Deny NetworkPolicies prevent lateral movement between pods",
      "Restricted Pod Security Standards disallow root execution and host access",
      "Audit logging detects anomalous API server calls in real time"
    ],
    "tags": [
      "Kubernetes",
      "Cloud Security",
      "RBAC",
      "NetworkPolicies",
      "DevSecOps"
    ]
  },
  {
    "id": "sec-35",
    "title": "OAuth 2.0 Dynamic Client Registration (RFC 7591)",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Medium",
    "question": "What is OAuth 2.0 Dynamic Client Registration (RFC 7591), and how do you secure an open or semi-open registration endpoint against abuse and impersonation?",
    "answer": "Mechanics (RFC 7591):\nAllows OAuth clients (mobile apps, B2B connectors, OpenBanking TPPs) to programmatically register with an Authorization Server by POSTing client metadata (`redirect_uris`, `grant_types`, `jwks_uri`) to `/register`, receiving a `client_id` and credentials.\n\nSecurity Controls:\n1. Initial Access Tokens / Software Statements (SSA): Require a signed JWT Software Statement Assertion issued by a trusted ecosystem authority (e.g. OpenBanking directory) rather than anonymous open registration.\n2. Strict Redirect URI Validation: Reject wildcard URIs, `http://` (except localhost), and open redirectors.\n3. Client Quotas & TTL: Rate-limit `/register` and expire unused dynamically registered clients.",
    "keyPoints": [
      "RFC 7591 automates client_id provisioning via a JSON metadata endpoint",
      "Software Statement Assertions (SSA) cryptographically attest client identity",
      "Strict redirect_uri validation prevents token leakage via open redirects",
      "Apply rate limits and automatic cleanup for unverified dynamic clients"
    ],
    "tags": [
      "OAuth2",
      "RFC 7591",
      "IAM",
      "OpenBanking"
    ]
  },
  {
    "id": "sec-36",
    "title": "OAuth 2.0 Pushed Authorization Requests (PAR - RFC 9126)",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Hard",
    "question": "Why was Pushed Authorization Requests (PAR, RFC 9126) introduced in OAuth 2.0, and how does it improve security over front-channel query parameters?",
    "answer": "Problem with Standard `/authorize` Front-Channel:\nAuthorization parameters (`scope`, `redirect_uri`, `claims`, `state`) travel in browser URL query strings, exposing them to tampering, browser history logs, referrer leaks, and URL length limits.\n\nPAR Flow (RFC 9126):\n1. Client sends a direct, authenticated back-channel `POST /par` (with mTLS or `client_secret`) containing all authorization parameters.\n2. Authorization Server validates client credentials and parameters upfront, returning a short-lived, single-use `request_uri` (e.g. `urn:ietf:params:oauth:request_uri:bwc4JK...`, TTL ~60s).\n3. Client redirects browser to `/authorize?client_id=...&request_uri=...`.\n\nSecurity Benefit: Eliminates parameter tampering/injection in the browser and is mandatory in FAPI 2.0.",
    "keyPoints": [
      "Moves authorization parameters from browser URLs to authenticated back-channel POST",
      "Returns an opaque, short-lived, single-use request_uri for browser redirect",
      "Prevents parameter injection, scope escalation, and URL truncation",
      "Required by FAPI 2.0 security profiles"
    ],
    "tags": [
      "OAuth2",
      "PAR",
      "RFC 9126",
      "FAPI"
    ]
  },
  {
    "id": "sec-37",
    "title": "OAuth 2.0 Rich Authorization Requests (RAR - RFC 9396)",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Hard",
    "question": "How does OAuth 2.0 Rich Authorization Requests (RAR, RFC 9396) overcome the limitations of flat `scope` strings for fine-grained permissions?",
    "answer": "Limitation of `scope` Strings:\n`scope=payments:write` cannot express structured constraints like 'transfer up to EUR 250 to IBAN DE89... once'.\n\nRAR Mechanism (RFC 9396):\nIntroduces the `authorization_details` JSON array parameter (often paired with PAR):\n```json\n[{\n  \"type\": \"payment_initiation\",\n  \"instructedAmount\": {\"currency\": \"EUR\", \"amount\": \"250.00\"},\n  \"creditorAccount\": {\"iban\": \"DE89370400440532013000\"}\n}]\n```\nConsent screen renders exact transaction terms, and the resulting Access Token / Introspection response carries the exact `authorization_details` for downstream resource-server enforcement.",
    "keyPoints": [
      "Replaces coarse scope strings with structured JSON authorization_details",
      "Enables transaction-bound consent (amount, payee, resource constraints)",
      "Typically combined with PAR (RFC 9126) to protect complex payloads",
      "Essential for OpenBanking and fine-grained payment authorization"
    ],
    "tags": [
      "OAuth2",
      "RAR",
      "RFC 9396",
      "Authorization"
    ]
  },
  {
    "id": "sec-38",
    "title": "JWT Claims Best Practices: sub, iss, aud, exp, nbf, jti",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Easy",
    "question": "Explain the purpose and mandatory validation rules for standard registered JWT claims (`sub`, `iss`, `aud`, `exp`, `nbf`, `iat`, `jti`).",
    "answer": "Registered Claims (RFC 7519):\n- `iss` (Issuer): Exact IdP URL; validate against allowlist to prevent cross-tenant token acceptance.\n- `sub` (Subject): Immutable unique user ID (use UUID, never mutable email).\n- `aud` (Audience): Intended API resource identifier; ALWAYS validate `aud` to stop Confused Deputy token replay across services.\n- `exp` (Expiration): Short lifetime (5-15m for access tokens); reject expired tokens (allow <=30-60s clock skew).\n- `nbf` (Not Before): Reject tokens presented prematurely.\n- `jti` (JWT ID): Unique token identifier enabling one-time replay protection or targeted revocation blacklists.",
    "keyPoints": [
      "Always verify iss, aud, exp, and signature\u2014never just decode base64",
      "Validate aud strictly to prevent token replay across different microservices",
      "Use immutable subject IDs in sub rather than mutable emails",
      "jti enables replay detection and per-token revocation"
    ],
    "tags": [
      "JWT",
      "OIDC",
      "RFC 7519",
      "IAM"
    ]
  },
  {
    "id": "sec-39",
    "title": "OAuth 2.0 Device Authorization Grant (Smart TVs & IoT)",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Medium",
    "question": "Walk through the OAuth 2.0 Device Authorization Grant (RFC 8628). How does it handle input-constrained devices and mitigate polling/phishing risks?",
    "answer": "Flow (RFC 8628):\n1. Device (Smart TV, CLI, EV charger kiosk) POSTs `client_id` to `/device/code`.\n2. Auth Server returns `device_code` (long secret), `user_code` (short human code like `WDJB-MJHT`), `verification_uri`, `expires_in`, and `interval` (e.g. 5s).\n3. Device displays `user_code` + QR code (`verification_uri_complete`).\n4. User opens URL on phone, authenticates with MFA, and confirms `user_code`.\n5. Device polls `/token` every `interval` seconds (`authorization_pending` / `slow_down`) until tokens issue.\n\nSecurity Mitigations: Require explicit user confirmation showing device/location context to deter remote phishing ('device code phishing'), enforce short TTLs (5-10m), and respect `slow_down` backoff.",
    "keyPoints": [
      "Decouples authentication (phone browser) from the input-constrained device",
      "Uses separate user_code (short display) and device_code (polling secret)",
      "Requires explicit user confirmation of device details to counter phishing",
      "Respects polling interval and slow_down error codes"
    ],
    "tags": [
      "OAuth2",
      "Device Flow",
      "RFC 8628",
      "IoT"
    ]
  },
  {
    "id": "sec-40",
    "title": "Token Introspection (RFC 7662) vs Local JWT Verification",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Medium",
    "question": "Compare OAuth 2.0 Token Introspection (RFC 7662) with stateless local JWT validation across latency, revocation freshness, and opaque token support.",
    "answer": "1. Local JWT Verification:\n- API Gateway fetches IdP public keys from `/.well-known/jwks.json` (cached with `kid` lookup) and verifies signature + claims in <1ms.\n- Pros: Zero per-request network hop, infinite horizontal scale.\n- Cons: Token remains valid until `exp` unless paired with a revocation list; claims visible if payload not encrypted (JWE).\n\n2. Token Introspection (RFC 7662):\n- Resource server sends `POST /introspect` with `token` to Authorization Server; receives `{active: true/false, scope, sub, exp}`.\n- Pros: Supports opaque reference tokens (no internal data leaked to clients) and instant revocation.\n- Cons: Adds network latency and makes IdP a critical-path dependency.\n\nHybrid Pattern: Edge gateway introspects opaque external tokens (caching `active` state for 30-60s) and mints short-lived internal JWTs for internal mesh calls.",
    "keyPoints": [
      "Local JWKS verification delivers sub-millisecond stateless validation",
      "RFC 7662 introspection supports opaque tokens and immediate revocation",
      "Phantom Token pattern converts external opaque tokens into internal JWTs at the gateway",
      "Short TTL access tokens minimize the staleness window of local validation"
    ],
    "tags": [
      "OAuth2",
      "RFC 7662",
      "JWT",
      "JWKS"
    ]
  },
  {
    "id": "sec-41",
    "title": "Token Revocation (RFC 7009) Architecture",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Medium",
    "question": "How does OAuth 2.0 Token Revocation (RFC 7009) work? When a refresh token is revoked, how do you invalidate already-issued access tokens?",
    "answer": "RFC 7009 Mechanics:\nClient sends authenticated `POST /revoke` with `token` and optional `token_type_hint` (`refresh_token` or `access_token`). Server MUST return `200 OK` even if token was already invalid (idempotency).\n\nRevocation Cascade:\n- Revoking a refresh token MUST invalidate the entire token family (all descendant rotated refresh tokens) and ideally any bound active access tokens.\n- Because stateless JWTs cannot be deleted on the client, combine short access-token TTLs (5m) with either:\n  1. Redis `jti` denylist (TTL = remaining `exp` time), OR\n  2. User `revoked_before` / `token_version` timestamp checked by the API Gateway.",
    "keyPoints": [
      "Revoking a refresh token invalidates the entire refresh token family",
      "RFC 7009 returns HTTP 200 idempotently to avoid state leakage",
      "Stateless JWTs require a Redis jti denylist or user token_version check for instant cutoff",
      "Set Redis denylist entry TTL equal to remaining token lifetime to bound memory"
    ],
    "tags": [
      "OAuth2",
      "RFC 7009",
      "Revocation",
      "Redis"
    ]
  },
  {
    "id": "sec-42",
    "title": "SAML XML Signature Wrapping (XSW) Attacks",
    "category": "Identity Providers",
    "difficulty": "Hard",
    "question": "Explain how XML Signature Wrapping (XSW) attacks bypass SAML 2.0 authentication and how Service Providers prevent them.",
    "answer": "Attack Mechanics:\nSAML Assertions are XML documents signed via XMLDSig (`<ds:Signature>` referencing an assertion `ID`).\nAn XSW attack occurs when the XML Signature Validator verifies the signature on the legitimate `<Assertion ID='legit'>`, while the application business logic later extracts attributes (`NameID`, `Role`) from an unsigned, injected `<Assertion>` placed earlier in the DOM (or wrapped inside `<Extensions>` / a duplicate `<Response>`).\n\nMitigations:\n1. Bind validation directly to the exact DOM node returned by the signature verifier (verify-then-extract from the same verified node, never re-query via loose XPath `//NameID`).\n2. Enforce strict XSD schema validation disallowing duplicate `<Assertion>` or unsigned wrapper elements.\n3. Disable DTDs/external entities to prevent simultaneous XXE.",
    "keyPoints": [
      "XSW exploits mismatches between the XML node verified for signature and the node parsed for identity",
      "Always extract user attributes from the exact DOM element validated by XMLDSig",
      "Reject loose XPath queries like //NameID across the whole document",
      "Enforce strict SAML XSD schema validation before processing"
    ],
    "tags": [
      "SAML",
      "XSW",
      "XMLDSig",
      "SSO"
    ]
  },
  {
    "id": "sec-43",
    "title": "SAML EntityID, ACS URL, and Metadata Exchange",
    "category": "Identity Providers",
    "difficulty": "Medium",
    "question": "Explain the roles of SAML EntityID, Assertion Consumer Service (ACS) URL, and Metadata XML during IdP-SP federation setup.",
    "answer": "Core SAML Federation Primitives:\n- EntityID: Globally unique URI identifying an IdP or Service Provider (used as `<Issuer>` and `<Audience>`).\n- ACS URL (Assertion Consumer Service): The SP endpoint receiving the HTTP POST SAML Response from the user's browser.\n- Metadata XML: Signed XML descriptor exchanging EntityIDs, ACS URLs, SLO URLs, and X.509 signing certificates.\n\nSecurity Checks at SP:\n1. Validate `<AudienceRestriction>` matches SP's exact EntityID (prevents cross-SP assertion replay).\n2. Validate `Recipient` attribute on `<SubjectConfirmationData>` matches the exact ACS URL receiving the POST.\n3. Verify `InResponseTo` matches a server-stored AuthnRequest ID for SP-initiated flows (prevents unsolicited CSRF/replay).",
    "keyPoints": [
      "EntityID uniquely identifies each IdP and SP for Audience validation",
      "ACS URL receives the browser-posted SAML assertion",
      "Validating Audience, Recipient, and InResponseTo stops cross-SP replay",
      "Signed Metadata XML automates safe X.509 signing key rotation"
    ],
    "tags": [
      "SAML",
      "SSO",
      "Federation",
      "Identity Providers"
    ]
  },
  {
    "id": "sec-44",
    "title": "Auth0 Machine-to-Machine Token Quota and Rate Limiting",
    "category": "Identity Providers",
    "difficulty": "Medium",
    "question": "Why do naive microservices exhaust Auth0 / IdP M2M token quotas, and how do you architect high-scale Client Credentials caching safely?",
    "answer": "The Anti-Pattern:\nMicroservices calling `POST /oauth/token` (`grant_type=client_credentials`) on every outbound HTTP request burn through monthly M2M token quotas and hit IdP rate limits (HTTP 429) during traffic spikes.\n\nProduction Architecture:\n1. Distributed Token Cache: Cache the M2M access token in memory + Redis keyed by `(client_id, audience, sorted_scopes)`.\n2. Proactive Refresh Buffer: Refresh asynchronously when remaining TTL < 15% (or `exp - 120s`) using single-flight locking (`singleflight` / distributed mutex) so 1,000 concurrent pods don't stampede `/oauth/token` simultaneously.\n3. Token Exchange / Service Mesh: Prefer SPIFFE/SPIRE mTLS or gateway-minted short tokens for east-west calls rather than external IdP M2M tokens on every hop.",
    "keyPoints": [
      "Never request a fresh M2M token per outbound API call",
      "Cache M2M tokens by (client_id, audience, scopes) with proactive pre-expiry refresh",
      "Use single-flight / mutex locks to prevent thundering-herd token refreshes",
      "Consider mesh mTLS (SPIFFE) for high-frequency internal service-to-service traffic"
    ],
    "tags": [
      "M2M",
      "Auth0",
      "Caching",
      "Rate Limiting"
    ]
  },
  {
    "id": "sec-45",
    "title": "Auth0 Custom Database Connections and Password Migration",
    "category": "Identity Providers",
    "difficulty": "Medium",
    "question": "How does lazy (trickle) password migration work when migrating millions of users from a legacy database to a modern Identity Provider like Auth0?",
    "answer": "Lazy (Trickle) Migration Architecture:\nInstead of forcing millions of users to reset passwords on day one (high churn) or exporting legacy hashes (if using weak/custom hashing):\n1. Configure two scripts in the IdP Custom Database Connection: `Login` and `GetUser`.\n2. On user login, IdP checks its native store first. If absent, it invokes `Login(email, password)` against the legacy auth API over mTLS.\n3. Legacy system verifies the password against its old hash, returns the user profile, and IdP transparently stores the user + re-hashes the plaintext password with modern bcrypt/Argon2id in the IdP store.\n4. Subsequent logins authenticate purely against the IdP. After a cutoff window (e.g. 6 months), remaining inactive users receive a password-reset flow.",
    "keyPoints": [
      "Lazy migration transparently re-hashes passwords on next successful login",
      "Eliminates mass password-reset friction while upgrading weak legacy hashes",
      "Requires Login and GetUser scripts over secure mTLS to legacy backend",
      "Bulk import + forced reset handles long-tail inactive accounts after migration window"
    ],
    "tags": [
      "Auth0",
      "Password Migration",
      "IAM",
      "Legacy Modernization"
    ]
  },
  {
    "id": "sec-46",
    "title": "Social Login Integration (Google, Apple, GitHub) Architecture",
    "category": "Identity Providers",
    "difficulty": "Easy",
    "question": "What security risks arise when linking social login providers (Google, Apple, GitHub) to existing email/password accounts?",
    "answer": "Key Risk \u2014 Pre-Account Takeover via Unverified Email Linking:\nIf an attacker creates a password account with `victim@company.com` (without verifying email) and your backend auto-links accounts purely on matching email when the victim later clicks 'Sign in with Google', the attacker retains password access to the victim's Google-linked account!\n\nSafe Linking Rules:\n1. Only auto-link when BOTH the existing account AND the social provider assert `email_verified: true` (never auto-link on unverified claims; GitHub/some providers may expose unverified secondary emails).\n2. Better: Require explicit user confirmation + re-authentication of the existing account before merging identities.\n3. Key identities by immutable `(provider, provider_sub)` tuple, not email.",
    "keyPoints": [
      "Never auto-link social logins to unverified local accounts (prevents pre-account takeover)",
      "Verify email_verified=true from trusted providers before considering linking",
      "Require explicit authentication of the primary account before merging providers",
      "Store immutable (provider, sub) pairs as primary federated identifiers"
    ],
    "tags": [
      "Social Login",
      "OIDC",
      "Account Linking",
      "IAM"
    ]
  },
  {
    "id": "sec-47",
    "title": "Sign in with Apple: Private Relay and Form POST Callback",
    "category": "Identity Providers",
    "difficulty": "Medium",
    "question": "Explain Sign in with Apple's architectural quirks: `response_mode=form_post`, first-login-only user names, and Private Email Relay routing.",
    "answer": "Architectural Specifics:\n1. `response_mode=form_post`: When requesting `name` or `email` scopes, Apple requires `form_post` (browser POSTs `code` and `id_token` to your callback URL). Note that `SameSite=Strict` cookies are NOT sent on cross-site POST callbacks\u2014use `SameSite=Lax` or state stored carefully with `SameSite=None; Secure` for the transient OAuth state cookie.\n2. Name Sent Once: Apple sends the user's `name` JSON ONLY on the very first authorization! Persist it immediately in your database.\n3. Private Email Relay: Users may choose `@privaterelay.appleid.com`. Outbound emails from your domain must pass SPF/DKIM and originate from an Apple-registered sender domain in Apple Developer Console, or Apple drops the email.",
    "keyPoints": [
      "Requires response_mode=form_post when requesting name/email scopes",
      "SameSite=Strict cookies break cross-origin form_post OAuth callbacks",
      "User name is delivered only on first consent and must be persisted immediately",
      "Private Relay requires verified sender domains with valid SPF/DKIM"
    ],
    "tags": [
      "Sign in with Apple",
      "OIDC",
      "Cookies",
      "IAM"
    ]
  },
  {
    "id": "sec-48",
    "title": "Session Timeout Strategies: Idle Timeout vs Absolute Timeout",
    "category": "Identity Providers",
    "difficulty": "Easy",
    "question": "Contrast Idle Session Timeout and Absolute Session Timeout. What values and enforcement patterns apply to standard consumer apps vs banking/admin portals?",
    "answer": "Definitions:\n- Idle (Inactivity) Timeout: Ends session if no user activity occurs for `T_idle` (e.g. 15m in banking, 30-60m in enterprise SaaS, 7-30d in consumer mobile via refresh tokens).\n- Absolute Timeout: Hard upper bound `T_abs` from initial authentication regardless of activity (e.g. 8-12h for high-security admin/banking, forcing fresh MFA).\n\nImplementation:\nTrack `auth_time` (immutable) and `last_activity` (sliding) in server-side session store / Redis. Avoid refreshing `last_activity` on background polling endpoints (`/notifications/poll`)\u2014only refresh on intentional user actions.",
    "keyPoints": [
      "Idle timeout closes abandoned sessions; absolute timeout bounds total session exposure",
      "Do not let background polling keep idle sessions alive indefinitely",
      "Track immutable auth_time to enforce hard re-authentication limits",
      "High-assurance operations (banking, admin) require tighter idle and absolute bounds"
    ],
    "tags": [
      "Session Management",
      "IAM",
      "Compliance",
      "Security"
    ]
  },
  {
    "id": "sec-49",
    "title": "Multi-Tenant Organization Switching in B2B SaaS",
    "category": "Access Control",
    "difficulty": "Medium",
    "question": "How do you design secure organization switching for a B2B SaaS user who belongs to multiple customer tenants with different roles in each?",
    "answer": "Architecture:\n1. Tenant-Scoped Tokens: Do NOT pack roles for 50 organizations into one giant JWT. Issue a token scoped to ONE active `org_id` and its specific roles/permissions.\n2. Org Switching Flow: User selects Org B -> client triggers silent OIDC refresh / token exchange specifying `organization=org_b` -> IdP verifies user's active membership in Org B and mints a fresh `org_b`-scoped token.\n3. Tenant Isolation Enforcement: API Gateway validates `jwt.org_id == path_or_header_org_id`, and PostgreSQL Row-Level Security (RLS) / mandatory `WHERE org_id = :jwt_org_id` prevents cross-tenant data leakage even on developer bugs.",
    "keyPoints": [
      "Scope each access token to a single active org_id rather than all memberships",
      "Re-issue tokens via IdP verification when switching organizations",
      "Enforce tenant isolation at API Gateway AND database layer (PostgreSQL RLS)",
      "Never trust client-supplied org_id headers without matching against JWT claims"
    ],
    "tags": [
      "Multi-Tenancy",
      "B2B SaaS",
      "OAuth2",
      "RLS"
    ]
  },
  {
    "id": "sec-50",
    "title": "Hierarchical RBAC with Role Inheritance",
    "category": "Access Control",
    "difficulty": "Medium",
    "question": "How do you implement Hierarchical RBAC with role inheritance cleanly without introducing cyclic privileges or excessive lookup latency?",
    "answer": "Model:\nRoles form a Directed Acyclic Graph (DAG): `SuperAdmin -> OrgAdmin -> TeamLead -> Viewer`, where higher roles inherit permissions of lower roles.\n\nImplementation & Safeguards:\n1. Cycle Prevention: Validate on role-edge insertion using DFS/topological check so circular inheritance (`A -> B -> A`) is rejected.\n2. Read-Time Speed: Precompute the transitive closure (flattened effective permission set per role) on role-policy write and cache it in Redis / OPA memory (`O(1)` lookup at request time).\n3. Separation of Duties (SoD): Explicitly enforce mutual-exclusion constraints (e.g. `PaymentCreator` cannot inherit `PaymentApprover`) to satisfy financial audit controls.",
    "keyPoints": [
      "Model role inheritance as a DAG and reject cycles on policy updates",
      "Materialize transitive permission closures at write time for O(1) runtime checks",
      "Enforce Separation of Duties constraints to block toxic role combinations",
      "Prefer flat scopes or ABAC if hierarchy depth grows unmanageable"
    ],
    "tags": [
      "RBAC",
      "Authorization",
      "DAG",
      "IAM"
    ]
  },
  {
    "id": "sec-51",
    "title": "Fine-Grained Scopes vs Coarse-Grained Roles",
    "category": "Access Control",
    "difficulty": "Medium",
    "question": "When should an API enforce OAuth `scopes` versus user `roles` or `permissions`? Explain the difference between delegated client authority and user authority.",
    "answer": "Key Distinction:\n- OAuth Scopes (`read:invoices`, `write:payments`): Bound the maximum delegated authority granted to a CLIENT application by a user (e.g. a third-party accounting app gets `read:invoices` even if the user is an Admin).\n- Roles / Permissions (`Admin`, `invoices:approve`): Represent the USER's own authority inside the system.\n\nEffective Authorization Rule:\n`Effective_Access = Intersection(Client_Scopes, User_Permissions)`.\nA microservice MUST check BOTH: does the token carry the required scope AND does the user hold permission on the target resource? Avoid creating hundreds of micro-scopes inside JWTs that cause HTTP 431 header-size overflows.",
    "keyPoints": [
      "Scopes constrain what the client app may do on the user's behalf",
      "Roles/permissions define what the authenticated user is allowed to do",
      "Effective access is the intersection of token scopes and user permissions",
      "Keep JWT scope lists bounded to avoid HTTP header size bloat"
    ],
    "tags": [
      "OAuth2",
      "Scopes",
      "RBAC",
      "API Security"
    ]
  },
  {
    "id": "sec-52",
    "title": "Dynamic Authorization with External Attribute Fetching (PIP)",
    "category": "Access Control",
    "difficulty": "Hard",
    "question": "When evaluating ABAC/OPA policies requires live external state (e.g. subscription status, fleet limits), how do you design the Policy Information Point (PIP) without hurting P99 latency?",
    "answer": "The Bottleneck:\nIf OPA calls 3 microservices synchronously during every API request, P99 latency spikes and availability drops.\n\nPIP Patterns (Fast to Slow):\n1. Push-Based Bundle / CDC Sync (Fastest, <1ms): Stream attribute changes (via Kafka/Debezium) into OPA's local in-memory data store or a sidecar Redis.\n2. Short-Lived Attribute Tokens / Claims: Embed stable attributes in short-lived JWTs.\n3. Cached Pull with Stale-While-Revalidate: If live external lookup is mandatory (e.g. real-time fraud lock), cache in local Redis with short TTL and fail-closed on critical denials.",
    "keyPoints": [
      "Push attribute updates via CDC/Kafka into OPA memory to avoid network hops on authz",
      "Sidecar caching keeps policy decision latency under 1ms",
      "Define explicit fail-open vs fail-closed rules if an external PIP is unreachable",
      "Avoid embedding fast-changing mutable state in long-lived JWTs"
    ],
    "tags": [
      "ABAC",
      "OPA",
      "PIP",
      "Latency"
    ]
  },
  {
    "id": "sec-53",
    "title": "Horizontal vs Vertical Privilege Escalation",
    "category": "Access Control",
    "difficulty": "Easy",
    "question": "Differentiate Horizontal and Vertical Privilege Escalation with concrete API examples and systematic automated testing strategies.",
    "answer": "1. Horizontal Privilege Escalation (BOLA / IDOR):\nUser A accesses User B's resources at the SAME privilege level (e.g. `GET /orders/1002` owned by User B instead of `/orders/1001`).\n2. Vertical Privilege Escalation (BFLA):\nA standard user invokes privileged functionality reserved for higher roles (e.g. `POST /api/admin/promote` missing role middleware).\n\nMitigation & Testing:\n- Centralize authorization middleware (fail-closed default-deny on all routes).\n- Scope all DB queries by authenticated `user_id`/`tenant_id`.\n- Write automated integration tests running every endpoint with User A's token against User B's IDs and low-privilege tokens against admin routes.",
    "keyPoints": [
      "Horizontal escalation accesses peer users' data at the same role level",
      "Vertical escalation accesses higher-privilege admin functions",
      "Enforce default-deny authorization middleware and tenant-scoped DB queries",
      "Verify both in CI via cross-tenant and cross-role integration test suites"
    ],
    "tags": [
      "Authorization",
      "BOLA",
      "BFLA",
      "OWASP"
    ]
  },
  {
    "id": "sec-54",
    "title": "Principle of Least Privilege in Microservice IAM",
    "category": "Access Control",
    "difficulty": "Easy",
    "question": "How do you apply the Principle of Least Privilege across microservice-to-microservice communication, cloud IAM roles, and database users?",
    "answer": "Four Enforcement Layers:\n1. Service Identity: Assign a dedicated Workload Identity / ServiceAccount per microservice\u2014never share a single wildcard IAM role across a cluster.\n2. Scoped Cloud Permissions: Grant exact resource ARNs and actions (`s3:GetObject` on `arn:aws:s3:::invoices-prod/*`, never `s3:*` on `*`).\n3. Database Least Privilege: App runtime user gets `SELECT, INSERT, UPDATE` only on needed tables\u2014DDL (`DROP/ALTER`) restricted to CI migration role.\n4. East-West Service Mesh: Istio/Envoy `AuthorizationPolicy` explicitly allowlists which callers may hit each internal endpoint.",
    "keyPoints": [
      "Give every microservice its own dedicated IAM identity and scoped permissions",
      "Separate runtime DB credentials from schema-migration DDL roles",
      "Enforce service-to-service allowlists using Service Mesh AuthorizationPolicies",
      "Audit unused IAM permissions continuously via access analyzer tools"
    ],
    "tags": [
      "Least Privilege",
      "IAM",
      "Microservices",
      "Cloud Security"
    ]
  },
  {
    "id": "sec-55",
    "title": "Bot Protection: Turnstile vs reCAPTCHA v3 vs hCaptcha",
    "category": "Account Security",
    "difficulty": "Medium",
    "question": "Compare invisible/managed bot challenges (Cloudflare Turnstile, Google reCAPTCHA v3, hCaptcha) for protecting login, signup, and password-reset endpoints.",
    "answer": "Comparison:\n- reCAPTCHA v3: Scores 0.0-1.0 passively using behavioral telemetry; relies heavily on Google tracking cookies and raises GDPR concerns in Europe.\n- hCaptcha: Privacy-focused, supports visual challenges and enterprise passive modes; good fallback when challenge puzzles are acceptable.\n- Cloudflare Turnstile: Privacy-preserving (no cross-site ad cookies), runs non-interactive JS proof-of-work + browser/TLS attestation, falling back to a minimal widget only on suspicious clients.\n\nCritical Implementation Rule: ALWAYS verify the challenge `token` server-side via the provider's `/siteverify` API (checking `success`, `hostname`, `action`, and single-use `token` replay) before processing signup/login.",
    "keyPoints": [
      "Always verify captcha tokens server-side including hostname and action claims",
      "Turnstile avoids ad-tracking cookies, easing GDPR compliance in EU deployments",
      "Enforce single-use token validation to stop captcha-harvesting token replay",
      "Combine bot challenges with rate limiting and disposable email checks"
    ],
    "tags": [
      "Bot Protection",
      "Turnstile",
      "reCAPTCHA",
      "Account Security"
    ]
  },
  {
    "id": "sec-56",
    "title": "Proof of Work (PoW) Computational Challenges for Anti-Bot",
    "category": "Account Security",
    "difficulty": "Hard",
    "question": "How do Proof-of-Work (PoW) challenges throttle credential stuffing and scraping without hurting legitimate users or relying on third-party CAPTCHAs?",
    "answer": "Mechanics (Hashcash / Challenge-Response):\n1. Server issues a signed, short-lived challenge `(nonce, difficulty D, expires_at)` to suspicious or high-rate clients.\n2. Client browser (via WebAssembly / WebCrypto Worker) searches for integer `counter` such that `SHA256(nonce + counter)` starts with `D` leading zero bits.\n3. Server verifies `SHA256(nonce + counter)` in a single `O(1)` hash check and marks `nonce` as spent in Redis.\n\nTrade-offs: Legitimate single logins take ~100-300ms on a normal CPU, whereas an attacker attempting 1M credential-stuffing requests faces prohibitive CPU cost. Dynamic difficulty `D` scales automatically with threat score.",
    "keyPoints": [
      "Client solves a CPU-bound partial hash collision; server verifies in O(1)",
      "Dramatically increases attacker compute cost during credential stuffing spikes",
      "Must use signed, single-use, short-lived nonces to prevent precomputation/replay",
      "Adapts difficulty dynamically based on endpoint risk signals"
    ],
    "tags": [
      "Proof of Work",
      "Anti-Bot",
      "Cryptography",
      "Account Security"
    ]
  },
  {
    "id": "sec-57",
    "title": "Account Enumeration Prevention: Unified Error Messages",
    "category": "Account Security",
    "difficulty": "Easy",
    "question": "How do attackers enumerate registered user emails across login, signup, and password reset flows, and how do you eliminate both message and timing side-channels?",
    "answer": "Enumeration Vectors:\n1. Distinct Error Messages: 'Email not found' vs 'Incorrect password', or 'Email already registered' on signup.\n2. HTTP Status / Response Size Differences.\n3. Timing Side-Channels: Returning in 5ms when user doesn't exist vs 250ms (bcrypt) when user exists!\n\nComplete Defense:\n- Return uniform responses: `'Invalid email or password'` on login; `'If that email exists, we sent a reset/verification link'` on reset/signup (handling existing accounts via email notification instead of API error).\n- Constant-Time Execution: Always run a dummy bcrypt/Argon2 hash even when the email is not found, and dispatch confirmation emails asynchronously.",
    "keyPoints": [
      "Unify error messages, status codes, and response structures across auth endpoints",
      "Run a dummy password hash when user is missing to close timing side-channels",
      "Send 'already registered' notices via email on signup instead of exposing in HTTP response",
      "Pair with rate limiting and bot protection to stop automated probing"
    ],
    "tags": [
      "Account Enumeration",
      "Timing Attack",
      "Account Security",
      "OWASP"
    ]
  },
  {
    "id": "sec-58",
    "title": "Magic Links (Passwordless Email) Security & Token Lifespans",
    "category": "Account Security",
    "difficulty": "Medium",
    "question": "What security pitfalls exist with email Magic Links (e.g. corporate email link scanners consuming tokens, session fixation) and how do you harden them?",
    "answer": "Common Pitfalls & Mitigations:\n1. Email Security Scanners (Pre-fetching): Enterprise gateways (Proofpoint, Defender) click every URL in incoming emails, consuming one-time magic links before the user! Mitigation: Have the link open a landing page with a `Continue / Sign In` POST button (or JS submit) rather than authenticating directly on HTTP `GET`.\n2. Token Entropy & Storage: Generate >=128-bit CSPRNG token; store only its `SHA-256` hash in Redis with short TTL (5-15m), single-use atomic `GETDEL`.\n3. Cross-Browser / Phishing Guard: Optionally bind magic link to the initiating browser via an `HttpOnly` cookie or require entering a short verification code shown on the login tab.",
    "keyPoints": [
      "Never authenticate directly on GET\u2014corporate link scanners will consume the token",
      "Require an explicit POST action on the landing page to finalize sign-in",
      "Store only hashed high-entropy tokens with short 5-15 minute single-use TTLs",
      "Bind to initiating browser session or OTP code to prevent link forwarding abuse"
    ],
    "tags": [
      "Passwordless",
      "Magic Links",
      "Authentication",
      "Account Security"
    ]
  },
  {
    "id": "sec-59",
    "title": "Account Takeover (ATO) Incident Response Runbook",
    "category": "Account Security",
    "difficulty": "Hard",
    "question": "Walk through an automated and operational Account Takeover (ATO) detection and containment runbook for an IAM platform.",
    "answer": "Detection Signals:\nImpossible travel, sudden MFA device removal + email/password change, credential-stuffing spike from anomalous ASNs, or breached credential match.\n\nContainment Runbook:\n1. Immediate Isolation: Revoke all refresh tokens (RFC 7009) and increment `token_version` / kill active sessions in Redis immediately.\n2. Freeze Risky Actions: Block payout/billing/email edits and lock compromised account (`blocked: true` or forced password reset flag).\n3. Forensics & Audit: Snapshot auth logs (IP, User-Agent, `jti`, geo, actions taken during compromise window) before log rotation.\n4. Recovery Verification: Require strong identity re-verification (eID/KYC or trusted backup factor) before unlocking and rotating credentials.",
    "keyPoints": [
      "Immediately revoke refresh tokens and invalidate active sessions across all devices",
      "Lock high-risk mutations (email change, payouts) on anomalous MFA/credential changes",
      "Preserve immutable forensic logs (IP, jti, device fingerprint) during containment",
      "Require verified out-of-band identity proofing before restoring account access"
    ],
    "tags": [
      "ATO",
      "Incident Response",
      "IAM",
      "Account Security"
    ]
  },
  {
    "id": "sec-60",
    "title": "SMS Toll Fraud (Artificially Inflated Traffic / AIT)",
    "category": "Account Security",
    "difficulty": "Medium",
    "question": "What is SMS Toll Fraud / Artificially Inflated Traffic (AIT), and how do you prevent attackers from draining SMS OTP budgets?",
    "answer": "The Attack:\nFraudsters collude with rogue telecom aggregators or premium-rate numbers, triggering thousands of SMS OTP requests from your signup/login page to high-cost international prefixes\u2014splitting the per-SMS termination fees.\n\nDefenses:\n1. Risk-Based Geo Filtering: Restrict SMS OTP to supported country codes; require extra scrutiny/CAPTCHA on high-cost or anomalous prefixes.\n2. Strict Multi-Layer Rate Limits: Limit OTP sends per phone number (e.g. 3/15m), per IP/subnet, and per device fingerprint with exponential cooldowns.\n3. Bot Protection Before SMS Dispatch: Enforce Turnstile/PoW BEFORE calling Twilio/SMS gateway.\n4. Anomaly Circuit Breakers & Phasing Out SMS: Alert on sudden spikes in SMS volume/conversion-rate drop (`SMS sent vs OTP verified < 20%`), and prefer Passkeys/TOTP/WhatsApp.",
    "keyPoints": [
      "AIT generates bogus OTP sends to split inflated international SMS termination fees",
      "Enforce bot verification and strict per-phone/IP rate limits before calling SMS APIs",
      "Monitor SMS-sent-to-OTP-verified conversion ratio to detect automated toll pumping",
      "Migrate users from SMS OTP to Passkeys or TOTP authenticators"
    ],
    "tags": [
      "SMS Fraud",
      "AIT",
      "OTP",
      "Account Security"
    ]
  },
  {
    "id": "sec-61",
    "title": "Brute Force Lockout: Progressive Delays vs Account Lockout",
    "category": "Account Security",
    "difficulty": "Medium",
    "question": "Why is hard account lockout after N failed passwords dangerous in public-facing apps, and how do progressive delays + risk controls solve it?",
    "answer": "Problem with Hard Account Lockout:\nIf an attacker knows 10,000 customer emails and sends 5 wrong passwords for each, hard lockout causes a mass self-inflicted Denial of Service (DoS) against legitimate users and floods support.\n\nBalanced Defense:\n1. Progressive Exponential Backoff / Captcha: Delay or require Turnstile/PoW per `(account, IP)` tuple after 3-5 failures rather than locking the legitimate user out on their trusted device.\n2. IP + Account Partitioned Throttling: Lock out the attacking IP/ASN/device fingerprint aggressively while keeping the user's known trusted device able to log in (with MFA).\n3. Breached-Password Screening + MFA: Eliminates weak/common passwords so brute force fails even without harsh lockouts.",
    "keyPoints": [
      "Hard account lockouts enable easy Denial-of-Service attacks against known emails",
      "Partition throttling by (user, IP/device) so trusted devices aren't locked out",
      "Use progressive delays and adaptive CAPTCHA/MFA step-up on failed attempts",
      "Pair with leaked-password screening and MFA to neutralize password guessing"
    ],
    "tags": [
      "Brute Force",
      "Rate Limiting",
      "DoS",
      "Account Security"
    ]
  },
  {
    "id": "sec-62",
    "title": "Mass Assignment (Over-Posting) Vulnerability and DTO Protection",
    "category": "Web & API Security",
    "difficulty": "Medium",
    "question": "Explain Mass Assignment (Over-Posting / BOPLA) vulnerabilities in REST APIs and how strict DTOs prevent privilege escalation.",
    "answer": "The Vulnerability:\nA `PATCH /api/users/me` endpoint binds incoming JSON directly to the ORM entity (`User`). If a user sends `{\"name\": \"Alice\", \"role\": \"ADMIN\", \"subscriptionTier\": \"ENTERPRISE\"}`, the ORM persists all fields\u2014granting admin rights.\n\nMitigation:\n1. Dedicated Input DTOs (Allowlisting): Never bind HTTP requests directly to database entities. Map explicit request DTOs (`UpdateProfileRequest { String name; }`) to domain models.\n2. Serializer Strictness: Configure Jackson/Pydantic (`extra='forbid'`) to reject unexpected fields, and avoid auto-binding tools without explicit field allowlists.\n3. Separate Privileged Endpoints: Admin fields (`role`, `isVerified`) live exclusively on `/admin/*` routes gated by admin authorization.",
    "keyPoints": [
      "Occurs when frameworks auto-bind raw request JSON directly to ORM DB models",
      "Ranked in OWASP API Security Top 10 as Broken Object Property Level Authorization",
      "Always use explicit input DTOs with strict field allowlisting",
      "Separate admin-mutable fields onto dedicated role-protected endpoints"
    ],
    "tags": [
      "Mass Assignment",
      "BOPLA",
      "OWASP",
      "API Security"
    ]
  },
  {
    "id": "sec-63",
    "title": "HTTP Request Smuggling (CL.TE / TE.CL)",
    "category": "Web & API Security",
    "difficulty": "Hard",
    "question": "How do HTTP Request Smuggling (`CL.TE` and `TE.CL`) attacks desynchronize reverse proxies and backend servers, and how do you prevent them?",
    "answer": "Mechanics:\nOccurs when a frontend proxy and backend server disagree on where an HTTP/1.1 request ends because both `Content-Length` (CL) and `Transfer-Encoding: chunked` (TE) are sent.\n- `CL.TE`: Frontend uses `Content-Length` (forwards entire body including smuggled prefix), while backend uses `Transfer-Encoding` (stops at `0\\r\\n\\r\\n` and treats remaining bytes as the start of the NEXT user's request!).\n- Impact: Bypass WAF/auth headers, poison web caches, or hijack other users' requests.\n\nMitigations:\n1. Use HTTP/2 end-to-end between proxy and origin (HTTP/2 uses binary length framing, eliminating CL/TE ambiguity\u2014never downgrade HTTP/2 to ambiguous HTTP/1.1 without strict sanitization).\n2. Reject any request containing both `Content-Length` and `Transfer-Encoding` or malformed headers (RFC 9112) at the edge proxy.",
    "keyPoints": [
      "Exploits proxy vs backend disagreement between Content-Length and Transfer-Encoding",
      "Smuggled bytes prepend to subsequent users' requests, bypassing WAF or stealing sessions",
      "Use HTTP/2 end-to-end with binary frame lengths to eliminate parsing ambiguity",
      "Reject requests containing conflicting CL and TE headers per RFC 9112"
    ],
    "tags": [
      "Request Smuggling",
      "HTTP",
      "Reverse Proxy",
      "Web Security"
    ]
  },
  {
    "id": "sec-64",
    "title": "XML External Entity (XXE) Injection Prevention",
    "category": "Web & API Security",
    "difficulty": "Medium",
    "question": "Explain how XML External Entity (XXE) injection leads to arbitrary local file disclosure and SSRF, and how to disable it safely.",
    "answer": "Attack Mechanics:\nXML parsers that process Document Type Definitions (DTDs) allow defining external entities:\n```xml\n<!DOCTYPE foo [ <!ENTITY xxe SYSTEM \"file:///etc/passwd\"> ]>\n<user>&xxe;</user>\n```\nWhen parsed, the XML processor resolves `SYSTEM` URIs\u2014exfiltrating `/etc/passwd`, hitting cloud metadata (`169.254.169.254` SSRF), or triggering Billion Laughs XML-bomb DoS.\n\nMitigation:\n1. Disable DTDs completely in parser configuration (Java `DocumentBuilderFactory`: set `http://apache.org/xml/features/disallow-doctype-decl` to `true`; Python: use `defusedxml` instead of `xml.etree`).\n2. Prefer JSON over XML wherever possible, and remember hidden XML formats like SVG, DOCX, and SAML assertions also require hardened parsers.",
    "keyPoints": [
      "XXE abuses DTD external entities for local file read, SSRF, and DoS",
      "Completely disable DOCTYPE declarations and external entity resolution in parsers",
      "Use hardened libraries like defusedxml in Python or secure SAX/DOM features in Java",
      "Remember SVGs, DOCX uploads, and SAML XML are common XXE entry points"
    ],
    "tags": [
      "XXE",
      "XML",
      "SSRF",
      "OWASP"
    ]
  },
  {
    "id": "sec-65",
    "title": "Insecure Deserialization (Java, Python Pickle)",
    "category": "Web & API Security",
    "difficulty": "Hard",
    "question": "Why does deserializing untrusted binary payloads (Java `ObjectInputStream`, Python `pickle`) lead to Remote Code Execution (RCE), and what are safe alternatives?",
    "answer": "Why It Causes RCE:\nBinary deserializers reconstruct arbitrary classes and automatically invoke lifecycle hooks (`readObject()` in Java, `__reduce__()` in Python `pickle`) BEFORE type casting! Attackers chain existing classpath classes ('gadget chains' like Commons Collections) to execute `Runtime.exec()` during deserialization.\n\nMitigations:\n1. Never deserialize untrusted input with native object serializers (`pickle`, `ObjectInputStream`, `yaml.load`). Use data-only formats like JSON or Protobuf.\n2. If unavoidable in legacy systems: enforce strict look-ahead `ObjectInputFilter` class allowlists (JEP 290) and sign/MAC serialized blobs with HMAC-SHA256.",
    "keyPoints": [
      "Lifecycle hooks (readObject / __reduce__) execute during deserialization before type checks",
      "Attackers chain standard library 'gadget' classes to achieve RCE",
      "Replace native binary serialization with safe data-only schemas (JSON, Protobuf)",
      "Apply JEP 290 ObjectInputFilter allowlists or HMAC signatures if legacy binary formats remain"
    ],
    "tags": [
      "Deserialization",
      "RCE",
      "Java",
      "Python",
      "OWASP"
    ]
  },
  {
    "id": "sec-66",
    "title": "Subdomain Takeover: Dangling DNS CNAME Records",
    "category": "Web & API Security",
    "difficulty": "Medium",
    "question": "How does a Subdomain Takeover happen via dangling DNS CNAME records, and what impact does it have on cookies, OAuth, and CSP?",
    "answer": "Mechanics:\nCompany creates `promo.example.com CNAME my-app.herokuapp.com` (or S3/Azure/GitHub Pages). Later, engineers delete the Heroku app or S3 bucket, forgetting to remove the DNS CNAME record. An attacker claims `my-app.herokuapp.com` on the cloud provider and now serves arbitrary content\u2014with valid TLS\u2014from `promo.example.com`!\n\nImpact:\n- Steal wildcard parent-domain cookies (`Domain=.example.com`).\n- Bypass `SameSite` and permissive CORS/CSP rules (`*.example.com`).\n- Abuse OAuth redirect URI wildcards or phishing with a trusted brand domain.\n\nDefense: Delete DNS records BEFORE tearing down cloud resources (automate via Terraform), avoid wildcard cookies/redirect URIs, and scan DNS continuously.",
    "keyPoints": [
      "Dangling CNAMEs to deprovisioned cloud resources let attackers claim the target hostname",
      "Grants attackers a valid TLS origin on your domain, bypassing SameSite and wildcard CORS",
      "Always remove DNS records before deleting cloud buckets, apps, or CDNs",
      "Manage DNS and cloud endpoints together via Infrastructure as Code (Terraform)"
    ],
    "tags": [
      "Subdomain Takeover",
      "DNS",
      "Cloud Security",
      "Cookies"
    ]
  },
  {
    "id": "sec-67",
    "title": "Clickjacking Defense: X-Frame-Options vs CSP frame-ancestors",
    "category": "Web & API Security",
    "difficulty": "Easy",
    "question": "How does Clickjacking trick authenticated users into clicking hidden buttons, and why does `CSP frame-ancestors` supersede `X-Frame-Options`?",
    "answer": "Attack:\nAttacker embeds `https://app.example.com/delete-account` inside a transparent `<iframe>` (`opacity: 0`) overlaid atop a fake prize button on `evil.com`. Victim clicks the prize button but actually clicks the hidden iframe button with their active session.\n\nDefense:\n1. `Content-Security-Policy: frame-ancestors 'none';` (or `'self' https://trusted-partner.com`): Modern standard supporting multiple allowed ancestor origins and validating the full ancestor chain (unlike `X-Frame-Options`).\n2. `X-Frame-Options: DENY` (or `SAMEORIGIN`): Legacy fallback for older browsers.\n3. Pair with `SameSite=Lax/Strict` cookies so cross-site iframes don't receive session cookies by default.",
    "keyPoints": [
      "Clickjacking overlays invisible target iframes over decoy UI elements",
      "CSP frame-ancestors replaces X-Frame-Options and checks the entire ancestor chain",
      "Use frame-ancestors 'none' on login, OAuth consent, and sensitive settings pages",
      "SameSite=Lax/Strict cookies prevent session cookies from loading in third-party iframes"
    ],
    "tags": [
      "Clickjacking",
      "CSP",
      "Headers",
      "Web Security"
    ]
  },
  {
    "id": "sec-68",
    "title": "HTTP Strict Transport Security (HSTS) and HSTS Preloading",
    "category": "Web & API Security",
    "difficulty": "Easy",
    "question": "How does HSTS protect users from SSL-stripping attacks, and what is the risk of enabling `includeSubDomains` and `preload` prematurely?",
    "answer": "Mechanics:\nWithout HSTS, a user typing `example.com` initially sends plaintext `http://example.com`, allowing a MiTM attacker on public Wi-Fi to intercept and downgrade ('SSL strip') the connection.\n`Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` instructs browsers to rewrite ALL future `http://` requests to `https://` internally before touching the network and refuse click-through on invalid certs.\n\nPreload & Subdomain Caution:\n`preload` hardcodes the domain into Chrome/Firefox/Safari source code. If any internal subdomain (`intranet.example.com`) lacks valid HTTPS, `includeSubDomains` + `preload` breaks it globally and takes months to undo! Test with small `max-age` first.",
    "keyPoints": [
      "HSTS forces browsers to upgrade HTTP to HTTPS locally, stopping SSL stripping",
      "Refuses certificate error bypasses for man-in-the-middle protection",
      "Test with short max-age before setting 1-2 years and includeSubDomains",
      "Preloading hardcodes HTTPS into browsers and is slow to reverse"
    ],
    "tags": [
      "HSTS",
      "TLS",
      "SSL Stripping",
      "Web Security"
    ]
  },
  {
    "id": "sec-69",
    "title": "Security Headers: Permissions-Policy and Referrer-Policy",
    "category": "Web & API Security",
    "difficulty": "Easy",
    "question": "How do `Referrer-Policy` and `Permissions-Policy` HTTP headers protect sensitive URL tokens and limit browser API blast radius?",
    "answer": "1. `Referrer-Policy`:\nPrevents sensitive path/query parameters (e.g. password reset tokens, OAuth state, internal IDs) from leaking in the HTTP `Referer` header when a user clicks an outbound external link.\nRecommended: `Referrer-Policy: strict-origin-when-cross-origin` (or `no-referrer` on auth pages).\n\n2. `Permissions-Policy`:\nExplicitly disables powerful browser hardware/sensor APIs (camera, microphone, geolocation, payment, USB) unless needed, curbing what embedded third-party scripts or XSS can access:\n`Permissions-Policy: camera=(), microphone=(), geolocation=()`.",
    "keyPoints": [
      "Referrer-Policy prevents URL path/query tokens from leaking to third-party sites",
      "Use no-referrer on sensitive auth/reset pages and strict-origin-when-cross-origin globally",
      "Permissions-Policy restricts browser APIs like camera, mic, and geolocation",
      "Reduces the impact of compromised third-party scripts and XSS"
    ],
    "tags": [
      "Security Headers",
      "Privacy",
      "Web Security"
    ]
  },
  {
    "id": "sec-70",
    "title": "API Rate Limiting by API Key, IP, and Token Claims",
    "category": "Web & API Security",
    "difficulty": "Medium",
    "question": "Why is pure IP-based rate limiting insufficient for enterprise APIs, and how do you layer rate limits across IP, API key, and JWT `sub`/`org_id`?",
    "answer": "Flaws of IP-Only Rate Limiting:\n- Corporate NATs & mobile CGNATs share 1 IP across thousands of legitimate users (false positives).\n- Botnets rotate residential IPs (false negatives).\n\nLayered Gateway Rate Limiting:\n1. Edge / Unauthenticated Routes (`/login`, `/signup`): Limit by IP/subnet + JA3/TLS fingerprint + email/username bucket.\n2. Authenticated APIs: Limit primarily by verified JWT `sub` (per user) and `org_id` (per tenant) or API Key tier (Free vs Enterprise), preventing noisy-neighbor exhaustion.\n3. Cost-Weighted Quotas: Charge expensive queries (e.g. GraphQL/exports) more tokens than cheap health checks.",
    "keyPoints": [
      "IP-only limits penalize corporate/mobile NATs and fail against rotating proxies",
      "Layer limits across unauthenticated IPs and authenticated sub/org_id/API-key claims",
      "Use tenant-scoped quotas to prevent noisy-neighbor resource starvation",
      "Return HTTP 429 with standard Retry-After and RateLimit-* headers"
    ],
    "tags": [
      "Rate Limiting",
      "API Gateway",
      "API Security",
      "DDoS"
    ]
  },
  {
    "id": "sec-71",
    "title": "API Versioning and Deprecation Security Risks",
    "category": "Web & API Security",
    "difficulty": "Easy",
    "question": "Why do deprecated API versions (`v1`) represent a top security risk (OWASP API9: Improper Inventory Management), and how do you retire them safely?",
    "answer": "The Risk (OWASP API9):\nTeams launch `v2` with strict OAuth2 scopes, DTO validation, and rate limits, while leaving legacy `v1` endpoints running without modern auth checks, WAF rules, or security patches ('zombie APIs'). Attackers simply target `/api/v1/...` directly.\n\nSafe Lifecycle Controls:\n1. Maintain an authoritative API inventory (OpenAPI specs checked into gateway routing).\n2. Enforce sunset timelines via `Deprecation` and `Sunset` HTTP headers + telemetry tracking remaining consumers.\n3. Apply gateway-level security controls uniformly across all active versions, and hard-disable retired routes at the gateway.",
    "keyPoints": [
      "Legacy API versions often lack modern auth, rate limits, and input validation",
      "OWASP API9 highlights shadow and zombie APIs as major breach vectors",
      "Enforce unified gateway security policies and track OpenAPI inventory",
      "Use Sunset headers, consumer telemetry, and hard gateway cutoffs to retire old versions"
    ],
    "tags": [
      "API Inventory",
      "OWASP",
      "API Security",
      "Lifecycle"
    ]
  },
  {
    "id": "sec-72",
    "title": "GraphQL Security: Query Depth Limiting and Introspection Disabling",
    "category": "Web & API Security",
    "difficulty": "Medium",
    "question": "How can attackers exploit GraphQL nested relationships and introspection, and what gateway controls mitigate GraphQL DoS?",
    "answer": "Attack Vectors:\n1. Circular/Deeply Nested Query DoS: `user { friends { friends { friends { ... } } } }` causes exponential `O(N^d)` database resolver fan-out from one tiny HTTP request.\n2. Introspection Reconnaissance: Leaving `__schema` introspection enabled in production exposes the entire internal data model, mutations, and deprecated admin fields.\n\nMitigations:\n1. Disable introspection in production (`introspection: false`).\n2. Enforce strict Maximum Query Depth (e.g. depth <= 7) AND Query Complexity/Cost Analysis (assign weights to list fields/connections and reject queries exceeding budget before execution).\n3. Use Persisted Queries (allowlist pre-approved query hashes) for first-party apps + DataLoader to eliminate N+1 queries.",
    "keyPoints": [
      "Nested GraphQL queries can trigger exponential database resolver fan-out",
      "Disable __schema introspection in production environments",
      "Enforce both max query depth and weighted query cost budgets prior to execution",
      "Persisted queries restrict production clients to an allowlist of vetted queries"
    ],
    "tags": [
      "GraphQL",
      "DoS",
      "API Security",
      "OWASP"
    ]
  },
  {
    "id": "sec-73",
    "title": "GraphQL Batching Attacks and Denial of Service",
    "category": "Web & API Security",
    "difficulty": "Medium",
    "question": "How do GraphQL array batching and alias batching bypass standard HTTP rate limiters to enable brute-force and DoS attacks?",
    "answer": "The Bypass:\nAn API Gateway counting 1 HTTP POST = 1 request allows 10 req/min on `/graphql`. An attacker sends ONE HTTP request containing 1,000 aliased `login` mutations (`m1: login(...) m2: login(...)`) or a JSON array of 1,000 queries\u2014executing 1,000 password guesses in a single request!\n\nDefenses:\n1. Disable or strictly cap array batching (e.g. max 5 operations) and limit maximum aliases per query.\n2. Perform rate limiting and cost accounting INSIDE the GraphQL gateway/parser per operation/field rather than purely per HTTP connection.\n3. Disable query-level mutations on sensitive auth endpoints (prefer dedicated REST endpoints with per-account throttling).",
    "keyPoints": [
      "Alias and array batching pack thousands of operations into a single HTTP request",
      "Bypasses naive HTTP-request-count rate limiters for OTP/password brute forcing",
      "Cap operation batch sizes and alias counts at the GraphQL parser",
      "Enforce per-resolver cost limits and keep auth mutations outside generic batching"
    ],
    "tags": [
      "GraphQL",
      "Brute Force",
      "Rate Limiting",
      "API Security"
    ]
  },
  {
    "id": "sec-74",
    "title": "Dependency Confusion and Supply Chain Attacks",
    "category": "Cloud & DevSecOps",
    "difficulty": "Hard",
    "question": "Explain Dependency Confusion attacks in npm/PyPI/Maven and how to harden CI/CD artifact resolution.",
    "answer": "Attack Mechanics:\nAn enterprise builds private packages (e.g. `company-auth-utils`) hosted on an internal registry. If developers configure package managers to check both private and public registries, an attacker registers `company-auth-utils` on public npm/PyPI with version `99.9.9`. Package managers pick the higher public version, executing malicious `postinstall` scripts on CI runners and developer laptops!\n\nDefenses:\n1. Scoped Namespaces & Private Registry Proxy: Claim organizational scopes (`@company/*` on npm) and configure internal artifact proxies (Artifactory/Nexus) to block fallback to public registries for internal package prefixes.\n2. Lockfiles & Hash Pinning: Commit `package-lock.json` / `poetry.lock` with integrity SHA hashes and run `npm ci` / `--require-hashes` in CI.",
    "keyPoints": [
      "Attackers publish high-version public packages matching internal private names",
      "Configure private artifact proxies to never fall back upstream for internal prefixes",
      "Claim organization scopes on public registries defensively",
      "Enforce lockfiles with cryptographic integrity hashes in CI builds"
    ],
    "tags": [
      "Supply Chain",
      "Dependency Confusion",
      "CI/CD",
      "DevSecOps"
    ]
  },
  {
    "id": "sec-75",
    "title": "Container Image Vulnerability Scanning (Trivy, Grype)",
    "category": "Cloud & DevSecOps",
    "difficulty": "Medium",
    "question": "How do you integrate container image scanning (Trivy/Grype) into CI/CD and admission control without paralyzing developer velocity?",
    "answer": "Scanning Pipeline:\n1. Build-Time CI Gate: Scan newly built OCI images (`trivy image --severity HIGH,CRITICAL --ignore-unfixed`) before pushing to production registry. Filtering `--ignore-unfixed` avoids blocking builds on upstream CVEs with no available patch.\n2. Admission Control & Continuous Rescan: Yesterday's clean image may have a newly disclosed zero-day CVE today. Registries (ECR/GAR/Harbor) and Kubernetes admission controllers (Kyverno/OPA) continuously rescan deployed digests and block unverified/stale images.\n3. Signal Triage via VEX / Reachability: Prioritize CVEs in active runtime packages over unused OS utilities.",
    "keyPoints": [
      "Scan images in CI before registry push and fail on fixable Critical/High CVEs",
      "Continuously rescan registry images to catch newly disclosed zero-days post-deploy",
      "Use --ignore-unfixed and VEX reachability to reduce alert fatigue",
      "Enforce admission control so unscanned images cannot run in production clusters"
    ],
    "tags": [
      "Trivy",
      "Container Security",
      "DevSecOps",
      "CI/CD"
    ]
  },
  {
    "id": "sec-76",
    "title": "Immutable Container Infrastructure and Distroless Images",
    "category": "Cloud & DevSecOps",
    "difficulty": "Medium",
    "question": "Why are Distroless / scratch container images and read-only root filesystems foundational to cloud-native runtime security?",
    "answer": "Security Benefits:\n1. Minimal Attack Surface: Standard Ubuntu/Alpine images include `bash`, `curl`, `wget`, `apt`, and `nc`. If an attacker achieves RCE, they immediately use those tools to download payloads and pivot. Distroless images contain ONLY your binary/runtime and minimal CA certs\u2014no shell, no package manager!\n2. Immutable Read-Only Filesystem: Running containers with `readOnlyRootFilesystem: true` and `runAsNonRoot: true` prevents attackers from dropping binaries or modifying application files at runtime.\n3. Ephemeral Remediation: Never SSH into live containers to patch; rebuild and redeploy immutable images via CI/CD.",
    "keyPoints": [
      "Distroless images strip shells, package managers, and network tools like curl",
      "Read-only root filesystems block runtime binary drops and tampering",
      "Always run containers as non-root UIDs with dropped Linux capabilities",
      "Immutable rebuilds replace in-place patching for deterministic environments"
    ],
    "tags": [
      "Distroless",
      "Containers",
      "Kubernetes",
      "DevSecOps"
    ]
  },
  {
    "id": "sec-77",
    "title": "Software Bill of Materials (SBOM) and Sigstore Cosign",
    "category": "Cloud & DevSecOps",
    "difficulty": "Hard",
    "question": "How do SBOMs (SPDX/CycloneDX) and keyless Sigstore Cosign signatures establish end-to-end software provenance?",
    "answer": "1. SBOM (Software Bill of Materials):\nMachine-readable inventory (CycloneDX or SPDX JSON) listing every direct and transitive library, version, and license embedded in an artifact. During emergencies like Log4Shell, querying stored SBOMs identifies every affected service in seconds instead of rebuilding repos.\n2. Sigstore Cosign (Artifact Signing):\n- CI builds container image -> signs image digest (`sha256:...`) using short-lived OIDC identity from GitHub Actions via Fulcio CA (no long-lived private signing keys to leak!).\n- Signature + SBOM attestation uploaded to OCI registry and recorded in Rekor transparency log.\n- Kubernetes admission controller (Kyverno/Policy Controller) verifies Cosign signature before allowing pod scheduling.",
    "keyPoints": [
      "SBOMs (CycloneDX/SPDX) give instant transitive dependency visibility during zero-day events",
      "Sigstore Cosign signs OCI digests using ephemeral OIDC identities (keyless signing)",
      "Rekor provides an immutable transparency log of build signatures",
      "Cluster admission controllers reject unsigned or tampered container digests"
    ],
    "tags": [
      "SBOM",
      "Sigstore",
      "Cosign",
      "Supply Chain"
    ]
  },
  {
    "id": "sec-78",
    "title": "Secret Sprawl in Git: Gitleaks and Pre-Commit Hooks",
    "category": "Cloud & DevSecOps",
    "difficulty": "Easy",
    "question": "Why is deleting a committed API key in a follow-up Git commit insufficient, and how do you prevent secret sprawl systematically?",
    "answer": "Why Deleting Isn't Enough:\nGit commits are immutable snapshots\u2014the secret remains permanently in `git log` history (and forks/caches) unless history is rewritten AND the secret is rotated immediately.\n\nDefense-in-Depth:\n1. Developer Workstation: Pre-commit hooks (`gitleaks`, `trufflehog`, `detect-secrets`) block commits containing high-entropy strings or token patterns locally.\n2. CI/CD & Org-Wide Push Protection: Enable GitHub Secret Scanning / Push Protection server-side (cannot be bypassed with `git commit --no-verify`).\n3. Eliminate Static Secrets: Replace long-lived API keys with OIDC Workload Identity federation and short-lived dynamic secrets.",
    "keyPoints": [
      "Secrets stay in Git history even after deletion; always revoke and rotate immediately",
      "Pre-commit hooks catch leaks early, while server-side push protection cannot be bypassed",
      "Tools like Gitleaks combine regex patterns with Shannon entropy checks",
      "Eliminate static secrets via OIDC federation and dynamic credentials"
    ],
    "tags": [
      "Secrets Management",
      "Gitleaks",
      "Git",
      "DevSecOps"
    ]
  },
  {
    "id": "sec-79",
    "title": "HashiCorp Vault Dynamic Database Credentials",
    "category": "Cryptography",
    "difficulty": "Hard",
    "question": "How do HashiCorp Vault Dynamic Secrets eliminate shared static database passwords across microservices?",
    "answer": "Architecture:\n1. No Shared Passwords: Instead of storing a permanent `DB_PASSWORD` in Kubernetes Secrets, Vault connects to PostgreSQL/MySQL with a privileged admin credential.\n2. Just-in-Time Lease Creation: When a microservice pod starts (authenticating to Vault via Kubernetes ServiceAccount JWT), Vault executes `CREATE USER 'v-k8s-app-9f2a' WITH PASSWORD '...'` on Postgres, returning a unique, short-lived credential (e.g. TTL 1h, max 24h).\n3. Automatic Renewal & Revocation: Vault Agent sidecar renews the lease periodically. When the pod terminates\u2014or during an incident\u2014Vault immediately revokes the dynamic DB user without impacting other pods or requiring restarts.",
    "keyPoints": [
      "Generates unique, short-lived DB credentials per pod instance on demand",
      "Eliminates static shared database passwords in env vars or secret stores",
      "Supports instant per-instance revocation and clean per-pod audit attribution",
      "Automated lease renewal via Vault Agent avoids manual rotation downtime"
    ],
    "tags": [
      "HashiCorp Vault",
      "Dynamic Secrets",
      "PostgreSQL",
      "Cryptography"
    ]
  },
  {
    "id": "sec-80",
    "title": "Symmetric vs Asymmetric Encryption Trade-offs (AES vs RSA/ECC)",
    "category": "Cryptography",
    "difficulty": "Easy",
    "question": "Compare symmetric (AES-GCM) and asymmetric (RSA, ECC) encryption, and explain why real protocols like TLS use Hybrid Envelope Encryption.",
    "answer": "Comparison:\n- Symmetric (AES-256-GCM, ChaCha20-Poly1305): Same secret key encrypts and decrypts. Hardware-accelerated (AES-NI), extremely fast (GB/s), requires secure key sharing. Provides confidentiality + integrity (AEAD).\n- Asymmetric (RSA-2048+, ECC P-256 / Curve25519): Public/private key pair solves key distribution and enables digital signatures, but is 100-1000x slower and bounded in payload size.\n\nHybrid Envelope Encryption:\nProtocols like TLS and KMS generate a random ephemeral symmetric Data Encryption Key (DEK) to encrypt bulk data with AES-GCM, then encrypt only the tiny 256-bit DEK using the recipient's asymmetric public key (or ECDHE).",
    "keyPoints": [
      "Symmetric AEAD (AES-GCM) is orders of magnitude faster for bulk data encryption",
      "Asymmetric crypto solves key exchange and enables non-repudiable digital signatures",
      "Hybrid envelope encryption pairs asymmetric key wrap with fast symmetric bulk encryption",
      "Always prefer authenticated encryption (AEAD) over unauthenticated modes like AES-CBC/ECB"
    ],
    "tags": [
      "Cryptography",
      "AES",
      "ECC",
      "TLS"
    ]
  },
  {
    "id": "sec-81",
    "title": "Perfect Forward Secrecy (PFS) in Modern TLS",
    "category": "Cryptography",
    "difficulty": "Medium",
    "question": "What is Perfect Forward Secrecy (PFS), how does Ephemeral Diffie-Hellman (ECDHE) provide it, and why did TLS 1.3 remove RSA key transport?",
    "answer": "The Flaw Without PFS (Static RSA Key Transport):\nIf a server uses static RSA key exchange (`RSA_WITH_AES_...`), an adversary can record all encrypted TLS traffic today ('Harvest Now, Decrypt Later'). Years later, if the server's private key is stolen or subpoenaed, the attacker decrypts EVERY historical session!\n\nHow PFS (ECDHE) Fixes It:\nIn TLS 1.3, every connection generates fresh, ephemeral Elliptic Curve Diffie-Hellman (`ECDHE`) key pairs stored strictly in RAM and destroyed immediately after handshake.\n- Server's long-term private key ONLY signs the handshake (authentication), never encrypts the session key.\n- Compromising the long-term private key later cannot derive past ephemeral session keys.",
    "keyPoints": [
      "PFS guarantees past recorded traffic remains unreadable even if long-term keys leak later",
      "Achieved via ephemeral ECDHE key pairs discarded immediately after session setup",
      "TLS 1.3 removed static RSA key transport entirely to mandate PFS",
      "Long-term server key is used strictly for authentication signatures, not key derivation"
    ],
    "tags": [
      "TLS",
      "PFS",
      "ECDHE",
      "Cryptography"
    ]
  },
  {
    "id": "sec-82",
    "title": "Elliptic Curve Cryptography: ECDSA vs Ed25519",
    "category": "Cryptography",
    "difficulty": "Medium",
    "question": "Compare ECDSA (P-256) and Ed25519 (EdDSA). Why is Ed25519 generally considered safer against implementation bugs?",
    "answer": "Comparison:\n1. ECDSA (NIST P-256 / secp256r1): Widely supported in HSMs, browsers, and JWTs (`ES256`). Critical Footgun: Signing requires a fresh, cryptographically random nonce `k` per signature. If `k` is ever reused or biased across two signatures (famously broke PlayStation 3 and Bitcoin wallets), the private key can be solved algebraically!\n2. Ed25519 (Curve25519 / EdDSA): Uses deterministic nonce derivation (`SHA-512(private_key || message)`), completely eliminating RNG failure risk! Faster constant-time arithmetic, immune to many side-channel attacks, small 32-byte keys and 64-byte signatures.\n\nUsage: Choose Ed25519 (`EdDSA`) for SSH, modern APIs, and Sigstore; use ES256 (P-256) when hardware FIPS-140 HSMs or legacy WebCrypto compatibility requires it.",
    "keyPoints": [
      "ECDSA private keys can be completely recovered if a signing nonce k is reused or weak",
      "Ed25519 derives nonces deterministically, eliminating RNG nonce-reuse vulnerabilities",
      "Ed25519 provides faster constant-time operations and resistance to side-channels",
      "ES256 (P-256) remains standard where legacy HSM or FIPS compliance mandates NIST curves"
    ],
    "tags": [
      "ECC",
      "Ed25519",
      "ECDSA",
      "Cryptography"
    ]
  },
  {
    "id": "sec-83",
    "title": "Cryptographic Salt vs Pepper: Storage and Threat Models",
    "category": "Cryptography",
    "difficulty": "Medium",
    "question": "Explain the distinct security roles of a Salt and a Pepper in password hashing (Argon2id / bcrypt).",
    "answer": "1. Salt:\n- Unique, random 16+ byte public value generated per user and stored directly alongside the password hash in the database.\n- Purpose: Defeats precomputed Rainbow Tables and ensures two users with `'password123'` produce completely different hashes (forcing attackers to crack each user individually).\n\n2. Pepper:\n- A secret, high-entropy application-wide key stored OUTSIDE the database (e.g. HSM, KMS, or vault env secret), applied via HMAC/keyed Argon2id before or after hashing.\n- Purpose: If an attacker steals the SQL database via SQL injection or backup leak without compromising the app server/KMS, they cannot crack any password hashes offline at all!",
    "keyPoints": [
      "Salt is unique per user, stored in the DB, and defeats rainbow tables and identical-hash detection",
      "Pepper is a secret stored outside the database (HSM/KMS) protecting against DB-only leaks",
      "Use memory-hard Argon2id (or bcrypt) \u2014 never fast SHA-256 hashes \u2014 for passwords",
      "Storing both salt and pepper in the same DB table defeats the purpose of a pepper"
    ],
    "tags": [
      "Passwords",
      "Salt",
      "Pepper",
      "Argon2id",
      "Cryptography"
    ]
  },
  {
    "id": "sec-84",
    "title": "Quantum-Resistant Cryptography (Post-Quantum Cryptography)",
    "category": "Cryptography",
    "difficulty": "Hard",
    "question": "Why do quantum computers threaten RSA and ECC (via Shor's algorithm), and how do NIST PQC standards (ML-KEM / ML-DSA) and hybrid TLS prepare systems today?",
    "answer": "The Quantum Threat:\n- Shor's Algorithm breaks integer factorization (RSA) and discrete logarithms (ECC/ECDSA/DH) in polynomial time on a sufficiently large fault-tolerant quantum computer.\n- Grover's Algorithm only halves symmetric key strength (so AES-256 remains quantum-safe with 128-bit effective security).\n- Immediate Risk: 'Harvest Now, Decrypt Later' for long-lived confidential data.\n\nNIST PQC Standards & Deployment:\n- Key Encapsulation: **ML-KEM** (formerly CRYSTALS-Kyber, lattice-based).\n- Digital Signatures: **ML-DSA** (Dilithium) and **SLH-DSA** (SPHINCS+).\n- Production Migration: Deploy **Hybrid Key Exchange** (`X25519 + ML-KEM-768` in TLS 1.3), ensuring security holds as long as EITHER classical ECC or PQC remains unbroken.",
    "keyPoints": [
      "Shor's algorithm breaks RSA and ECC; AES-256 remains strong against Grover's algorithm",
      "Harvest-Now-Decrypt-Later makes PQC migration urgent for long-lived secrets",
      "NIST standardized ML-KEM (Kyber) for key exchange and ML-DSA (Dilithium) for signatures",
      "Hybrid TLS (X25519 + ML-KEM) protects against both quantum breakthroughs and new PQC bugs"
    ],
    "tags": [
      "Post-Quantum",
      "PQC",
      "ML-KEM",
      "Cryptography"
    ]
  },
  {
    "id": "sec-85",
    "title": "SOC 2 Type II Compliance: Trust Services Criteria",
    "category": "Compliance & Privacy",
    "difficulty": "Medium",
    "question": "Contrast SOC 2 Type I and Type II reports, and explain how engineering teams automate evidence collection for the Trust Services Criteria.",
    "answer": "Type I vs Type II:\n- Type I: Point-in-time attestation that security controls are properly designed on a specific date.\n- Type II: Operational effectiveness audited over an observation window (typically 6-12 months) proving controls actually ran consistently.\n\nTrust Services Criteria: Security (mandatory), Availability, Processing Integrity, Confidentiality, Privacy.\n\nEngineering Automation:\nIntegrate CI/CD, GitHub branch protections (PR reviews), AWS/GCP IAM configs, HR onboarding/offboarding (SCIM), and vulnerability scans into compliance platforms (Vanta/Drata) so immutable audit evidence is collected continuously instead of scrambling annually.",
    "keyPoints": [
      "SOC 2 Type I checks design at a point in time; Type II audits 6-12 months of execution",
      "Security (Common Criteria) is mandatory across all SOC 2 audits",
      "Automate evidence via Git branch protection, SCIM offboarding, and CSPM telemetry",
      "Access reviews, change management logs, and incident runbooks are core audit artifacts"
    ],
    "tags": [
      "SOC 2",
      "Compliance",
      "Auditing",
      "DevSecOps"
    ]
  },
  {
    "id": "sec-86",
    "title": "ISO/IEC 27001 Information Security Management System",
    "category": "Compliance & Privacy",
    "difficulty": "Medium",
    "question": "What is an ISMS under ISO/IEC 27001, and how do engineering controls map to Annex A?",
    "answer": "ISO/IEC 27001 Overview:\nInternational standard specifying requirements for establishing, implementing, maintaining, and continually improving an Information Security Management System (ISMS) following a risk-based PDCA (Plan-Do-Check-Act) cycle.\n\nEngineering Alignment with Annex A (2022): Organizational, People, Physical, and Technological controls\u2014including identity & access lifecycle (A.5/A.8), cryptography/key management, secure SDLC & vulnerability management, logging/monitoring, backup resilience, and supplier security. Unlike SOC 2's attestation report, ISO 27001 grants formal accredited certification.",
    "keyPoints": [
      "ISO 27001 certifies a continuous, risk-driven ISMS rather than a one-off checklist",
      "ISO 27001:2022 groups controls into Organizational, People, Physical, and Technological",
      "Engineering maps IAM, encryption, secure SDLC, and logging to Annex A controls",
      "Statement of Applicability (SoA) documents which controls apply and why"
    ],
    "tags": [
      "ISO 27001",
      "ISMS",
      "Compliance",
      "Governance"
    ]
  },
  {
    "id": "sec-87",
    "title": "PCI-DSS Compliance: Tokenization of Credit Card Numbers",
    "category": "Compliance & Privacy",
    "difficulty": "Hard",
    "question": "How does payment tokenization shrink PCI-DSS scope for backend architectures, and how should Cardholder Data Environments (CDE) be isolated?",
    "answer": "The Scope Problem:\nEvery microservice, database, log pipeline, and Kubernetes node that stores, processes, or transmits raw PANs (Primary Account Numbers) falls inside PCI-DSS audit scope.\n\nTokenization Architecture:\n1. Frontend uses Payment Processor hosted fields / iframe (`Stripe Elements`, `Adyen Drop-in`) so raw card numbers go directly from user browser to the PCI Level-1 Vault\u2014never touching your backend!\n2. Vault returns an opaque surrogate token (`tok_1Nx...` or format-preserving token).\n3. Your microservices, Postgres databases, and analytics pipelines store ONLY the token.\n4. Where a CDE must exist internally, isolate it in a dedicated VPC/subnet with mTLS, strict egress firewalling, HSM-managed keys, and zero-PII logging.",
    "keyPoints": [
      "Tokenization replaces raw PANs with surrogate tokens, shrinking PCI-DSS audit scope",
      "Hosted payment iframes keep raw card data off merchant API servers entirely",
      "Never log PANs or CVVs (CVVs must never be stored post-authorization)",
      "Isolate any remaining CDE in dedicated network segments with strict access controls"
    ],
    "tags": [
      "PCI-DSS",
      "Tokenization",
      "FinTech",
      "Compliance"
    ]
  },
  {
    "id": "sec-88",
    "title": "Consent Management Platforms (CMP) and Cookie Banners under GDPR",
    "category": "Compliance & Privacy",
    "difficulty": "Medium",
    "question": "What are the engineering and legal requirements for a GDPR-compliant Consent Management Platform (CMP) across web and mobile apps?",
    "answer": "GDPR Consent Requirements:\nConsent must be freely given, specific, informed, unambiguous, and just as easy to withdraw as to grant ('Reject All' must be as prominent as 'Accept All'\u2014no dark patterns).\n\nEngineering Architecture:\n1. Strict Script Blocking: Non-essential analytics/marketing SDKs (GoatCounter/GA4/Meta Pixel) MUST NOT fire or set tracking cookies before explicit consent is recorded.\n2. Versioned Consent Ledger: Store immutable audit records `(user_id/anon_id, legal_doc_version, purpose_ids, granted/revoked, timestamp, jurisdiction)` so backend services can enforce marketing/telemetry consent server-side too.\n3. Consent Propagation: Emit consent-change events via Kafka so CRM, email, and data warehouse pipelines respect opt-outs immediately.",
    "keyPoints": [
      "Consent must be granular, unambiguous, and equally easy to reject or withdraw",
      "Block non-essential third-party tags and cookies before explicit opt-in",
      "Persist versioned, timestamped consent audit logs for legal proof",
      "Propagate consent withdrawals downstream to CRM and analytics pipelines"
    ],
    "tags": [
      "GDPR",
      "Consent Management",
      "Privacy",
      "Compliance"
    ]
  },
  {
    "id": "sec-89",
    "title": "Data Subject Access Requests (DSAR) Automation Pipeline",
    "category": "Compliance & Privacy",
    "difficulty": "Medium",
    "question": "Design an automated GDPR DSAR pipeline handling Right of Access (export) and Right to Erasure (deletion) across microservices, Kafka, and data warehouses.",
    "answer": "Challenges:\nUser PII is scattered across PostgreSQL microservices, S3 object stores, BigQuery/Snowflake analytics, and immutable Kafka logs.\n\nAutomated DSAR Architecture:\n1. Identity Verification: Strictly verify requester identity via authenticated session / MFA before fulfilling DSARs (prevents social-engineered data theft!).\n2. Orchestration Workflow (Temporal / Step Functions): Publishes signed `dsar.requested` (`EXPORT` or `DELETE`) event with SLA deadline tracking (30 days under GDPR).\n3. Microservice Handlers: Each domain service owns a DSAR consumer\u2014exporting structured JSON to encrypted S3 (for access) or anonymizing/crypto-shredding user records while preserving statutory financial records (e.g. tax invoices retained under legal obligation override erasure cleanly).",
    "keyPoints": [
      "Verify requester identity rigorously before exporting or deleting PII",
      "Use saga/workflow orchestration to coordinate all domain services within the 30-day SLA",
      "Use crypto-shredding or tombstones for immutable event logs and backups",
      "Handle legal retention exceptions (e.g. tax/AML records) via explicit policy rules"
    ],
    "tags": [
      "GDPR",
      "DSAR",
      "Privacy",
      "Event-Driven"
    ]
  },
  {
    "id": "sec-90",
    "title": "Data Pseudonymization vs Anonymization under GDPR",
    "category": "Compliance & Privacy",
    "difficulty": "Medium",
    "question": "Explain the legal and technical difference between Pseudonymization and Anonymization under GDPR, and why naive hashing fails anonymization.",
    "answer": "1. Pseudonymization (Still Personal Data under GDPR!):\nReplaces direct identifiers (`name`, `email`) with pseudonyms/tokens (`user_uuid`, HMAC-SHA256 with a secret key). The data CAN be re-identified using additional lookup tables or keys, so full GDPR rules still apply (though it reduces breach risk).\n2. Anonymization (Outside GDPR Scope):\nIrreversibly strips all direct AND indirect identifiers so re-identification is impossible by any reasonable means.\n\nWhy Naive Hashing Fails:\n`SHA256(email)` or `SHA256(phone)` is trivially reversed via dictionary/rainbow attacks over predictable inputs! True anonymization requires k-anonymity (generalizing quasi-identifiers like ZIP + DOB + gender), l-diversity, differential privacy noise, or irreversible aggregation.",
    "keyPoints": [
      "Pseudonymized data remains regulated personal data under GDPR",
      "Plain SHA-256 hashing of emails/phones is easily reversed and is NOT anonymization",
      "True anonymization irreversibly prevents re-identification even with auxiliary datasets",
      "Apply k-anonymity, generalization, and differential privacy for analytics datasets"
    ],
    "tags": [
      "GDPR",
      "Anonymization",
      "Pseudonymization",
      "Privacy"
    ]
  },
  {
    "id": "sec-91",
    "title": "Tamper-Proof Audit Logging with Cryptographic Hashes",
    "category": "Compliance & Privacy",
    "difficulty": "Hard",
    "question": "How do you design a tamper-evident audit logging system for financial or IAM operations where even a compromised DB admin cannot silently alter past logs?",
    "answer": "Design:\n1. Hash-Chained Append-Only Ledger:\nEach audit entry `i` computes `hash_i = SHA256(hash_{i-1} || canonical_payload_i || timestamp_i)`. Modifying or deleting any historical row invalidates every subsequent hash in the chain.\n2. Periodic External Anchoring (Merkle Roots): Every `N` records or 5 minutes, compute a Merkle root of the batch, sign it with an HSM/KMS key, and write the root to an independent WORM store (e.g. AWS S3 Object Lock Compliance Mode / GCP Bucket Lock).\n3. Separation of Duties: Application servers only have append permissions to the log collector; log verification jobs continuously audit chain continuity and alert immediately on mismatches.",
    "keyPoints": [
      "Hash-chaining links each log entry to its predecessor so silent edits break verification",
      "Signing periodic Merkle roots and writing to WORM storage prevents truncation attacks",
      "Enforce strict separation of duties between log writers and storage admins",
      "Continuously run background auditors to verify cryptographic chain integrity"
    ],
    "tags": [
      "Audit Logging",
      "Merkle Tree",
      "WORM",
      "Compliance"
    ]
  },
  {
    "id": "sec-92",
    "title": "SIEM Integration: Log Aggregation, Splunk, and Threat Detection",
    "category": "Compliance & Privacy",
    "difficulty": "Medium",
    "question": "How do SIEM platforms (Splunk, Datadog Cloud SIEM, Microsoft Sentinel) normalize logs and correlate multi-stage attacks?",
    "answer": "SIEM Pipeline:\n1. Collection & Normalization: Ingest logs from IdPs (Auth0/Okta), CloudTrail, Kubernetes audit logs, WAF, and firewalls into a unified schema (ECS / OCSF) so queries work across vendors.\n2. Enrichment: Tag events with Threat Intel (malicious IPs, Tor nodes), GeoIP, and asset criticality.\n3. Correlation Rules & UEBA:\nInstead of noisy single-event alerts, SIEM rules correlate sequences\u2014e.g. `Impossible Travel Login` -> `New MFA Factor Enrolled` -> `API Key Created` within 10 minutes -> High-Severity PagerDuty alert.\n4. Retention & Forensics: Keep hot searchable indexes for 30-90 days and cold archived logs in S3/GCS for 1-7 years.",
    "keyPoints": [
      "Normalize heterogeneous security logs into common schemas like OCSF or ECS",
      "Enrich events with threat intelligence feeds and asset sensitivity context",
      "Correlate multi-step event sequences rather than alerting on noisy single events",
      "Maintain immutable cold log retention to support post-incident forensics"
    ],
    "tags": [
      "SIEM",
      "Threat Detection",
      "Observability",
      "Security"
    ]
  },
  {
    "id": "sec-93",
    "title": "Automated Security Synthetic Checks in CI/CD Pipelines",
    "category": "Cloud & DevSecOps",
    "difficulty": "Medium",
    "question": "How do continuous security synthetic checks validate IAM, TLS, and WAF protections in production and post-deployment pipelines?",
    "answer": "What Synthetic Security Checks Test:\nUnlike functional uptime pings, security synthetics probe live defenses continuously and after every deploy:\n1. Auth Boundary Probes: Send unauthenticated, expired-JWT, and wrong-audience requests to protected endpoints\u2014assert `401/403` (never `200`/`500`).\n2. Security Header & TLS Checks: Assert `HSTS`, `CSP`, `X-Content-Type-Options`, valid cert expiry (>14 days), and disabled weak TLS 1.0/1.1 ciphers.\n3. WAF & Rate-Limit Canary: Probe harmless test payloads (e.g. dummy SQLi string on a canary route) and verify WAF blocks + alerts fire.\n4. IdP Login Smoke Test: Synthetic headless flow verifies login/token exchange latency and error rates without using real user accounts.",
    "keyPoints": [
      "Security synthetics catch accidental auth-middleware removals or header regressions immediately",
      "Assert 401/403 on expired, tampered, or missing-scope tokens post-deployment",
      "Monitor TLS certificate expiry, cipher suites, and CORS policies continuously",
      "Keep synthetic test credentials isolated in dedicated, least-privilege test tenants"
    ],
    "tags": [
      "Synthetic Checks",
      "CI/CD",
      "IAM",
      "DevSecOps"
    ]
  },
  {
    "id": "sec-94",
    "title": "Security-Event Monitoring: Auth0 Log Streaming to Datadog",
    "category": "Cloud & DevSecOps",
    "difficulty": "Medium",
    "question": "What identity telemetry signals should be streamed from an IdP (e.g. Auth0) to Datadog/SIEM, and what anomaly alerts should you configure?",
    "answer": "Architecture:\nUse native EventBridge / HTTP Webhook Log Streaming (push rather than polling `/api/v2/logs` to avoid management API rate limits) into Datadog.\n\nCritical Signals & Alerts:\n1. Authentication Anomalies: Spike in `f` (failed logins) or `fu` (invalid user) indicating credential stuffing or account enumeration.\n2. Rate-Limit & Quota Exhaustion: `limit_wc` / `limit_mu` / `429` events signaling M2M token storm or brute force.\n3. Admin & Config Changes (`sapi`): Alert immediately on new Auth0 Action deployments, connection edits, or admin role grants.\n4. Token & Signup Abuse: Drop in signup-to-verification ratio or spike in blocked disposable-email / breached-password events.",
    "keyPoints": [
      "Use streaming log sinks (EventBridge/Webhook) instead of polling Management APIs",
      "Alert on spikes in failed logins, rate limits (429), and blocked signup fraud",
      "Treat any IdP tenant configuration or Action change as a high-priority audit alert",
      "Build dashboards tracking login latency, token refresh volume, and MFA step-up rates"
    ],
    "tags": [
      "Auth0",
      "Datadog",
      "Security Monitoring",
      "Observability"
    ]
  },
  {
    "id": "sec-95",
    "title": "Zero Trust Architecture: NIST 800-207 Tenets",
    "category": "Cloud & DevSecOps",
    "difficulty": "Hard",
    "question": "Explain the core tenets of NIST SP 800-207 Zero Trust Architecture and how they translate to cloud-native microservices.",
    "answer": "Core Principle: 'Never trust, always verify'\u2014network location (being inside a corporate VPN or Kubernetes VPC) grants ZERO implicit trust.\n\nCloud-Native Implementation:\n1. Strong Workload & User Identity: Every request carries BOTH a cryptographically verified user/caller JWT and workload mTLS identity (SPIFFE).\n2. Per-Request Policy Evaluation: Policy Enforcement Points (Envoy/Gateway) + PDP (OPA) authorize every call dynamically using identity, device posture, and context.\n3. Microsegmentation: Default-deny Kubernetes `NetworkPolicies` and VPC security groups limit lateral movement.\n4. Assume Breach: Encrypt all data in transit (mTLS) and at rest, rotate short-lived credentials, and log every decision.",
    "keyPoints": [
      "Eliminates implicit trust based on internal network location or VPN access",
      "Requires explicit authentication and authorization for every request",
      "Combines workload mTLS (SPIFFE) with user identity (OIDC) and OPA policies",
      "Limits blast radius via microsegmentation, least privilege, and short-lived credentials"
    ],
    "tags": [
      "Zero Trust",
      "NIST 800-207",
      "mTLS",
      "Architecture"
    ]
  },
  {
    "id": "sec-96",
    "title": "API Gateways as Policy Enforcement Points for mTLS",
    "category": "Security & Networking",
    "difficulty": "Medium",
    "question": "How does an API Gateway act as a Policy Enforcement Point (PEP) for Mutual TLS (mTLS) in B2B partner APIs and service meshes?",
    "answer": "mTLS Gateway Architecture:\n1. TLS Handshake & Client Cert Verification: Gateway (Envoy/NGINX/Cloud Load Balancer) presents its server cert AND requests the client's X.509 certificate, validating it against a pinned Partner CA trust store + CRL/OCSP revocation status.\n2. Identity Extraction & Forwarding: Gateway extracts verified client certificate attributes (`SAN`, `CN`, `SHA-256 thumbprint`) and forwards them via trusted internal headers (`X-Forwarded-Client-Cert` / `XFCC`)\u2014stripping any client-supplied `XFCC` headers on ingress!\n3. Policy Enforcement: Gateway / OPA validates that the certificate `CN`/`SAN` matches the OAuth `client_id` before routing upstream.",
    "keyPoints": [
      "Gateway terminates mTLS and verifies client certs against trusted CAs and CRL/OCSP",
      "Always strip untrusted incoming X-Forwarded-Client-Cert headers at the edge",
      "Bind extracted certificate identity to OAuth client_id in policy checks",
      "Decouples TLS certificate parsing from downstream business microservices"
    ],
    "tags": [
      "mTLS",
      "API Gateway",
      "PEP",
      "Envoy"
    ]
  },
  {
    "id": "sec-97",
    "title": "Content Security Policy (CSP) Bypass via JSONP Endpoints",
    "category": "Web & API Security",
    "difficulty": "Medium",
    "question": "How can allowlisting broad CDN domains or legacy JSONP endpoints in a `Content-Security-Policy` allow attackers to bypass XSS protections?",
    "answer": "The Bypass:\nSuppose a site sets `Content-Security-Policy: script-src 'self' https://accounts.google.com https://cdn.jsdelivr.net;`.\nIf `accounts.google.com` or `cdn.jsdelivr.net` hosts ANY legacy JSONP endpoint (`/api?callback=alert(1)//`) or vulnerable JS library (e.g. AngularJS template gadgets), an attacker with an HTML injection flaw writes `<script src=\"https://trusted-cdn.com/jsonp?callback=stealCookies\"></script>`. The browser sees the domain is allowlisted and executes the attacker's JS!\n\nDefense:\nAdopt **Strict CSP** using cryptographic nonces (`'nonce-<random>' 'strict-dynamic'`) + `object-src 'none'; base-uri 'none';` instead of domain allowlists.",
    "keyPoints": [
      "Domain-based CSP allowlists can be bypassed via JSONP endpoints or hosted Angular/JS libraries",
      "Nonce-based Strict CSP ('nonce-...' 'strict-dynamic') eliminates trust in broad CDN domains",
      "Always include object-src 'none' and base-uri 'none' to prevent gadget fallbacks",
      "Audit and retire legacy JSONP endpoints across all hosted domains"
    ],
    "tags": [
      "CSP",
      "XSS",
      "JSONP",
      "Web Security"
    ]
  },
  {
    "id": "sec-98",
    "title": "Subresource Integrity (SRI) for Third-Party CDN Scripts",
    "category": "Web & API Security",
    "difficulty": "Easy",
    "question": "How does Subresource Integrity (SRI) protect web applications if a third-party CDN is compromised?",
    "answer": "Mechanics:\nHTML `<script>` or `<link>` tags include an `integrity` attribute carrying the cryptographic hash of the exact expected file:\n```html\n<script src=\"https://cdn.example.com/lib.min.js\"\n        integrity=\"sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC\"\n        crossorigin=\"anonymous\"></script>\n```\nBefore executing the downloaded script, the browser computes its SHA-384 hash. If the CDN was hacked (like the Polyfill.io supply-chain incident) and the script was altered by even 1 bit, the browser refuses to execute it!\n\nNote: Use pinned version URLs (never `/latest`) with SRI, or self-host third-party assets entirely.",
    "keyPoints": [
      "SRI verifies a cryptographic SHA-256/384/512 hash before executing CDN scripts",
      "Prevents malicious script injection if an external CDN is compromised",
      "Requires crossorigin='anonymous' and CORS headers on the CDN response",
      "Never pair SRI with unpinned /latest URLs that break whenever assets update"
    ],
    "tags": [
      "SRI",
      "Supply Chain",
      "CDN",
      "Web Security"
    ]
  },
  {
    "id": "sec-99",
    "title": "API Key Rotation and Scoping Strategies",
    "category": "Web & API Security",
    "difficulty": "Medium",
    "question": "How do you design an API Key system supporting zero-downtime key rotation, least-privilege scoping, and fast leak detection?",
    "answer": "Design Best Practices:\n1. Prefix + High Entropy + Hashed Storage: Format keys with an identifiable prefix (`sk_live_<random_256bit>`) so scanners (GitHub Secret Scanning) auto-detect leaks. Store ONLY `HMAC-SHA256(key)` or `SHA-256(key)` in the database\u2014never plaintext.\n2. Zero-Downtime Dual-Key Rotation: Support >=2 active keys per client simultaneously with an explicit grace/expiration window so clients deploy the new key before revoking the old key.\n3. Scoping & Restrictions: Bind API keys to specific scopes (`read:metrics`), IP CIDRs, or HTTP referrers, and expose last-used timestamps for safe pruning.",
    "keyPoints": [
      "Use recognizable prefixes (e.g. sk_live_) to enable automated Git secret scanning",
      "Store only cryptographic hashes of API keys in the database, never plaintext",
      "Allow overlapping dual keys during rotation for zero-downtime cutovers",
      "Restrict keys by scopes, IP allowlists, and mandatory expiration policies"
    ],
    "tags": [
      "API Keys",
      "Key Rotation",
      "Secrets",
      "API Security"
    ]
  },
  {
    "id": "sec-100",
    "title": "OAuth 2.0 Security Best Current Practice (BCP) RFC 6819 Update",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Hard",
    "question": "What major changes did the modern OAuth 2.0 Security Best Current Practice (RFC 9700, updating RFC 6819) introduce regarding Implicit Flow, ROPC, and PKCE?",
    "answer": "Key Mandates of the OAuth 2.0 Security BCP:\n1. Deprecate Implicit Flow (`response_type=token`): Tokens in URL fragments leak via browser history, referrer headers, and XSS. Use Authorization Code + PKCE instead.\n2. Disallow Resource Owner Password Credentials (ROPC): Passing user passwords directly to client apps breaks MFA, SSO, and increases phishing habits.\n3. PKCE Mandatory for ALL Clients: Even confidential clients must use PKCE (S256) to prevent code injection/CSRF.\n4. Exact Redirect URI Matching: No wildcards or partial substring matching.\n5. Sender-Constrained Tokens or Refresh Token Rotation: Use DPoP/mTLS or single-use rotating refresh tokens for public clients.",
    "keyPoints": [
      "Deprecates Implicit Flow and Resource Owner Password Credentials (ROPC) grants",
      "Mandates Authorization Code Flow + PKCE (S256) for both public and confidential clients",
      "Requires exact string matching for redirect_uri registration (no wildcards)",
      "Recommends sender-constrained tokens (mTLS/DPoP) or refresh token rotation"
    ],
    "tags": [
      "OAuth2",
      "Security BCP",
      "PKCE",
      "OIDC"
    ]
  },
  {
    "id": "sec-101",
    "title": "OpenID Foundation Financial-Grade API (FAPI) Profile",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Hard",
    "question": "What stricter security controls does the Financial-Grade API (FAPI 1.0 / 2.0) profile enforce on top of standard OAuth 2.0 and OIDC?",
    "answer": "FAPI Controls for High-Value APIs (OpenBanking, Healthcare, Payments):\n1. Sender-Constrained Tokens Mandatory: Access tokens MUST be bound to client keys via mTLS (RFC 8705) or DPoP (RFC 9449)\u2014stolen bearer tokens are useless!\n2. Pushed Authorization Requests (PAR): All auth params pushed over authenticated back-channel.\n3. Signed / Encrypted Requests & Responses: JAR (JWT-Secured Authorization Request) and JARM (JWT-Secured Authorization Response Mode) prevent front-channel tampering.\n4. Strong Crypto & PKCE: PKCE `S256` mandatory; weak TLS/RSA-PKCS1v1.5 banned (`PS256`/`ES256`/`EdDSA` required).",
    "keyPoints": [
      "Mandates sender-constrained tokens (mTLS or DPoP) to stop bearer token replay",
      "Requires Pushed Authorization Requests (PAR) and PKCE S256",
      "Protects front-channel parameters via signed requests (JAR) and responses (JARM)",
      "Restricts signing algorithms to modern choices like PS256, ES256, and EdDSA"
    ],
    "tags": [
      "FAPI",
      "OAuth2",
      "OpenBanking",
      "mTLS",
      "DPoP"
    ]
  },
  {
    "id": "sec-102",
    "title": "Mutual TLS Client Certificate-Bound Access Tokens (RFC 8705)",
    "category": "OAuth 2.0 & OIDC",
    "difficulty": "Hard",
    "question": "How do Mutual TLS Client Certificate-Bound Access Tokens (RFC 8705) prevent stolen bearer token replay attacks?",
    "answer": "Problem with Bearer Tokens:\nAnyone possessing a standard Bearer JWT can replay it from any machine until it expires.\n\nRFC 8705 Proof-of-Possession:\n1. Client authenticates to `/token` over mTLS using its client X.509 certificate.\n2. Authorization Server computes the SHA-256 thumbprint of the client certificate and embeds it in the JWT `cnf` (confirmation) claim:\n`\"cnf\": { \"x5t#S256\": \"bwc4JK-ESC0...\" }`.\n3. When the client calls a Resource Server over mTLS, the gateway compares `SHA256(presented_tls_cert)` against `jwt.cnf['x5t#S256']`. Even if an attacker steals the JWT, they cannot replay it without the client's TLS private key!",
    "keyPoints": [
      "Binds OAuth access tokens to a specific X.509 certificate thumbprint in the cnf claim",
      "Resource servers verify presented mTLS cert thumbprint matches token cnf.x5t#S256",
      "Renders stolen access tokens useless without possession of the client private key",
      "Standardized in RFC 8705 and core to FAPI high-security deployments"
    ],
    "tags": [
      "RFC 8705",
      "mTLS",
      "OAuth2",
      "Zero Trust"
    ]
  },
  {
    "id": "sec-103",
    "title": "Cross-Origin Opener Policy (COOP) and Cross-Origin Embedder Policy (COEP)",
    "category": "Web & API Security",
    "difficulty": "Medium",
    "question": "What attacks do `COOP` and `COEP` headers mitigate, and why are they required for `SharedArrayBuffer` / high-resolution timers?",
    "answer": "Threat Model (Spectre / Cross-Origin Leaks):\nIf a malicious page embeds or pops open your authenticated app in the same OS browser process, transient execution side-channels (`Spectre` using high-res timers) or `window.opener` navigation exploits can leak cross-origin memory.\n\nHeaders:\n- `Cross-Origin-Opener-Policy: same-origin` (COOP): Isolates top-level browsing context into its own process group (`window.opener` becomes null across origins, stopping XS-Leaks and tabnabbing).\n- `Cross-Origin-Embedder-Policy: require-corp` (COEP): Prevents loading cross-origin resources unless they explicitly opt in via CORP/CORS.\n- Together (`COOP + COEP`), they enable Cross-Origin Isolation required for `SharedArrayBuffer` (Wasm threads).",
    "keyPoints": [
      "COOP severs window.opener across origins and isolates browser process groups",
      "COEP ensures embedded cross-origin assets explicitly opt into sharing via CORP/CORS",
      "Together they mitigate Spectre side-channels and XS-Leaks",
      "Browser prerequisite for enabling SharedArrayBuffer and WebAssembly multithreading"
    ],
    "tags": [
      "COOP",
      "COEP",
      "Spectre",
      "Browser Security"
    ]
  },
  {
    "id": "sec-104",
    "title": "DNS Rebinding Attacks and HTTP Host Header Validation",
    "category": "Web & API Security",
    "difficulty": "Hard",
    "question": "Explain how DNS Rebinding bypasses browser Same-Origin Policy to attack localhost/internal services, and how `Host` header validation stops it.",
    "answer": "Attack Mechanics:\n1. Victim visits `http://evil.com:8080` (attacker's DNS returns `1.2.3.4` with TTL = 0s).\n2. JS loads on `evil.com:8080`, then pauses 2 seconds and `fetch('/admin')` to the SAME origin `evil.com:8080`.\n3. Browser re-resolves `evil.com`, and attacker's DNS now returns `127.0.0.1` (or `169.254.169.254`)! Because the origin name `evil.com:8080` didn't change, Same-Origin Policy lets JS read internal localhost APIs!\n\nDefenses:\n1. Strict `Host` Header Allowlist: Internal services reject requests whose `Host` header is not `localhost` / expected hostname (`HTTP 400/403`)\u2014because the browser sends `Host: evil.com:8080`!\n2. Require TLS/HTTPS and authentication even on local/internal admin endpoints, plus DNS rebinding filters blocking private RFC1918 answers for public domains.",
    "keyPoints": [
      "DNS Rebinding swaps a public domain's DNS to 127.0.0.1/internal IPs to bypass SOP",
      "Validating HTTP Host headers strictly against expected hostnames stops the attack",
      "Never trust localhost-only binding without authentication and Host validation",
      "Network firewalls/DNS resolvers should block private IP responses from public domains"
    ],
    "tags": [
      "DNS Rebinding",
      "Host Header",
      "SOP",
      "Web Security"
    ]
  },
  {
    "id": "sec-105",
    "title": "Credential Dumping Defense: Mimikatz and LSASS Protection",
    "category": "Account Security",
    "difficulty": "Hard",
    "question": "How does credential dumping target LSASS on Windows endpoints, and what modern OS and architectural controls neutralize it?",
    "answer": "Attack Mechanics:\nOn Windows, `lsass.exe` caches NTLM hashes, Kerberos tickets, and WDigest credentials in memory. Attackers with local admin privileges use tools like Mimikatz to read LSASS memory and move laterally ('Pass-the-Hash' / 'Pass-the-Ticket').\n\nDefenses:\n1. Windows Defender Credential Guard (VBS): Isolates secrets inside a hardware-backed Hyper-V Virtual Secure Mode enclave unreachable even by SYSTEM/Kernel drivers.\n2. Run LSASS as Protected Process Light (`RunAsPPL`) and disable legacy WDigest plaintext caching.\n3. Architectural Mitigation: Eliminate shared local admin passwords (LAPS), use phishing-resistant FIDO2/Cloud Kerberos, and enforce EDR behavioral blocking.",
    "keyPoints": [
      "LSASS holds cached domain tickets/hashes vulnerable to memory dumping if unprotected",
      "Credential Guard isolates secrets in hardware virtualization outside OS kernel reach",
      "Enable RunAsPPL and disable WDigest plaintext credential caching",
      "Pair endpoint hardening with LAPS and EDR to block lateral movement"
    ],
    "tags": [
      "LSASS",
      "Credential Guard",
      "Endpoint Security",
      "Account Security"
    ]
  },
  {
    "id": "sec-106",
    "title": "Honeytokens and Decoy Accounts for Early Breach Detection",
    "category": "Account Security",
    "difficulty": "Medium",
    "question": "How do Honeytokens (canary API keys, decoy service accounts) detect breaches with near-zero false positives?",
    "answer": "Concept:\nLegitimate users and production services NEVER touch a honeytoken. Any access to a honeytoken is a 100% high-confidence indicator of unauthorized reconnaissance or credential theft.\n\nPractical Implementations:\n1. Canary IAM Keys / AWS Tokens: Place fake `.env` or dormant IAM access keys in non-prod configs/repos with CloudTrail alerts on ANY `sts:GetCallerIdentity` or API call.\n2. Decoy DB Records / Canary URLs: Seed synthetic customer rows or admin URLs (`/backup.sql` trap) wired to immediate SIEM/PagerDuty alerts.\n3. Safeguard: Ensure decoy accounts hold ZERO real permissions so attackers cannot leverage them while being tracked.",
    "keyPoints": [
      "Honeytokens yield near-zero false positives because legitimate code never uses them",
      "Canary IAM keys alert immediately on any CloudTrail/API usage attempt",
      "Always grant decoy accounts zero real permissions to avoid introducing risk",
      "Provides early breach detection during attacker reconnaissance before exfiltration"
    ],
    "tags": [
      "Honeytokens",
      "Deception",
      "Threat Detection",
      "Account Security"
    ]
  },
  {
    "id": "sec-107",
    "title": "Threat Modeling with STRIDE and DREAD Methodologies",
    "category": "Cloud & DevSecOps",
    "difficulty": "Medium",
    "question": "How do engineering teams apply STRIDE during architecture design reviews, and why is DREAD often replaced by likelihood/impact matrices?",
    "answer": "STRIDE Categories (per Data-Flow Diagram component):\n- **S**poofing (identity) -> Mitigate with mTLS, OIDC, WebAuthn.\n- **T**ampering (data integrity) -> Mitigate with AEAD, HMAC, WORM logs.\n- **R**epudiation (deniability) -> Mitigate with signed audit logs.\n- **I**nformation Disclosure -> Mitigate with TLS, encryption, least privilege.\n- **D**enial of Service -> Mitigate with rate limits, WAF, autoscaling.\n- **E**levation of Privilege -> Mitigate with RBAC/ABAC, sandboxing.\n\nWhy DREAD Fell Out of Favor: Summing subjective 1-10 scores (Damage, Reproducibility, Exploitability, Affected users, Discoverability) produces inconsistent ratings; modern teams prefer qualitative Likelihood \u00d7 Impact risk matrices tied to concrete mitigations.",
    "keyPoints": [
      "STRIDE systematically identifies threats across Spoofing, Tampering, Repudiation, Info Disclosure, DoS, and EoP",
      "Perform STRIDE on Data-Flow Diagrams (DFDs) before writing code",
      "Maps directly to concrete controls (AuthN, Signatures, Audit, TLS, Quotas, AuthZ)",
      "Replaced subjective DREAD sums with structured Likelihood x Impact risk assessment"
    ],
    "tags": [
      "Threat Modeling",
      "STRIDE",
      "Architecture",
      "DevSecOps"
    ]
  },
  {
    "id": "sec-108",
    "title": "DevSecOps: Shift-Left Security with SAST, DAST, and SCA",
    "category": "Cloud & DevSecOps",
    "difficulty": "Medium",
    "question": "Compare SAST, DAST, and SCA in a modern CI/CD DevSecOps pipeline. Where does each run, and what blind spots does each cover?",
    "answer": "Complementary Testing Layers:\n1. SAST (Static Application Security Testing - Semgrep, SonarQube, CodeQL):\n- Scans source code/AST at PR time without running the app. Catches SQLi, hardcoded patterns, XSS sinks early. Blind spot: cannot see runtime config, authz logic flaws, or IaC drift.\n2. SCA (Software Composition Analysis - Dependabot, Snyk, Trivy):\n- Scans lockfiles (`pom.xml`, `package-lock.json`) for known CVEs and license risks in third-party libraries.\n3. DAST (Dynamic Application Security Testing - OWASP ZAP, Nuclei):\n- Attacks a running staging environment via HTTP to catch runtime headers, CORS misconfigs, and auth bugs that static code scanning misses.",
    "keyPoints": [
      "SAST analyzes source code at PR time; SCA checks third-party dependencies for CVEs",
      "DAST probes live staging apps to catch runtime header, CORS, and deployment bugs",
      "Combine custom Semgrep rules with SCA and DAST for full SDLC coverage",
      "Triage findings by exploitability and reachability to keep CI builds fast and actionable"
    ],
    "tags": [
      "DevSecOps",
      "SAST",
      "DAST",
      "SCA",
      "CI/CD"
    ]
  },
  {
    "id": "sec-109",
    "title": "Container Runtime Security with Falco and eBPF",
    "category": "Cloud & DevSecOps",
    "difficulty": "Hard",
    "question": "How do Falco and eBPF detect container breakouts, reverse shells, and unexpected file reads in Kubernetes at runtime without sidecar overhead?",
    "answer": "eBPF Architecture:\nInstead of slow `ptrace` wrappers or invasive kernel modules, Falco attaches sandboxed **eBPF programs** directly to Linux kernel tracepoints/syscalls (`execve`, `openat`, `connect`) across the host node.\n\nDetection Rules:\n- Alert immediately if a web container spawns `/bin/sh` or `curl` (reverse shell).\n- Alert on reads to `/etc/shadow` or `/var/run/secrets/kubernetes.io/serviceaccount/token` by unexpected binaries.\n- Alert on outbound connections to crypto-mining pools or unexpected C2 IPs.\nActions stream to SIEM/Slack or trigger automated pod isolation/termination.",
    "keyPoints": [
      "eBPF observes Linux syscalls in kernel space with minimal CPU overhead",
      "Detects live container shells, credential file reads, and unexpected outbound sockets",
      "Operates as a host DaemonSet covering all pods without per-container sidecars",
      "Integrates with SIEM and Kubernetes controllers for automated containment"
    ],
    "tags": [
      "Falco",
      "eBPF",
      "Runtime Security",
      "Kubernetes"
    ]
  },
  {
    "id": "sec-110",
    "title": "Cloud Security Posture Management (CSPM) and Drift Detection",
    "category": "Cloud & DevSecOps",
    "difficulty": "Medium",
    "question": "What is Cloud Security Posture Management (CSPM), and how does it work alongside Terraform drift detection to prevent cloud misconfigurations?",
    "answer": "The Problem:\nEven with reviewed Terraform IaC, console hotfixes ('ClickOps') frequently expose public S3 buckets, open `0.0.0.0/0` SSH security groups, or unencrypted RDS instances.\n\nCSPM + Drift Workflow:\n1. Continuous Cloud Inventory Scanning: CSPM (Wiz, AWS Security Hub, Prisma Cloud) queries Cloud APIs continuously against CIS Benchmarks and custom OPA/Rego rules.\n2. IaC Pre-Flight (Checkov / tfsec): Blocks insecure Terraform plans in CI before `apply`.\n3. Scheduled Drift Detection: Automated `terraform plan` jobs detect manual console changes out-of-band, alerting owners and reconciling state via GitOps.",
    "keyPoints": [
      "CSPM continuously audits live cloud resources against CIS and custom security policies",
      "Pre-merge IaC scanning (Checkov/tfsec) prevents misconfigurations before apply",
      "Scheduled Terraform drift detection catches out-of-band console ClickOps changes",
      "Auto-remediation policies immediately lock down critical exposures like public buckets"
    ],
    "tags": [
      "CSPM",
      "Terraform",
      "Drift Detection",
      "Cloud Security"
    ]
  }
];
