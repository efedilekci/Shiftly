import RejectHourEntryDialog from '@/components/company/reject-hour-entry-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { FormEvent, useEffect, useState } from 'react';

type Company = {
    id: number;
    name: string;
    slug: string;
    hour_approval_mode: string;
    hour_approval_mode_label: string;
};

type Membership = {
    role: string;
    can_approve_hours: boolean;
};

type HourRow = {
    id: number;
    user_name: string;
    user_email: string | null;
    baan_name: string;
    work_date: string;
    start_time: string;
    end_time: string;
    break_minutes: number;
    duration_minutes: number;
    earnings_cents: number;
    note: string | null;
    approval_status: string;
    approval_status_label: string;
    can_review: boolean;
};

type Filters = {
    status: string;
    date_from: string;
    date_to: string;
    user_id: string;
    baan: string;
};

type FilterOptions = {
    members: { id: number; name: string }[];
    banen: string[];
};

const currency = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });
const dateFormat = new Intl.DateTimeFormat('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric' });

const statusFilters = [
    { value: 'pending', label: 'In afwachting' },
    { value: 'approved', label: 'Goedgekeurd' },
    { value: 'rejected', label: 'Afgewezen' },
    { value: 'all', label: 'Alles' },
] as const;

function formatDuration(minutes: number): string {
    return `${Math.floor(minutes / 60)}u ${String(minutes % 60).padStart(2, '0')}m`;
}

function formatDate(value: string): string {
    const [year, month, day] = value.split('-').map(Number);

    return dateFormat.format(new Date(year, month - 1, day));
}

