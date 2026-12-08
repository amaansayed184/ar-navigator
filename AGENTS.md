# Project constraints

- The working merged application is this folder, `D:/ipd/ipd27-ar-app`.
- Keep the default mock location at D. J. Sanghvi College: latitude 19.1071, longitude 72.8371. Keep `EXPO_PUBLIC_MOCK_LOCATION=true` unless the user explicitly requests real GPS.
- Do not change the hosted Supabase project, database, schema, records, authentication configuration, credentials, or endpoint settings unless the user explicitly authorizes it. Handle connection failures in local app code; do not bypass authentication or claim that unavailable server data is working.
