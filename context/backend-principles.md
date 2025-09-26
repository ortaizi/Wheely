# S-Tier Backend Principles for Rolly MVP

The Rolly MVP's backend, while initially simple, must be built on a foundation of scalability, performance, and data integrity to support a rapidly growing community. The principles outlined below prioritize a **Supabase-centric, serverless-first architecture** to maximize development speed while ensuring future-proof scalability.

---

## 1. Foundational Architecture: The Supabase Monolith

The most effective architectural principle for an MVP is **simplicity**. A full-fledged microservices architecture would introduce unnecessary overhead. Instead, Rolly will leverage a **Supabase-centric monolithic architecture**, which provides the benefits of a single, coherent codebase while offering key serverless capabilities for targeted scaling.

* **BaaS as a Monolith:** The core of the Rolly backend is Supabase. It serves as a centralized hub for the database, authentication, storage, and real-time functionality. All frontend-to-backend communication flows through this single service, simplifying development and deployment.
* **Vertical Scaling & Edge Functions:** Custom business logic, such as aggregating reports or calculating confidence scores, should be encapsulated in **Supabase Edge Functions**. These serverless functions, written in TypeScript and distributed globally via a CDN, provide a modular and scalable way to handle specific tasks without needing a separate backend server. They can be triggered by database changes, API calls, or webhooks.
* **Decoupled Communication:** The Next.js frontend interacts with the Supabase API via the client libraries, but sensitive logic is always executed within Edge Functions or PostgreSQL functions. This isolates critical business logic from the client, enhancing security and maintainability.

---

## 2. Data Modeling & Schema Design

An efficient and scalable database is the bedrock of a successful location-based application. The schema must be optimized for both rapid querying and data integrity.

* **Core Tables:** The schema should include three central tables, with a clear separation of concerns:
    * **`places`**: Stores canonical information about each location (name, coordinates, address, category). It should include a `current_accessibility_status` and `confidence_score` column, which are not directly written to by the frontend but are updated via a trigger.
    * **`reports`**: The source of truth for all user-submitted data. This table is append-only for users (`INSERT` only) and stores each report with a timestamp, `place_id`, `user_id`, and `status`. This is crucial for maintaining a full history of contributions.
    * **`users`**: Manages user profiles and stores a `trust_score` which is a server-side value used to weight user reports.

* **Geospatial Indexing with PostGIS:** To support the `Discover Nearby Places` user journey efficiently, the `places` table **must** be equipped with a `geography(POINT)` column and a **GIST index**. This allows for lightning-fast proximity queries and bounding-box searches, which are critical for a map-based app.

---

## 3. API Design: A GraphQL-like Approach via RPC

For a mobile app with dynamic map and detail views, a GraphQL API is ideal to prevent over-fetching and under-fetching. While Supabase's REST API (PostgREST) is powerful, its default structure can be verbose. The S-tier approach is to use a GraphQL-like pattern via **PostgreSQL Functions (RPC)**.

* **Problem:** A traditional REST endpoint for the map view might require fetching the entire `places` table, even if the user only needs a few fields for the map pins.
* **Solution: RPC Functions:** Create specific, server-side PostgreSQL functions that act as well-defined API endpoints for the frontend.
    * **`get_nearby_places(lat, long, distance)`**: This function uses PostGIS to perform a proximity search and returns only the data needed for the map pins (ID, coordinates, and color-coded status).
    * **`get_place_details(place_id)`**: A separate function that joins the `places`, `reports`, and `photos` tables to return a single, comprehensive object for the `Place Detail Card`. This mirrors a GraphQL query that gets all nested data in one call.

---

## 4. Location-Based Queries & Real-time Updates

* **Proximity Search:** The **`ST_DWithin`** function in PostGIS is the workhorse for the `Launch & Discover` feature. It efficiently filters locations based on a user's coordinates and a specified radius. The `GIST index` on the `geography` column ensures this query remains fast even with millions of places.
* **Automated Aggregation with Triggers:** The `current_accessibility_status` and `confidence_score` on the `places` table should not be calculated on every request. Instead, use a **PostgreSQL Trigger** on the `reports` table.
    1.  When a new report is inserted, the trigger fires.
    2.  The trigger invokes a stored procedure or Edge Function.
    3.  This function re-calculates the weighted average for the `confidence_score` and updates the `current_accessibility_status` for the relevant `place_id`.
* **Real-time with Supabase Realtime:** For the `Real-time updates` MVP feature, leverage Supabase's built-in Realtime subscriptions. The frontend can subscribe to changes on the `places` table, so when the trigger-based aggregation updates a place's status, the change is instantly broadcast to all subscribed clients, causing the map pins to change color immediately.

---

## 5. Security, Data Integrity, & Trust

The integrity of Rolly's data is paramount, as the app is a tool for a vulnerable population. The backend must enforce a strict, trust-based security model.

* **Row-Level Security (RLS):** This is the single most important security principle for Rolly. It must be enabled on every table (`places`, `reports`, `users`, `storage`). RLS policies, based on the user's authenticated ID (`auth.uid()`), will ensure:
    * A user can only read their own profile data.
    * A user can only `INSERT` into the `reports` table with their own `user_id`.
    * Users cannot `UPDATE` or `DELETE` other people's reports.
* **Server-Side Trust Logic:** The `confidence_score` and the `user_trust_score` are the backbone of data integrity.
    * The `user_trust_score` is a server-side value, never modifiable by the client. It increases with each valid, non-disputed report.
    * The `confidence_badge` is calculated using a **weighted aggregation** of all reports for a specific place, where each report's vote is weighted by the submitting user's `trust_score`. A simple algorithm would be: `SUM(report_status_value * user_trust_score) / SUM(user_trust_score)`.
* **Secure File Uploads:** All user-submitted photos must be uploaded to a Supabase Storage bucket with strict RLS policies, ensuring a user can only upload to a folder that corresponds to their `user_id` and cannot access files uploaded by others. Filenames must be randomized and UUID-based.

---

## Summary

By adopting these principles, the Rolly MVP's backend will be a robust, scalable, and trustworthy platform. It leverages the power of BaaS to accelerate development while implementing best-practice architectural patterns and database-level security. This framework ensures that the app not only works flawlessly but also protects its community and the integrity of its data from day one.