export default function CompanyHoursIndex({
    company,
    membership,
    filters,
    filterOptions,
    pendingCount,
    entries,
    reviewEntryId = null,
}: {
    company: Company;
    membership: Membership;
    filters: Filters;
    filterOptions: FilterOptions;
    pendingCount: number;
    entries: HourRow[];
    reviewEntryId?: number | null;
}) {
    const { flash } = usePage().props as { flash?: { status?: string | null } };
    const [localFilters, setLocalFilters] = useState(filters);

    useEffect(() => {
        if (!reviewEntryId) {
            return;
        }

        const preferDesktop = window.matchMedia('(min-width: 768px)').matches;
        const row = document.getElementById(
            preferDesktop ? `company-hour-desktop-${reviewEntryId}` : `company-hour-mobile-${reviewEntryId}`,
        );
        row?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, [reviewEntryId]);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: company.name, href: `/bedrijf/${company.slug}` },
        { title: 'Uren', href: `/bedrijf/${company.slug}/uren` },
    ];

    const applyFilters = (next: Partial<Filters>) => {
        const merged = { ...localFilters, ...next };
        setLocalFilters(merged);
        router.get(route('company.hours.index', company.slug), merged, {
            preserveState: true,
            replace: true,
        });
    };

    const submitFilters = (event: FormEvent) => {
        event.preventDefault();
        applyFilters({});
    };

    const clearFilters = () => {
        applyFilters({
            status: membership.can_approve_hours ? 'pending' : 'all',
            date_from: '',
            date_to: '',
            user_id: '',
            baan: '',
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${company.name} · Uren`} />
            <div className="w-full space-y-8 px-5 py-8 sm:px-8 sm:py-10">
                <header className="space-y-2">
                    <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Bedrijfsuren</h1>
                    <p className="text-muted-foreground text-sm">
                        {company.hour_approval_mode_label}
                        {pendingCount > 0 ? ` · ${pendingCount} in afwachting` : ''}
                    </p>
                </header>

                {flash?.status && (
                    <div className="border-border bg-muted/40 rounded-xl border px-4 py-3 text-sm" role="status">
                        {flash.status}
                    </div>
                )}

                {membership.can_approve_hours && pendingCount > 0 && (
                    <div className="border-border bg-muted/40 rounded-xl border px-4 py-3 text-sm" role="status">
                        Er {pendingCount === 1 ? 'staat 1 urenregistratie' : `staan ${pendingCount} urenregistraties`} klaar om te
                        beoordelen.
                    </div>
                )}

                {!membership.can_approve_hours && company.hour_approval_mode !== 'auto' && (
                    <p className="text-muted-foreground text-sm">
                        Jij kunt uren niet goedkeuren. Met de huidige instelling doet alleen de eigenaar dat.
                    </p>
                )}

                <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" role="tablist" aria-label="Filter op status">
                    {statusFilters.map((filter) => {
                        const active = localFilters.status === filter.value;

                        return (
                            <Button
                                key={filter.value}
                                type="button"
                                size="sm"
                                variant={active ? 'default' : 'outline'}
                                className="shrink-0"
                                onClick={() => applyFilters({ status: filter.value })}
                                aria-pressed={active}
                            >
                                {filter.label}
                                {filter.value === 'pending' && pendingCount > 0 ? ` (${pendingCount})` : ''}
                            </Button>
                        );
                    })}
                </div>

                <form onSubmit={submitFilters} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="grid gap-2">
                        <Label htmlFor="date_from">Vanaf</Label>
                        <Input
                            id="date_from"
                            type="date"
                            value={localFilters.date_from}
                            onChange={(event) => setLocalFilters({ ...localFilters, date_from: event.target.value })}
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="date_to">Tot en met</Label>
                        <Input
                            id="date_to"
                            type="date"
                            value={localFilters.date_to}
                            onChange={(event) => setLocalFilters({ ...localFilters, date_to: event.target.value })}
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="user_id">Medewerker</Label>
                        <select
                            id="user_id"
                            value={localFilters.user_id}
                            onChange={(event) => setLocalFilters({ ...localFilters, user_id: event.target.value })}
                            className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                        >
                            <option value="">Iedereen</option>
                            {filterOptions.members.map((member) => (
                                <option key={member.id} value={member.id}>
                                    {member.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="baan">Baan</Label>
                        <select
                            id="baan"
                            value={localFilters.baan}
                            onChange={(event) => setLocalFilters({ ...localFilters, baan: event.target.value })}
                            className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                        >
                            <option value="">Alle banen</option>
                            {filterOptions.banen.map((baan) => (
                                <option key={baan} value={baan}>
                                    {baan}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:col-span-2 xl:col-span-4">
                        <Button type="submit" size="sm">
                            Filters toepassen
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={clearFilters}>
                            Filters wissen
                        </Button>
                    </div>
                </form>

                <div className="space-y-3 md:hidden" aria-label="Bedrijfsuren">
                    {entries.length === 0 ? (
                        <p className="text-muted-foreground border-border bg-card rounded-xl border px-4 py-8 text-center text-sm">
                            Geen uren gevonden voor deze filter.
                        </p>
                    ) : (
                        entries.map((entry) => (
                            <article
                                key={entry.id}
                                id={`company-hour-mobile-${entry.id}`}
                                className={[
                                    'border-border bg-card space-y-3 rounded-xl border p-4',
                                    entry.id === reviewEntryId ? 'ring-foreground/20 ring-2' : '',
                                ].join(' ')}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0 space-y-1">
                                        <p className="font-medium">{formatDate(entry.work_date)}</p>
                                        <p className="truncate text-sm">{entry.user_name}</p>
                                        {entry.user_email && (
                                            <p className="text-muted-foreground truncate text-xs">{entry.user_email}</p>
                                        )}
                                    </div>
                                    <div className="shrink-0 text-right">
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
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="sr-only">Status</dt>
                                        <dd className="text-right">{entry.approval_status_label}</dd>
                                    </div>
                                    <div className="col-span-2">
                                        <dt className="sr-only">Baan</dt>
                                        <dd className="[overflow-wrap:anywhere]">{entry.baan_name}</dd>
                                    </div>
                                    {entry.note && (
                                        <div className="col-span-2">
                                            <dt className="sr-only">Notitie</dt>
                                            <dd className="text-foreground [overflow-wrap:anywhere]">{entry.note}</dd>
                                        </div>
                                    )}
                                </dl>
                                {entry.can_review && (
                                    <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-3">
                                        <Button
                                            size="sm"
                                            onClick={() =>
                                                router.post(route('company.hours.approve', [company.slug, entry.id]), {}, {
                                                    preserveScroll: true,
                                                })
                                            }
                                        >
                                            Goedkeuren
                                        </Button>
                                        <RejectHourEntryDialog
                                            companySlug={company.slug}
                                            entryId={entry.id}
                                            employeeName={entry.user_name}
                                            workDate={formatDate(entry.work_date)}
                                        />
                                    </div>
                                )}
                            </article>
                        ))
                    )}
                </div>

                <div className="bg-card hidden overflow-hidden rounded-xl border md:block">
                    <Table aria-label="Bedrijfsuren">
                        <TableHeader>
                            <TableRow>
                                <TableHead>Datum</TableHead>
                                <TableHead>Medewerker</TableHead>
                                <TableHead>Tijd</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Gewerkt</TableHead>
                                <TableHead className="text-right">Verdiensten</TableHead>
                                <TableHead className="text-right">Acties</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {entries.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-muted-foreground h-20 text-center">
                                        Geen uren gevonden voor deze filter.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                entries.map((entry) => (
                                    <TableRow
                                        key={entry.id}
                                        id={`company-hour-desktop-${entry.id}`}
                                        className={entry.id === reviewEntryId ? 'bg-muted/50' : undefined}
                                    >
                                        <TableCell>{formatDate(entry.work_date)}</TableCell>
                                        <TableCell>
                                            <span className="block font-medium">{entry.user_name}</span>
                                            <span className="text-muted-foreground block text-xs">{entry.user_email}</span>
                                        </TableCell>
                                        <TableCell>
                                            <span className="block">
                                                {entry.start_time}-{entry.end_time}
                                            </span>
                                            <span className="text-muted-foreground block text-xs">{entry.baan_name}</span>
                                        </TableCell>
                                        <TableCell>{entry.approval_status_label}</TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {formatDuration(entry.duration_minutes)}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {currency.format(entry.earnings_cents / 100)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {entry.can_review ? (
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        size="sm"
                                                        onClick={() =>
                                                            router.post(route('company.hours.approve', [company.slug, entry.id]), {}, {
                                                                preserveScroll: true,
                                                            })
                                                        }
                                                    >
                                                        Goedkeuren
                                                    </Button>
                                                    <RejectHourEntryDialog
                                                        companySlug={company.slug}
                                                        entryId={entry.id}
                                                        employeeName={entry.user_name}
                                                        workDate={formatDate(entry.work_date)}
                                                    />
                                                </div>
                                            ) : (
                                                <span className="text-muted-foreground text-sm">-</span>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>

                {membership.can_approve_hours && (
                    <p className="text-muted-foreground text-sm">
                        Goedgekeurde uren tellen mee in het{' '}
                        <Link href={route('company.dashboard', company.slug)} className="text-foreground underline underline-offset-4">
                            bedrijfsoverzicht
                        </Link>
                        .
                    </p>
                )}
            </div>
        </AppLayout>
    );
}
