# Security Specification — Personal Finance App

## 1. Data Invariants
1. **Strict User Isolation**: Every collection and subcollection lives under `/users/{userId}` and requires `request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`. No user can read, list, create, update, or delete another user's records.
2. **Master Gate Parent Existence**: Subcollections (`incomes`, `expenses`, `categories`, `plans`, `goals`, `contributions`, `learning`) verify parent user document existence via `exists(/databases/$(database)/documents/users/$(userId))`.
3. **Referential Integrity on Contributions**: An `InvestmentContribution` cannot be created unless its referenced `goalId` exists under `/users/$(userId)/goals/$(incoming().goalId)`.
4. **Immutable Ownership & Timestamps**: `uid` / `userId` and `createdAt` cannot be modified after creation (`createdAt == existing().createdAt`). `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Bounded Payloads & Strict Schemas**: Every string has `.size()` bounds, every numeric amount is strictly validated (`amount > 0`), and every `keys().hasOnly(...)` & `affectedKeys().hasOnly(...)` blocks shadow fields.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-User Read/Write**: User B attempts `get` or `list` on `/users/userA/expenses`.
2. **Unverified Email Spoof**: Request with `email_verified: false` tries to create `/users/userA`.
3. **Identity Spoofing in Body**: User A creates `/users/userA/incomes/inc1` with `userId: "userB"`.
4. **Shadow Field Injection**: User A creates `/users/userA/expenses/exp1` adding extra field `isAdmin: true`.
5. **Path Variable Poisoning**: User A writes to `/users/userA/expenses/invalid$id*with#chars`.
6. **Negative or Zero Amount**: User A creates an expense with `amount: -500` or `amount: 0`.
7. **Timestamp Forgery**: User A creates an income with backdated `createdAt` not equal to `request.time`.
8. **Immutable Field Tampering**: User A updates an expense attempting to change `createdAt` or `userId`.
9. **Orphaned Contribution**: User A creates `/users/userA/contributions/c1` referencing non-existent `goalId: "fake_goal"`.
10. **Oversized String Exhaustion**: User A submits `description` with 5,000 characters (> 200 char limit).
11. **Invalid Date Format**: User A submits `date: "12/31/2026"` instead of `YYYY-MM-DD`.
12. **Unbounded Allocation Array**: User A submits a plan with 50 allocation items (> 20 max) or invalid element type.
