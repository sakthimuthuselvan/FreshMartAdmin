import React from 'react';
import { useReactTable, getCoreRowModel, flexRender } from '@tanstack/react-table';
import { Loader2, Folder } from 'lucide-react';

export default function DataTable({ 
    columns, 
    data, 
    isLoading, 
    renderMobileCard,
    emptyStateIcon: EmptyIcon = Folder,
    emptyStateTitle = 'No records found',
    emptyStateDescription = 'There are no items to display in this list.',
    getRowClassName
}) {
    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel()
    });

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-16 gap-2.5">
                <Loader2 className="animate-spin text-primary" size={28} />
                <p className="text-xs text-brand-muted">Loading details...</p>
            </div>
        );
    }

    if (data.length === 0) {
        return (
            <div className="text-center py-16 space-y-2">
                <EmptyIcon className="mx-auto text-brand-muted" size={36} />
                <h3 className="text-sm font-semibold text-brand-text">{emptyStateTitle}</h3>
                <p className="text-xs text-brand-muted">{emptyStateDescription}</p>
            </div>
        );
    }

    return (
        <>
            {/* Desktop Tabular Grid (Hidden on Mobile) */}
            <div className="hidden md:block overflow-x-auto min-w-full">
                <table className="min-w-full text-left text-xs border-collapse">
                    <thead>
                        {table.getHeaderGroups().map(headerGroup => (
                            <tr key={headerGroup.id} className="border-b border-brand-border text-brand-muted">
                                {headerGroup.headers.map(header => (
                                    <th key={header.id} className="pb-3 font-semibold">
                                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                    </th>
                                ))}
                            </tr>
                        ))}
                    </thead>
                    <tbody className="divide-y divide-brand-border/60">
                        {table.getRowModel().rows.map(row => (
                            <tr 
                                key={row.id} 
                                className={`text-brand-text hover:bg-brand-bg/20 transition-all duration-300 ${
                                    getRowClassName ? getRowClassName(row.original) : ''
                                }`}
                            >
                                {row.getVisibleCells().map(cell => (
                                    <td key={cell.id} className="py-3.5 pr-3">
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Mobile Responsive Card List (Hidden on Desktop) */}
            {renderMobileCard && (
                <div className="grid grid-cols-1 gap-4 md:hidden">
                    {table.getRowModel().rows.map(row => renderMobileCard(row.original))}
                </div>
            )}
        </>
    );
}
