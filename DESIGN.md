# Design notes

- Brand: Star Global Academic — "Keep Calm & Graduate Like a Star". RON primary, EUR secondary.
- Polish budget goes to 3 surfaces: the concierge (chat + live cart), the confirmed plan + /order/[id] share page (QR), and the landing entry. Admin is a minimal table.
- Chat/cart state machine (required): empty (starter chips) · sending/streaming (thinking) · optimistic cart mutation · budget-swap · rule-block coaching · confirm gate · confirmed (+QR).
- Shared `ClassPlanSummary` renders BOTH the in-chat confirmed state and the share page.
- EN/RO: cart is language-agnostic; toggle persists; RO strings ~30% longer — reserve width; `Intl.NumberFormat('ro-RO')`.
