# Security

A bug here can put someone in danger, so please **don't open a public issue** for one that leaks location, contacts or vault records, stops an SOS, or gives away the disguise.

Report it privately: on this repository choose **Security**, then **Report a vulnerability**. Say what you did, what happened, and the phone and Android version.

Only the latest release is supported.

## What SHE protects

- Vault records are encrypted with AES-256-GCM. The key comes from the PIN through PBKDF2 (600,000 rounds). A short PIN can still be guessed by someone who copies the phone's storage and has time.
- Contacts, medical card and saved places are **not** encrypted beyond the phone's own lock.
- Loading a map tells OpenFreeMap's server roughly which area is being viewed. Saved areas don't ask again.
- SOS texts are ordinary SMS, which phone companies can read.
