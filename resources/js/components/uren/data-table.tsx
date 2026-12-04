import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import DeleteHourEntryDialog from '@/components/uren/delete-hour-entry-dialog';
import HourEntryDialog from '@/components/uren/hour-entry-dialog';
import { downloadHourEntriesCsv } from '@/lib/hour-entry-csv';
import { filterHourEntries, type HourFilters } from '@/lib/hour-entry-filters';
import { type Baan } from '@/types/baan';
import { type HourEntry } from '@/types/hour-entry';
import {
    createColumnHelper,
    createPaginatedRowModel,
    createSortedRowModel,
    rowPaginationFeature,
    rowSortingFeature,
    sortFn_basic,
    sortFn_text,
    tableFeatures,
    useTable,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, Download, SlidersHorizontal } from 'lucide-react';
import { useId, useMemo, useState } from 'react';

const currency = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });
const dateFormat = new Intl.DateTimeFormat('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric' });

function formatDate(value: string): string {
    const [year, month, day] = value.split('-').map(Number);

    return dateFormat.format(new Date(year, month - 1, day));
}

function formatDuration(minutes: number): string {
    return `${Math.floor(minutes / 60)}u ${String(minutes % 60).padStart(2, '0')}m`;
}

const features = tableFeatures({
    rowSortingFeature,
    rowPaginationFeature,
    sortedRowModel: createSortedRowModel(),
    paginatedRowModel: createPaginatedRowModel(),
    sortFns: { basic: sortFn_basic, text: sortFn_text },
});
const helper = createColumnHelper<typeof features, HourEntry>();
const columns = helper.columns([
    helper.accessor('work_date', {
        header: 'Datum',
        sortFn: 'text',
        cell: ({ getValue }) => formatDate(getValue()),
    }),
    helper.accessor('baan_name', {
        header: 'Baan',
        sortFn: 'text',
        cell: ({ getValue }) => (
            <span className="block max-w-[14rem] truncate" title={getValue()}>
                {getValue()}
            </span>
        ),
    }),
    helper.accessor((entry) => entry.approval_status_label ?? '', {
        id: 'approval_status',
        header: 'Status',
        sortFn: 'text',
        cell: ({ row }) =>
            row.original.is_company_entry ? (
                <span>{row.original.approval_status_label}</span>
            ) : (
                <span className="text-muted-foreground">-</span>
            ),
    }),
    helper.accessor('start_time', { header: 'Begin', sortFn: 'text' }),
    helper.accessor('end_time', {
        header: 'Einde',
        sortFn: 'text',
        cell: ({ row, getValue }) => (
            <span>
                {getValue()}
                {getValue() < row.original.start_time && <span className="text-muted-foreground ml-1 text-xs">(+1 dag)</span>}
            </span>
        ),
    }),
    helper.accessor('break_minutes', { header: 'Pauze', sortFn: 'basic', cell: ({ getValue }) => `${getValue()} min` }),
    helper.accessor('duration_minutes', {
        header: 'Gewerkt',
        sortFn: 'basic',
        cell: ({ getValue }) => (
            <span className="font-medium tabular-nums">
                {Math.floor(getValue() / 60)}u {String(getValue() % 60).padStart(2, '0')}m
            </span>
        ),
    }),
    helper.accessor('earnings_cents', {
        header: 'Verdiensten',
        sortFn: 'basic',
        cell: ({ getValue }) => <span className="font-medium tabular-nums">{currency.format(getValue() / 100)}</span>,
    }),
    helper.accessor('note', {
        header: 'Notitie',
        enableSorting: false,
        cell: ({ getValue }) => {
            const note = getValue();
            if (!note) return <span className="text-muted-foreground">-</span>;

            return (
                <span className="block max-w-[12rem] truncate" title={note}>
                    {note}
                </span>
            );
        },
    }),
]);

