# TrendNest Store — Project Agent Directives

## Database & Frontend Performance Directives
- Always eliminate N+1 queries (use batching, eager loading, joins, or indexed `Map` lookups instead of repeated scans inside loops).
- Add database indexes on frequently searched, filtered, and sorted columns (see `firestore.indexes.json`).
- Cache rarely-changing data (with appropriate invalidation/TTL).
- Lazy-load below-the-fold images (`loading="lazy"`).
- Use optimistic UI updates with automatic rollback on failure.

## UI Micro-Interactions Standard
Whenever building or polishing frontend UIs, consider applying smooth, accessible (respecting `prefers-reduced-motion`) micro-interactions:
1. Search expand
2. Skeleton handoff
3. Tab pill glide
4. Toggle squash
5. Origin-aware menu
6. Magnetic button
7. Button to progress
8. Velocity tilt
9. Hold to confirm
10. Liquid hearts
11. Growing card
12. Shrinking headline
13. Drawn underline
14. Button to tick
15. Gallery stretch
16. Soft shake
17. Tab glide
18. Grey shapes
19. Page slide
20. Curtain
