# Nabd Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Integrity**: Every user-owned document (`/users/{userId}`, `/users/{userId}/private/wallet`, `/posts/{postId}`, `/stories/{storyId}`, `/liveRooms/{roomId}`, `/clubPosts/{clubPostId}`, `/paymentOrders/{orderId}`) MUST match `request.auth.uid` on creation and preserve ownership immutability on updates.
2. **PII Isolation**: Email addresses, phone numbers, and full card digits are NEVER stored on public `/users/{userId}` documents or `/posts`. Private wallet data (`/users/{userId}/private/wallet`) and `/paymentOrders/{orderId}` are strictly restricted to the owning UID (`isOwner`).
3. **DM Privacy**: `/dmThreads/{threadId}` and `/dmThreads/{threadId}/messages/{messageId}` are restricted strictly to the 2 UIDs in `participantUids`, enforced via Master Gate `get()` on the parent thread.
4. **Comment / Live Message Referential Integrity**: Creating a comment under `/posts/{postId}/comments/{commentId}` or message under `/liveRooms/{roomId}/messages/{messageId}` requires `exists()` on the parent post/liveRoom.
5. **Temporal Integrity & Path Hardening**: Every document ID validated by `isValidId()` (`^[a-zA-Z0-9_-]{1,128}$`), every string has a `.size()` bound, every array has a `.size()` bound, and `createdAt`/`updatedAt` strictly equal `request.time`.

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on Post**: `{ creatorId: "u1", ..., isVerified: true, adminOverride: true }` -> Blocked by `keys().hasOnly(...)`.
2. **Identity Spoofing on Post Create**: Authenticated as `u1`, sending `{ creatorId: "u2", ... }` -> Blocked by `incoming().creatorId == request.auth.uid`.
3. **Unverified Email Write**: Authenticated with `email_verified: false` attempting `create` on `/posts` -> Blocked by `isVerifiedUser()`.
4. **Wallet Ownership Hijack**: User `u1` reading or writing `/users/u2/private/wallet` -> Blocked by `isOwner(userId)`.
5. **Wallet Negative Coin / Poison Type**: Updating `viewerCoins: "unlimited"` or `-500` -> Blocked by `is int && >= 0`.
6. **Payment Order Spoofing**: User `u1` creating `/paymentOrders/o1` with `ownerUid: "u2"` or status `"completed"` forged for another user -> Blocked by `incoming().ownerUid == request.auth.uid`.
7. **DM Thread Snooping (`allow list`)**: User `u3` listing `/dmThreads` without `array-contains` on own UID -> Blocked by `request.auth.uid in resource.data.participantUids`.
8. **DM Message Injection via Missing Master Gate**: User `u3` writing `/dmThreads/t_1_2/messages/m1` -> Blocked by `request.auth.uid in get(...dmThreads/t_1_2).data.participantUids`.
9. **ID Poisoning**: Creating `/posts/<1500_char_string>` or `/posts/bad$id` -> Blocked by `isValidId(postId)`.
10. **Oversized Caption / Denial of Wallet**: Creating post with 50KB caption or 100 hashtags -> Blocked by `caption.size() <= 280` and `hashtags.size() <= 8`.
11. **Immutable Field Tampering**: Updating `post.createdAt` or `post.creatorId` -> Blocked by `incoming().creatorId == existing().creatorId && incoming().createdAt == existing().createdAt`.
12. **Admin Privilege Escalation**: Non-admin user writing `/admins/{uid}` -> Blocked by `allow write: if false`.
