import DeleteMemberDialog from '@/components/company/delete-member-dialog';
import InviteMemberDialog from '@/components/company/invite-member-dialog';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';

type Company = { id: number; name: string; slug: string };

type Membership = {
    role: string;
    can_manage_members: boolean;
    can_invite_members: boolean;
    can_view_hours: boolean;
};

type Member = {
    id: number;
    user_id: number;
    name: string;
    email: string;
    role: string;
    role_label: string;
    hourly_wage: string | null;
    month_minutes: number | null;
};

type Invitation = {
    id: number;
    email: string;
    role: string;
    role_label: string;
    expires_at: string;
    is_expired: boolean;
};

type RoleOption = { value: string; label: string };

const currency = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });

function formatDuration(minutes: number): string {
    return `${Math.floor(minutes / 60)}u ${String(minutes % 60).padStart(2, '0')}m`;
}

function formatWage(value: string | null): string {
    if (value === null) return '-';

    return currency.format(Number(value));
}

export default function CompanyMembersIndex({
    company,
    membership,
    members,
    invitations = [],
    inviteRoles = [],
}: {
    company: Company;
    membership: Membership;
    members: Member[];
    invitations?: Invitation[];
    inviteRoles?: RoleOption[];
}) {
    const page = usePage<{
        flash?: { status?: string | null };
        auth: { user: { id: number } };
        errors?: { member?: string };
    }>();

    const breadcrumbs: BreadcrumbItem[] = [
        { title: company.name, href: `/bedrijf/${company.slug}` },
        { title: 'Medewerkers', href: `/bedrijf/${company.slug}/medewerkers` },
    ];

    const showWage = membership.can_manage_members || membership.can_view_hours;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${company.name} · Medewerkers`} />
            <div className="mx-auto w-full max-w-6xl space-y-8 px-5 py-8 sm:p-10">
                <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="space-y-2">
                        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Medewerkers</h1>
                        <p className="text-muted-foreground text-sm">Overzicht van het team bij {company.name}.</p>
                    </div>
                    {membership.can_invite_members && (
                        <InviteMemberDialog companySlug={company.slug} inviteRoles={inviteRoles} />
                    )}
                </header>

                {page.props.flash?.status && (
                    <div className="border-border bg-muted/40 rounded-xl border px-4 py-3 text-sm" role="status">
                        {page.props.flash.status}
                    </div>
                )}
                <InputError message={page.props.errors?.member} />

                <div className="space-y-3 md:hidden" aria-label="Bedrijfsmedewerkers">
                    {members.map((member) => {
                        const canDelete =
                            membership.can_manage_members &&
                            member.role !== 'owner' &&
                            member.user_id !== page.props.auth.user.id;

                        return (
                            <article key={member.id} className="border-border bg-card space-y-3 rounded-xl border p-4">
                                <div className="space-y-1">
                                    <p className="font-medium [overflow-wrap:anywhere]">{member.name}</p>
                                    <p className="text-muted-foreground text-sm [overflow-wrap:anywhere]">{member.email}</p>
                                    <p className="text-sm">{member.role_label}</p>
                                </div>
                                {(showWage || membership.can_view_hours) && (
                                    <dl className="text-muted-foreground grid grid-cols-2 gap-2 text-sm">
                                        {showWage && (
                                            <div>
                                                <dt>Uurloon</dt>
                                                <dd className="text-foreground tabular-nums">{formatWage(member.hourly_wage)}</dd>
                                            </div>
                                        )}
                                        {membership.can_view_hours && (
                                            <div className={showWage ? 'text-right' : ''}>
                                                <dt>Deze maand</dt>
                                                <dd className="text-foreground tabular-nums">
                                                    {member.month_minutes === null ? '-' : formatDuration(member.month_minutes)}
                                                </dd>
                                            </div>
                                        )}
                                    </dl>
                                )}
                                {membership.can_manage_members && (
                                    <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-3">
                                        <Button variant="ghost" size="sm" asChild>
                                            <Link href={route('company.members.edit', [company.slug, member.id])}>Bewerken</Link>
                                        </Button>
                                        {canDelete ? (
                                            <DeleteMemberDialog
                                                companySlug={company.slug}
                                                memberId={member.id}
                                                memberName={member.name}
                                            />
                                        ) : null}
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>

                <div className="bg-card hidden overflow-hidden rounded-xl border md:block">
                    <Table aria-label="Bedrijfsmedewerkers">
                        <TableHeader>
                            <TableRow>
                                <TableHead>Naam</TableHead>
                                <TableHead>E-mail</TableHead>
                                <TableHead>Rol</TableHead>
                                {showWage && <TableHead className="text-right">Uurloon</TableHead>}
                                {membership.can_view_hours && <TableHead className="text-right">Uren deze maand</TableHead>}
                                {membership.can_manage_members && <TableHead className="text-right">Acties</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {members.map((member) => {
                                const canDelete =
                                    membership.can_manage_members &&
                                    member.role !== 'owner' &&
                                    member.user_id !== page.props.auth.user.id;

                                return (
                                    <TableRow key={member.id}>
                                        <TableCell className="font-medium">{member.name}</TableCell>
                                        <TableCell>{member.email}</TableCell>
                                        <TableCell>{member.role_label}</TableCell>
                                        {showWage && (
                                            <TableCell className="text-right tabular-nums">{formatWage(member.hourly_wage)}</TableCell>
                                        )}
                                        {membership.can_view_hours && (
                                            <TableCell className="text-right tabular-nums">
                                                {member.month_minutes === null ? '-' : formatDuration(member.month_minutes)}
                                            </TableCell>
                                        )}
                                        {membership.can_manage_members && (
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button variant="ghost" size="sm" asChild>
                                                        <Link href={route('company.members.edit', [company.slug, member.id])}>
                                                            Bewerken
                                                        </Link>
                                                    </Button>
                                                    {canDelete ? (
                                                        <DeleteMemberDialog
                                                            companySlug={company.slug}
                                                            memberId={member.id}
                                                            memberName={member.name}
                                                        />
                                                    ) : null}
                                                </div>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>

                {membership.can_invite_members && invitations.length > 0 && (
                    <section className="space-y-3">
                        <h2 className="font-display text-xl font-semibold tracking-tight">Openstaande uitnodigingen</h2>
                        <div className="space-y-3 md:hidden" aria-label="Openstaande uitnodigingen">
                            {invitations.map((invitation) => (
                                <article key={invitation.id} className="border-border bg-card space-y-3 rounded-xl border p-4">
                                    <div className="space-y-1">
                                        <p className="font-medium [overflow-wrap:anywhere]">{invitation.email}</p>
                                        <p className="text-sm">{invitation.role_label}</p>
                                        <p className="text-muted-foreground text-sm">
                                            {invitation.is_expired ? 'Verlopen' : 'In afwachting'}
                                        </p>
                                    </div>
                                    <div className="flex justify-end border-t pt-3">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                router.delete(route('company.invitations.destroy', [company.slug, invitation.id]), {
                                                    preserveScroll: true,
                                                })
                                            }
                                        >
                                            Intrekken
                                        </Button>
                                    </div>
                                </article>
                            ))}
                        </div>
                        <div className="bg-card hidden overflow-hidden rounded-xl border md:block">
                            <Table aria-label="Openstaande uitnodigingen">
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>E-mail</TableHead>
                                        <TableHead>Rol</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Actie</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {invitations.map((invitation) => (
                                        <TableRow key={invitation.id}>
                                            <TableCell>{invitation.email}</TableCell>
                                            <TableCell>{invitation.role_label}</TableCell>
                                            <TableCell>{invitation.is_expired ? 'Verlopen' : 'In afwachting'}</TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        router.delete(route('company.invitations.destroy', [company.slug, invitation.id]), {
                                                            preserveScroll: true,
                                                        })
                                                    }
                                                >
                                                    Intrekken
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </section>
                )}
            </div>
        </AppLayout>
    );
}
