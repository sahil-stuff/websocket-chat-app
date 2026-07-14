# DI-01 Pre-Merge Validation Report

## 1. Post Schema Audit

**File:** `src/models/Post.js`
**Line:** 212
**Field Definition:**
```javascript
    visibility: {
        type: String,
        enum: ['public', 'members', 'private'],
        default: 'public'
    },
```
**Conclusion:** The schema explicitly uses `visibility`. It does NOT contain a `privacy` field. The valid enum values are `['public', 'members', 'private']`.

---

## 2. Read Path Audit

Tracing where post visibility/privacy is consumed across the codebase:

| Consumer | File | Field Used | Logic |
|---|---|---|---|
| Home Feed | `src/controllers/postController.js` | `visibility` | `visibility: { $in: ['public', 'members'] }` |
| Dashboard Feed | `src/controllers/dashboardController.js` | `visibility` | `visibility: { $in: ['public', 'members'] }` |
| Specific Post | `src/controllers/postController.js` | `privacy` (Bug) | Checks `targetUser.privacy === 'private'` and `targetUser.privacy === 'friends'`. *Note: this seems to check the **user's** privacy settings, not the post's, but it's confusing.* |

**Conclusion:** The feed generators correctly expect `visibility` and look for `'public'` or `'members'`.

---

## 3. Write Path Audit

Tracing where posts are created/updated:

| File | Function | Field Used |
|---|---|---|
| `src/controllers/postController.js` | `createPost` | `visibility` (after DI-01 fix) |
| `client/src/components/posts/CreatePostModal.jsx` | `handleSubmit` | `privacy` (sent to backend) |

**Conclusion:** The backend controller now correctly writes to `visibility`. However, there is a critical value mismatch detailed below.

---

## 4. Compatibility Audit

Will existing documents have `privacy` instead of `visibility`?
Yes. Because Mongoose was running in strict mode (by default) and `privacy` was not in the schema, the field was likely dropped entirely when saving, resulting in `visibility` defaulting to `'public'`. Existing documents in the database will not have a `privacy` field stored, but they will incorrectly have `visibility: 'public'` even if the user selected something else.

**Migration Risk:** Low risk of database schema corruption (strict mode protected the DB), but high risk of privacy leaks (all historical posts intended to be private/friends-only are actually public).

---

## 5. Runtime Contract & Critical Flaw Discovered

The frontend `CreatePostModal.jsx` (Lines 193-207) provides the following privacy options:
`['public', 'friends', 'private']`

The frontend sends this as a `privacy` field in the FormData.

The DI-01 implementation changed `postController.js` to:
`visibility: privacy || 'public'`

**CRITICAL ISSUE:**
If a user selects "Friends Only", the frontend sends `privacy: 'friends'`.
The backend controller sets `postData.visibility = 'friends'`.
The Mongoose `Post` schema restricts `visibility` to `['public', 'members', 'private']`.
**Because `'friends'` is not in the enum, Mongoose validation will fail, and the post creation will throw a 500 error.**

---

## Deliverable Conclusion

DI-01 is **NOT APPROVED FOR MERGE**.

**Reason:** While the key was correctly renamed from `privacy` to `visibility`, an enum value mismatch exists between the frontend and the Mongoose schema. The frontend sends `'friends'`, but the schema expects `'members'`. The backend must map `'friends'` to `'members'` during creation to prevent a `ValidatorError`. 

**Action Required:** Reopen DI-01 to add value mapping logic (`visibility: privacy === 'friends' ? 'members' : (privacy || 'public')`) in `postController.js`.