export default function HoursDataTable({ entries, banen, today }: { entries: HourEntry[]; banen: Baan[]; today: string }) {
    const fieldId = useId();
    const [filters, setFilters] = useState<HourFilters>({ baanId: '', dateFrom: '', dateTo: '', search: '' });
    const [filtersOpen, setFiltersOpen] = useState(false);
    const {
        entries: filteredEntries,
        totalMinutes,
        totalEarningsCents,
        invalidRange,
    } = useMemo(() => filterHourEntries(entries, filters), [entries, filters]);
    const hasFilters = Object.values(filters).some(Boolean);
    const hasAdvancedFilters = Boolean(filters.baanId || filters.dateFrom || filters.dateTo);
    const table = useTable({ features, data: filteredEntries, columns, getRowId: (entry) => String(entry.id) });

    const baanOptions = (
        <>
            <option value="">Alle banen</option>
            {banen.map((baan) => (
                <option key={baan.id} value={baan.id}>
                    {baan.name}
                </option>
            ))}
            {entries.some((entry) => entry.baan_id === null) && <option value="deleted">Verwijderde banen</option>}
        </>
    );

    return (
        <div className="space-y-4">
            <div className="space-y-3">
                <div className="flex gap-2 md:hidden">
                    <Input
                        id={`${fieldId}-search-mobile`}
                        aria-label="Zoeken"
                        placeholder="Zoek op baan of notitie..."
                        value={filters.search}
                        onChange={(event) => setFilters({ ...filters, search: event.target.value })}
                        className="min-w-0 flex-1"
                    />
                    <Button
                        type="button"
                        variant={hasAdvancedFilters || filtersOpen ? 'default' : 'outline'}
                        size="sm"
                        className="shrink-0"
                        aria-expanded={filtersOpen}
                        aria-controls={`${fieldId}-advanced-filters`}
                        onClick={() => setFiltersOpen((open) => !open)}
                    >
                        <SlidersHorizontal className="size-4" aria-hidden />
                        Filters
                        <ChevronDown className={['size-4 transition-transform', filtersOpen ? 'rotate-180' : ''].join(' ')} aria-hidden />
                    </Button>
                </div>

                {filtersOpen && (
                    <div id={`${fieldId}-advanced-filters`} className="grid gap-3 md:hidden">
                        <div className="grid gap-2">
                            <Label htmlFor={`${fieldId}-from-mobile`}>Vanaf</Label>
                            <Input
                                id={`${fieldId}-from-mobile`}
                                type="date"
                                value={filters.dateFrom}
                                onChange={(event) => setFilters({ ...filters, dateFrom: event.target.value })}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor={`${fieldId}-to-mobile`}>Tot en met</Label>
                            <Input
                                id={`${fieldId}-to-mobile`}
                                type="date"
                                value={filters.dateTo}
                                onChange={(event) => setFilters({ ...filters, dateTo: event.target.value })}
                                aria-invalid={invalidRange}
                                aria-describedby={invalidRange ? `${fieldId}-range-error` : undefined}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor={`${fieldId}-job-mobile`}>Baan</Label>
                            <select
                                id={`${fieldId}-job-mobile`}
                                value={filters.baanId}
                                onChange={(event) => setFilters({ ...filters, baanId: event.target.value })}
                                className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                            >
                                {baanOptions}
                            </select>
                        </div>
                    </div>
                )}

                <div className="hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-4">
                    <div className="grid gap-2">
                        <Label htmlFor={`${fieldId}-from`}>Vanaf</Label>
                        <Input
                            id={`${fieldId}-from`}
                            type="date"
                            value={filters.dateFrom}
                            onChange={(event) => setFilters({ ...filters, dateFrom: event.target.value })}
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor={`${fieldId}-to`}>Tot en met</Label>
                        <Input
                            id={`${fieldId}-to`}
                            type="date"
                            value={filters.dateTo}
                            onChange={(event) => setFilters({ ...filters, dateTo: event.target.value })}
                            aria-invalid={invalidRange}
                            aria-describedby={invalidRange ? `${fieldId}-range-error` : undefined}
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor={`${fieldId}-job`}>Baan</Label>
                        <select
                            id={`${fieldId}-job`}
                            value={filters.baanId}
                            onChange={(event) => setFilters({ ...filters, baanId: event.target.value })}
                            className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                        >
                            {baanOptions}
                        </select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor={`${fieldId}-search`}>Zoeken</Label>
                        <Input
                            id={`${fieldId}-search`}
                            placeholder="Zoek op baan of notitie..."
                            value={filters.search}
                            onChange={(event) => setFilters({ ...filters, search: event.target.value })}
                        />
                    </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    {!invalidRange && (
                        <p className="text-sm" role="status">
                            <span className="font-semibold tabular-nums">{formatDuration(totalMinutes)}</span>
                            <span className="text-muted-foreground"> · </span>
                            <span className="font-semibold tabular-nums">{currency.format(totalEarningsCents / 100)}</span>
                            <span className="text-muted-foreground">
                                {' '}
                                · {filteredEntries.length} {filteredEntries.length === 1 ? 'registratie' : 'registraties'}
                            </span>
                        </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={invalidRange || filteredEntries.length === 0}
                            onClick={() => downloadHourEntriesCsv(filteredEntries)}
                        >
                            <Download className="size-4" aria-hidden />
                            CSV
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!hasFilters}
                            onClick={() => {
                                setFilters({ baanId: '', dateFrom: '', dateTo: '', search: '' });
                                setFiltersOpen(false);
                            }}
                        >
                            Wissen
                        </Button>
                    </div>
                </div>
                {invalidRange && (
                    <p id={`${fieldId}-range-error`} role="alert" className="text-destructive text-sm">
                        De einddatum moet op of na de begindatum liggen.
                    </p>
                )}
            </div>
            {!invalidRange && (
                <>
                    <div className="space-y-3 md:hidden" aria-label="Mijn uren">
                        {table.getRowModel().rows.length ? (
                            table.getRowModel().rows.map((row) => {
                                const entry = row.original;

                                return (
                                    <article key={row.id} className="border-border bg-card space-y-3 rounded-xl border p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0 space-y-1">
                                                <p className="font-medium">{formatDate(entry.work_date)}</p>
                                                <p className="text-muted-foreground truncate text-sm">{entry.baan_name}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-medium tabular-nums">{formatDuration(entry.duration_minutes)}</p>
                                                <p className="text-muted-foreground text-sm tabular-nums">
                                                    {currency.format(entry.earnings_cents / 100)}
                                                </p>
                                            </div>
                                        </div>
                                        <dl className="text-muted-foreground grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                                            <div>
                                                <dt className="sr-only">Tijd</dt>
                                                <dd>
                                                    {entry.start_time}-{entry.end_time}
                                                    {entry.end_time < entry.start_time ? ' (+1)' : ''}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="sr-only">Pauze</dt>
                                                <dd className="text-right">{entry.break_minutes} min pauze</dd>
                                            </div>
                                            {entry.is_company_entry && (
                                                <div className="col-span-2">
                                                    <dt className="sr-only">Status</dt>
                                                    <dd>{entry.approval_status_label}</dd>
                                                </div>
                                            )}
                                            {entry.note && (
                                                <div className="col-span-2">
                                                    <dt className="sr-only">Notitie</dt>
                                                    <dd className="text-foreground [overflow-wrap:anywhere]">{entry.note}</dd>
                                                </div>
                                            )}
                                        </dl>
                                        <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-3">
                                            {entry.can_edit === false ? (
                                                <span className="text-muted-foreground text-xs">Goedgekeurd</span>
                                            ) : (
                                                <>
                                                    <HourEntryDialog entry={entry} banen={banen} today={today} />
                                                    <DeleteHourEntryDialog entry={entry} />
                                                </>
                                            )}
                                        </div>
                                    </article>
                                );
                            })
                        ) : (
                            <p className="text-muted-foreground border-border bg-card rounded-xl border px-4 py-8 text-center text-sm">
                                {entries.length || hasFilters ? 'Geen registraties gevonden.' : 'Je hebt nog geen uren geregistreerd.'}
                            </p>
                        )}
                    </div>

                    <div className="bg-card hidden overflow-hidden rounded-xl border md:block">
                        <Table aria-label="Mijn uren" className="w-full table-fixed">
                            <colgroup>
                                <col className="w-[7.5rem]" />
                                <col />
                                <col className="w-[8.5rem]" />
                                <col className="w-[5rem]" />
                                <col className="w-[5.5rem]" />
                                <col className="w-[5rem]" />
                                <col className="w-[5.5rem]" />
                                <col className="w-[7rem]" />
                                <col className="w-[9rem]" />
                                <col className="w-[5.5rem]" />
                            </colgroup>
                            <TableHeader>
                                {table.getHeaderGroups().map((group) => (
                                    <TableRow key={group.id}>
                                        {group.headers.map((header) => (
                                            <TableHead
                                                key={header.id}
                                                scope="col"
                                                className="px-3"
                                                aria-sort={
                                                    header.column.getIsSorted() === 'asc'
                                                        ? 'ascending'
                                                        : header.column.getIsSorted() === 'desc'
                                                          ? 'descending'
                                                          : 'none'
                                                }
                                            >
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 gap-1 px-1.5 text-xs sm:text-sm"
                                                    onClick={header.column.getToggleSortingHandler()}
                                                >
                                                    <table.FlexRender header={header} />
                                                    {header.column.getIsSorted() === 'asc' ? (
                                                        <ArrowUp aria-hidden="true" />
                                                    ) : header.column.getIsSorted() === 'desc' ? (
                                                        <ArrowDown aria-hidden="true" />
                                                    ) : (
                                                        <ArrowUpDown aria-hidden="true" />
                                                    )}
                                                </Button>
                                            </TableHead>
                                        ))}
                                        <TableHead scope="col" className="px-2">
                                            <span className="sr-only">Acties</span>
                                        </TableHead>
                                    </TableRow>
                                ))}
                            </TableHeader>
                            <TableBody>
                                {table.getRowModel().rows.length ? (
                                    table.getRowModel().rows.map((row) => (
                                        <TableRow key={row.id}>
                                            {row.getAllCells().map((cell) => (
                                                <TableCell key={cell.id} className="px-3 py-3">
                                                    <table.FlexRender cell={cell} />
                                                </TableCell>
                                            ))}
                                            <TableCell className="px-2 py-3 text-right">
                                                {row.original.can_edit === false ? (
                                                    <span className="text-muted-foreground text-xs">Goedgekeurd</span>
                                                ) : (
                                                    <div className="flex items-center justify-end gap-1">
                                                        <HourEntryDialog entry={row.original} banen={banen} today={today} />
                                                        <DeleteHourEntryDialog entry={row.original} />
                                                    </div>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={columns.length + 1} className="text-muted-foreground h-24 text-center">
                                            {entries.length || hasFilters ? 'Geen registraties gevonden.' : 'Je hebt nog geen uren geregistreerd.'}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                    {table.getPageCount() > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={!table.getCanPreviousPage()}
                                onClick={() => table.previousPage()}
                            >
                                Vorige
                            </Button>
                            <span className="text-muted-foreground text-sm">
                                Pagina {table.state.pagination.pageIndex + 1} van {table.getPageCount()}
                            </span>
                            <Button type="button" variant="outline" size="sm" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>
                                Volgende
                            </Button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
