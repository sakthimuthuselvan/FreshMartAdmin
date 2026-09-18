/**
 * CSV Helper Utilities for FreshMart Admin Dashboard
 */

/**
 * Trigger browser download for CSV string content
 */
export function downloadCSV(filename, csvString) {
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Generate sample CSV template with category context
 */
export function generateSampleCSV(categories = []) {
    const sampleCategory1 = categories[0]?.name || 'Fresh Vegetables';
    const sampleCategory2 = categories[1]?.name || 'Clothing & Fashion';

    const headers = ['productId', 'name', 'categoryName', 'mrp', 'sellingPrice', 'stock', 'unit', 'brand', 'gender', 'sizes', 'colors', 'description', 'image'];
    const rows = [
        [
            '',
            'Organic Tomato',
            sampleCategory1,
            '50',
            '42',
            '100',
            'kg',
            'Fresh Farm',
            'Unisex',
            '',
            '',
            'Fresh farm organic red tomatoes',
            'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400'
        ],
        [
            '',
            'Cotton Casual T-Shirt',
            sampleCategory2,
            '999',
            '599',
            '50',
            'piece',
            'UrbanStyle',
            'Men',
            'S, M, L, XL',
            'Black, Navy, White',
            '100% Premium Cotton Crewneck T-Shirt',
            'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=400'
        ]
    ];

    const csvLines = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ];

    return csvLines.join('\n');
}

/**
 * Export product catalog to CSV format including unique productId and apparel specs
 */
export function exportCatalogToCSV(products = []) {
    const headers = ['productId', 'name', 'categoryName', 'mrp', 'sellingPrice', 'stock', 'unit', 'brand', 'gender', 'sizes', 'colors', 'description', 'image'];
    
    const rows = products.map(p => [
        p._id || p.id || p.productId || '',
        p.name || '',
        p.categoryId?.name || p.categoryName || '',
        p.mrp ?? 0,
        p.sellingPrice ?? 0,
        p.stock ?? 0,
        p.unit || 'piece',
        p.brand || '',
        p.gender || '',
        Array.isArray(p.sizes) ? p.sizes.join(', ') : (p.sizes || ''),
        Array.isArray(p.colors) ? p.colors.join(', ') : (p.colors || ''),
        p.description || '',
        p.image || ''
    ]);

    const csvLines = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ];

    return csvLines.join('\n');
}

/**
 * Robust Client-side CSV Text Parser
 */
export function parseCSVText(csvText) {
    const lines = [];
    let currentRow = [];
    let currentCell = '';
    let inQuotes = false;

    for (let i = 0; i < csvText.length; i++) {
        const char = csvText[i];
        const nextChar = csvText[i + 1];

        if (char === '"') {
            if (inQuotes && nextChar === '"') {
                currentCell += '"';
                i++; // skip escaped quote
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === ',' && !inQuotes) {
            currentRow.push(currentCell.trim());
            currentCell = '';
        } else if ((char === '\r' || char === '\n') && !inQuotes) {
            if (char === '\r' && nextChar === '\n') i++; // CRLF
            currentRow.push(currentCell.trim());
            if (currentRow.some(cell => cell.length > 0)) {
                lines.push(currentRow);
            }
            currentRow = [];
            currentCell = '';
        } else {
            currentCell += char;
        }
    }

    if (currentCell.length > 0 || currentRow.length > 0) {
        currentRow.push(currentCell.trim());
        if (currentRow.some(cell => cell.length > 0)) {
            lines.push(currentRow);
        }
    }

    if (lines.length === 0) return [];

    // Header row mapping
    const headers = lines[0].map(h => h.toLowerCase().replace(/[^a-z0-9]/gi, ''));
    const resultRows = [];

    for (let r = 1; r < lines.length; r++) {
        const line = lines[r];
        const rowObj = {};
        headers.forEach((header, index) => {
            let key = header;
            if (header === 'productid' || header === 'id' || header === '_id') key = 'productId';
            if (header === 'category' || header === 'categoryname') key = 'categoryName';
            if (header === 'sellingprice' || header === 'price') key = 'sellingPrice';
            
            rowObj[key] = line[index] !== undefined ? line[index] : '';
        });
        resultRows.push(rowObj);
    }

    return resultRows;
}

/**
 * Validate parsed CSV rows against category list and rules
 */
export function validateImportRows(rows = [], categories = []) {
    const categoryNamesLower = new Set(categories.map(c => c.name.toLowerCase().trim()));

    const validated = rows.map((row, idx) => {
        const errors = [];

        const productId = (row.productId || row.id || row._id || '').trim();
        const name = (row.name || '').trim();
        const categoryName = (row.categoryName || '').trim();
        const mrp = Number(row.mrp);
        const sellingPrice = Number(row.sellingPrice);
        const stock = Number(row.stock);
        const unit = ['kg', 'liter', 'piece', 'pack', 'pair', 'g', 'ml'].includes((row.unit || '').toLowerCase()) ? row.unit.toLowerCase() : 'piece';

        const brand = (row.brand || '').trim();
        const gender = (row.gender || '').trim();
        const sizes = Array.isArray(row.sizes) ? row.sizes : (row.sizes ? String(row.sizes).split(',').map(s => s.trim()).filter(Boolean) : []);
        const colors = Array.isArray(row.colors) ? row.colors : (row.colors ? String(row.colors).split(',').map(c => c.trim()).filter(Boolean) : []);

        if (!name) {
            errors.push('Product name is required');
        }

        if (!categoryName) {
            errors.push('Category name is required');
        } else if (!categoryNamesLower.has(categoryName.toLowerCase())) {
            errors.push(`Category '${categoryName}' does not exist in store`);
        }

        if (isNaN(mrp) || mrp < 0) {
            errors.push('MRP must be a valid positive number');
        }

        if (isNaN(sellingPrice) || sellingPrice < 0) {
            errors.push('Selling price must be a valid positive number');
        }

        if (!isNaN(mrp) && !isNaN(sellingPrice) && sellingPrice > mrp) {
            errors.push(`Selling price (₹${sellingPrice}) cannot exceed MRP (₹${mrp})`);
        }

        if (isNaN(stock) || stock < 0 || !Number.isInteger(stock)) {
            errors.push('Stock must be a non-negative integer');
        }

        return {
            rowNumber: idx + 1,
            data: {
                productId,
                name,
                categoryName,
                mrp: isNaN(mrp) ? 0 : mrp,
                sellingPrice: isNaN(sellingPrice) ? 0 : sellingPrice,
                stock: isNaN(stock) ? 0 : stock,
                unit,
                brand,
                gender,
                sizes,
                colors,
                description: (row.description || '').trim(),
                image: (row.image || '').trim()
            },
            isValid: errors.length === 0,
            errors
        };
    });

    const validRows = validated.filter(r => r.isValid).map(r => r.data);
    const errorRows = validated.filter(r => !r.isValid);

    return {
        allRows: validated,
        validRows,
        errorRows,
        totalCount: rows.length,
        validCount: validRows.length,
        errorCount: errorRows.length
    };
}
