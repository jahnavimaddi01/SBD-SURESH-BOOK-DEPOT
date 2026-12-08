SELECT
    b.id,
    b.title,
    b.isbn,
    b.mrp,
    b.discountPercentage,
    GROUP_CONCAT(DISTINCT bp.businessUnit ORDER BY bp.businessUnit) AS price_units,
    GROUP_CONCAT(DISTINCT s.location ORDER BY s.location) AS stock_locations
FROM Book b
LEFT JOIN BookPrice bp ON bp.bookId = b.id
LEFT JOIN Stock s ON s.bookId = b.id
GROUP BY b.id, b.title, b.isbn, b.mrp, b.discountPercentage
ORDER BY b.title;
