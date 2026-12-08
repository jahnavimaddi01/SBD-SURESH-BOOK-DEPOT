SELECT
    b.id,
    b.title,
    s.location,
    s.quantity,
    s.reservedQty,
    s.packedPendingDispatchQty
FROM Book b
LEFT JOIN Stock s ON s.bookId = b.id
ORDER BY b.id, s.location;
