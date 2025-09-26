# S-Tier Security Principles for Rolly MVP

Modern applications require a security posture that is proactive, multi-layered, and tailored to the specific risks of the platform. For **Rolly**, a PWA built on Next.js and Supabase, the security principles must prioritize the integrity of user-generated data, the protection of sensitive user information (location, photos), and a robust defense against malicious actors, all while complying with local legal frameworks.

---

## 1. Foundational Architecture & Zero Trust

* **Principle of Least Privilege:** Every component, from the Next.js frontend to the Supabase database, should only have the minimum permissions required to perform its function. No user, service, or process is implicitly trusted.
* **Data Access Layer (DAL):** Isolate database interactions to a dedicated layer. All data fetching and mutation should be handled through well-defined, validated server-side functions or API routes, preventing direct database access from the client.
* **Secure Environment Variables:** Never expose secrets or API keys on the client-side. Use Next.js's built-in environment variable protection (e.g., `NEXT_PUBLIC_` prefix for client-side keys, but using server-side API routes for sensitive operations).
* **Defense-in-Depth:** Implement multiple security controls across the application stack. If one layer fails (e.g., client-side validation), another layer (server-side validation) is there to catch the threat.

**Example:** The Next.js frontend only requests data from server-side Supabase API routes. These routes have specific permissions to read from a single table, rather than the frontend having a direct connection string to the entire database.

---

## 2. Robust Authentication & Row-Level Security (RLS)

* **Server-Side Source of Truth:** All user authentication and authorization must be managed on the server. The client should only ever receive a JWT token and never directly manage user credentials or session state.
* **Comprehensive RLS:** The Rolly MVP's core security is dependent on Supabase's RLS. This must be enabled on every relevant table (`places`, `reports`, `users`, etc.) to enforce strict access policies.
* **Read/Write Segregation:** Implement RLS policies that differentiate between read and write operations. For example, any user can `SELECT` from the `places` table, but only the original user can `UPDATE` or `DELETE` their own report from the `reports` table using policies based on `auth.uid()`.
* **Secure "Trust Score" Logic:** The user's `trust_score` should be an internal, server-side value that is never writable or directly modifiable from the client. RLS policies must prevent users from updating their own or others' scores.

**Example:** A user cannot update a report they didn't create. The RLS policy for the `reports` table's `UPDATE` operation would be `(auth.uid() = user_id)`. This logic is enforced at the database level, not in the application code.

---

## 3. User-Generated Content (UGC) Security

* **Sanitization & Validation:** All user-submitted text (`Optional User Notes`) must be sanitized on the server-side to prevent Cross-Site Scripting (XSS) attacks. Use a library like `DOMPurify` to create a strict allowlist of permitted HTML tags, if any are allowed.
* **Server-Side Data Validation:** Never trust client-side validation. Before inserting data into the `reports` table, validate all fields (`place_id`, `status`, `photo_url`, `note`) on the server to ensure they are in the correct format, type, and within reasonable length limits.
* **AI-Based Content Moderation:** Implement an automated moderation service (e.g., from a cloud provider or third-party API) to scan uploaded photos for nudity, violence, or other inappropriate content before they are made public.
* **Abuse Reporting Mechanism:** Provide a clear and easy-to-use "Report Abuse" button on every place detail card or photo. Each report should trigger an internal review flag to be checked by a human moderator.

**Example:** When a user submits a report, the `note` field is stripped of all HTML and JavaScript tags before being stored in the database, preventing malicious scripts from being executed by other users.

---

## 4. Secure Photo & File Uploads

* **Storage Policies:** Implement RLS on the Supabase Storage bucket itself. This ensures that users can only upload files to their designated folder and cannot view or access files in other users' folders.
* **File Type & Size Validation:** Enforce strict server-side validation on uploaded files to only accept allowed image formats (e.g., JPEG, PNG) and to set a maximum file size. This prevents the upload of malicious executable files or oversized files intended to disrupt service.
* **Anonymization & Security:** Store photos with cryptographically secure, random filenames to prevent users from guessing file URLs. All photo access should be controlled, with the use of a public bucket and `SELECT` RLS policies.
* **Use of Signed URLs:** For any future features involving private or temporary photo access, use Supabase's signed URLs. These are temporary, expiring links that grant read-only access to a specific file, ensuring the link cannot be shared indefinitely.

**Example:** The Supabase Storage policy for the `reports-photos` bucket would be configured to only allow `INSERT` operations where the file path matches the user's ID, such as `/reports-photos/user_id/timestamp.jpg`.

---

## 5. Data Privacy & Legal Compliance

* **Adherence to Israel's PPL Amendment No. 13:** The Rolly MVP must comply with Israel's Protection of Privacy Law (PPL). This includes:
    * **Enhanced Consent:** Obtain explicit and informed consent from users, particularly for the collection of sensitive data like real-time location.
    * **Data Protection Officer (DPO):** The organization operating Rolly may be required to appoint a DPO depending on the size and nature of its data processing.
    * **Data Minimization:** Only collect the data strictly necessary for the app's functionality (e.g., GPS for map functionality, not for long-term tracking).
* **Location Data Anonymization:** Implement a policy to anonymize or aggregate historical GPS data to protect user privacy. Avoid storing a direct, long-term history of a user's movements.
* **Privacy Policy:** Clearly articulate in a user-facing privacy policy what data is collected, how it is used, and what security measures are in place. This is a legal and ethical requirement.

**Example:** The app's onboarding flow explicitly asks for GPS permission and explains that location data is only used to show nearby places and is not permanently stored or linked to a user's identity.

---

## 6. API & Real-time Security

* **API Rate Limiting:** Protect the backend from denial-of-service (DoS) attacks by implementing rate limiting on all public API routes. This prevents a single user or bot from making excessive requests.
* **Real-time RLS:** Supabase Realtime security is also enforced via RLS. Configure policies on the `realtime.messages` table to control which users can subscribe to or broadcast on specific channels.
* **Client-Side Integrity:** Never assume client-side logic is secure. All sensitive calculations, such as the aggregation of `reports` to determine `current accessibility status`, must happen on the server. The client only receives the final, computed status.
* **Secure Communication:** All API communication between the Next.js PWA and Supabase must use HTTPS (SSL/TLS) to prevent man-in-the-middle attacks. This is standard for Supabase but must be confirmed.

**Example:** Supabase RLS is configured to allow a user to subscribe to real-time updates for a specific `place_id`, but only if their `auth.uid()` is present in a list of allowed subscribers.

---

## Summary

By adopting these **S-tier security principles**, the Rolly MVP can build a resilient and trustworthy platform that protects both the integrity of its data and the privacy of its users. This framework ensures:

* **Data Integrity:** The community can trust the accuracy of the accessibility information because the data is protected from tampering and misinformation.
* **User Privacy:** The app handles sensitive location and personal data with care, complying with local and international legal standards.
* **Operational Resilience:** The platform is defended against common cyber threats, ensuring a stable and reliable service for the community.
* **Community Trust:** The transparent and secure architecture fosters confidence, encouraging more contributions and wider adoption.

Implementing this framework from the MVP stage provides a strong foundation for future growth, including organizational logins and verified audits, which can be built upon these core security tenets.