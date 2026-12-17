import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { deleteCrmContact, saveCrmNotes, signOutCrm } from '@/lib/crm-client';
import { crmQuery, crmCsv, fetchCrmPage, type BloomContact } from '@/lib/bloom-crm';
import { pageHead } from '@/lib/cards';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/_authenticated/crm')({
  validateSearch: z.object({ q: z.string().optional(), page: z.number().optional() }),
  loaderDeps: ({ search }) => ({ q: search.q ?? '', page: Math.max(1, Math.floor(search.page ?? 1)) }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(crmQuery(deps.q, deps.page)),
  head: () => ({ ...pageHead('Bloom CRM', 'Private INGIDA Bloom contacts and quiz details.'), meta: [...pageHead('Bloom CRM', 'Private INGIDA Bloom contacts and quiz details.').meta, { name: 'robots', content: 'noindex, nofollow' }] }),
  component: CrmPage,
  errorComponent: ({ reset }) => <main className="p-8"><p role="alert">Contacts could not be loaded.</p><Button onClick={reset}>Try again</Button><Link to="/auth">Sign in</Link></main>,
  notFoundComponent: () => <p>CRM not found.</p>,
});

function CrmPage() {
  const search = Route.useSearch(); const navigate = useNavigate(); const queryClient = useQueryClient();
  const page = Math.max(1, Math.floor(search.page ?? 1));
  const { data } = useSuspenseQuery(crmQuery(search.q ?? '', page));
  const [selected, setSelected] = useState<BloomContact | null>(null);
  const [notes, setNotes] = useState(''); const [message, setMessage] = useState('');
  const update = useMutation({
    mutationFn: async () => {
      if (!selected) return;
      await saveCrmNotes(selected.id, notes);
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['bloom-crm'] }); setSelected(null); setMessage('Contact saved.'); },
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteCrmContact(id),
    onMutate: () => setMessage(''),
    onSuccess: async (_, deletedId) => {
      if (selected?.id === deletedId) setSelected(null);
      await queryClient.invalidateQueries({ queryKey: ['bloom-crm'] });
      setMessage('Contact deleted.');
    },
  });
  async function signOut() {
    await queryClient.cancelQueries(); queryClient.clear(); await signOutCrm();
    await navigate({ to: '/auth', replace: true });
  }
  const exportFile = useMutation({ mutationFn: async () => {
    setMessage(''); const rows: BloomContact[] = []; let next = 1;
    while (true) {
      const result = await fetchCrmPage(search.q ?? '', next);
      rows.push(...result.rows);
      if (!result.rows.length || rows.length >= result.total) break;
      next++;
    }
    return crmCsv(rows);
  }, onSuccess: csv => {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'ingida-bloom-crm.csv'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000); setMessage('Contacts exported.');
  } });
  return <main className="min-h-screen bg-background px-6 py-8 text-foreground sm:px-12">
    <header className="mx-auto mb-12 flex max-w-7xl items-center justify-between border-b border-border pb-5"><Link to="/" className="brand">INGIDA</Link><Button variant="ghost" onClick={() => void signOut()}>Sign out</Button></header>
    <section className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-serif text-4xl">CRM</h1><p className="text-sm text-muted-foreground">{data.total} contacts · Bloom</p></div>
        <form className="flex flex-wrap items-center gap-2" onSubmit={event => { event.preventDefault(); const q = String(new FormData(event.currentTarget).get('q') ?? '').trim(); void navigate({ to: '/crm', search: { q, page: 1 } }); }}>
          <input key={search.q} name="q" aria-label="Search contacts" defaultValue={search.q ?? ''} placeholder="Search" className="border-b border-border bg-transparent px-2 py-2 text-sm" /><Button variant="outline" type="submit">Search</Button>
          <Button type="button" variant="outline" disabled={exportFile.isPending} onClick={() => exportFile.mutate()}>{exportFile.isPending ? 'Exporting…' : 'Export CSV'}</Button>
        </form></div>
      {message && <p role="status" className="mt-4 text-sm">{message}</p>}
      {(update.isError || remove.isError || exportFile.isError) && <p role="alert">{update.error?.message ?? remove.error?.message ?? exportFile.error?.message}</p>}
      <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[1000px] text-left text-sm"><thead className="border-b border-border text-xs uppercase text-muted-foreground"><tr>{['Date', 'Name', 'Phone', 'Email', 'Type', 'Signed up from', 'Details', 'Notes', 'Actions'].map(label => <th className="py-3 pr-4" key={label}>{label}</th>)}</tr></thead><tbody>
        {data.rows.map(row => <tr key={row.id} className="border-b border-border align-top"><td className="py-4 pr-4">{new Date(row.created_at).toLocaleDateString()}</td><td className="py-4 pr-4">{row.name}</td><td className="py-4 pr-4">{row.phone}</td><td className="py-4 pr-4">{row.email || '—'}</td><td className="py-4 pr-4">User</td><td className="py-4 pr-4">Bloom</td><td className="py-4 pr-4">{row.flower}<br /><button className="mt-1 underline" onClick={() => { setSelected(row); setNotes(row.notes); }}>View answers</button></td><td className="py-4 pr-4">{row.notes || '—'}</td><td className="py-4"><div className="flex flex-col items-start gap-1"><Button variant="ghost" size="sm" onClick={() => { setSelected(row); setNotes(row.notes); }}>Edit notes</Button><Button variant="ghost" size="sm" className="text-destructive" aria-label={`Delete ${row.name}`} disabled={remove.isPending} onClick={() => { if (window.confirm(`Delete ${row.name}? This cannot be undone.`)) remove.mutate(row.id); }}>{remove.isPending && remove.variables === row.id ? 'Deleting…' : 'Delete'}</Button></div></td></tr>)}
        {!data.rows.length && <tr><td colSpan={9} className="py-10 text-center text-muted-foreground">No contacts match.</td></tr>}
      </tbody></table></div>
      <div className="mt-6 flex items-center justify-between"><Button variant="outline" disabled={page === 1} onClick={() => void navigate({ to: '/crm', search: { ...search, page: page - 1 } })}>Previous</Button><span className="text-sm">Page {page}</span><Button variant="outline" disabled={page * 25 >= data.total} onClick={() => void navigate({ to: '/crm', search: { ...search, page: page + 1 } })}>Next</Button></div>
      {selected && <section aria-label="Contact details" className="mt-8 border border-border p-6"><h2 className="font-serif text-2xl">{selected.name}</h2><p className="mt-2">{selected.flower}</p><dl className="my-4 space-y-3">{Object.entries(selected.answer_details ?? {}).map(([question, answer]) => <div key={question}><dt className="font-medium">{question}</dt><dd>{String(answer)}</dd></div>)}</dl><label className="field">Notes<textarea maxLength={1000} value={notes} onChange={e => setNotes(e.target.value)} /></label><div className="mt-4 flex gap-2"><Button disabled={update.isPending} onClick={() => update.mutate()}>Save notes</Button><Button variant="ghost" onClick={() => setSelected(null)}>Cancel</Button></div></section>}
    </section>
  </main>;
}
