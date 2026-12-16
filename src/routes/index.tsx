import { Suspense, useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  Copy,
  Download,
  Flower2,
  Layers,
  LogOut,
  MoreHorizontal,
  Plus,
  QrCode,
  UserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { CardPreview, downloadCardQr } from '@/components/card-preview';
import { OperatorGate } from '@/components/operator-gate';
import { supabase } from '@/integrations/supabase/client';
import { batchesQuery } from '@/lib/card-queries';
import { batchSchema, flowers, pageHead, cardUrl, type Batch } from '@/lib/cards';

export const Route = createFileRoute('/')({
  head: () => pageHead('Card batches', 'Manage INGIDA card batches, download QR codes, and connect each card to its quiz and AR experience.'),
  component: WorkspaceRoute,
});

function WorkspaceRoute() {
  return (
    <OperatorGate>
      {user => (
        <Suspense fallback={<main className="content"><p role="status">Loading card batches…</p></main>}>
          <Dashboard user={user} />
        </Suspense>
      )}
    </OperatorGate>
  );
}

function Dashboard({ user }: { user: User }) {
  const { data: batches } = useSuspenseQuery(batchesQuery(user.id));
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [account, setAccount] = useState(false);
  const [view, setView] = useState<Batch | null>(null);
  const [name, setName] = useState('');
  const [flowerIndex, setFlowerIndex] = useState(0);
  const [quantity, setQuantity] = useState('100');
  const [target, setTarget] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const own = batches.filter(batch => !batch.is_template);
  const active = own.filter(batch => batch.status === 'active');
  const totalCards = own.reduce((sum, batch) => sum + batch.quantity, 0);

  async function create(event: FormEvent) {
    event.preventDefault();
    const flower = flowers[flowerIndex];
    if (!flower) return;
    const parsed = batchSchema.safeParse({
      name,
      flower: flower.name,
      image_url: flower.image,
      quantity,
      target_url: target,
      overlay_url: '',
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the batch details.');
      return;
    }
    setBusy(true);
    setError('');
    const { data, error: createError } = await supabase.from('card_batches').insert({
      ...parsed.data,
      owner_id: user.id,
      target_url: target || flower.target,
      overlay_url: null,
      status: 'draft',
    }).select().single();
    setBusy(false);
    if (createError) {
      setError(createError.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ['batches'] });
    setCreating(false);
    setName('');
    setTarget('');
    toast.success('Your new card batch is ready');
    if (data) setView(data);
  }

  async function changeStatus(batch: Batch, status: string) {
    if (batch.is_template) {
      toast('Create your own batch to publish cards.');
      return;
    }
    const { error: statusError } = await supabase.from('card_batches').update({ status }).eq('id', batch.id);
    if (statusError) {
      toast.error(statusError.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ['batches'] });
    setView(null);
    toast.success(status === 'active' ? 'Batch published' : 'Batch archived');
  }

  async function copy(batch: Batch) {
    try {
      await navigator.clipboard.writeText(cardUrl(window.location.origin, batch.id));
      toast.success('Card link copied');
    } catch {
      toast.error('Could not copy the link.');
    }
  }

  async function downloadQr(batch: Batch) {
    try {
      await downloadCardQr(batch);
      toast.success('High-resolution QR code downloaded');
    } catch {
      toast.error('Could not generate the QR code.');
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    queryClient.clear();
    setAccount(false);
  }

  return (
    <div className="workspace">
      <header className="topbar">
        <div className="topbar-brand">
          <Link to="/" className="brand" aria-label="ingida workspace home">ingida<span className="brand-period">.</span></Link>
          <span className="topbar-tagline">Loyalty Network. Rewards Wallet.</span>
        </div>
        <div className="topbar-right">
          <span className="service-status"><span className="live-dot" />Private workspace</span>
          <Button variant="outline" size="sm" className="account-button" onClick={() => setAccount(true)}><UserRound />Account</Button>
        </div>
      </header>

      <main className="content">
        <section className="page-title">
          <div>
            <span className="page-kicker">CARD EXPERIENCES</span>
            <h1>Card batches</h1>
            <p>Create, publish, and manage your INGIDA cards.</p>
          </div>
          <Button onClick={() => setCreating(true)}><Plus />Create batch</Button>
        </section>

        <section className="metrics" aria-label="Workspace statistics">
          <div className="metric">
            <div className="metric-label">Total batches</div>
            <div className="metric-value">{own.length}</div>
          </div>
          <div className="metric">
            <div className="metric-label">Physical cards</div>
            <div className="metric-value">{totalCards.toLocaleString()}</div>
          </div>
          <div className="metric">
            <div className="metric-label">Published batches</div>
            <div className="metric-value">{active.length}</div>
          </div>
        </section>

        <section id="batches">
          <div className="section-heading">
            <h2>Your card batches</h2>
            <span className="batch-count">{batches.length} {batches.length === 1 ? 'batch' : 'batches'}</span>
          </div>

          {batches.length ? (
            <div className="batch-grid">
              {batches.map(batch => (
                <article className="batch-card" key={batch.id}>
                  <div className="batch-preview">
                    <div className="preview-toolbar">
                      <span className={`badge ${batch.status === 'active' ? '' : 'draft'}`}>
                        <span className={`live-dot ${batch.status === 'active' ? '' : 'opacity-40'}`} />
                        {batch.is_template ? 'Starter template' : batch.status === 'active' ? 'Published' : batch.status === 'archived' ? 'Archived' : 'Draft'}
                      </span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="size-6 text-muted-foreground" aria-label={`Options for ${batch.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onSelect={() => void downloadQr(batch)}><QrCode />Download QR code</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => void copy(batch)}><Copy />Copy card link</DropdownMenuItem>
                          {!batch.is_template && <DropdownMenuItem onSelect={() => void changeStatus(batch, 'archived')}><Archive />Archive batch</DropdownMenuItem>}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <CardPreview batch={batch} />
                  </div>
                  <div className="batch-details">
                    <h3 className="batch-name">{batch.name}</h3>
                    <div className="batch-sub">{batch.flower}</div>
                    <div className="batch-meta">
                      <span><Layers />{batch.quantity} cards</span>
                      <span>{batch.status === 'active' ? 'QR journey live' : 'Not published'}</span>
                    </div>
                    <div className="batch-actions">
                      <Button variant="outline" className="view-button" onClick={() => setView(batch)}>View batch<ArrowUpRight /></Button>
                      <Button variant="ghost" size="icon" className="icon-action text-muted-foreground" title="Download QR code" aria-label={`Download QR for ${batch.name}`} onClick={() => void downloadQr(batch)}><QrCode /></Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Flower2 className="mx-auto text-primary size-8" />
              <h2>A fresh place to start</h2>
              <p>Create a batch and bring your first flower card to life.</p>
              <Button className="mt-3" onClick={() => setCreating(true)}><Plus />Create batch</Button>
            </div>
          )}
        </section>

        <footer className="workspace-footer">
          <span>ingida · Card experiences</span>
          <a href="https://www.ingida.com" target="_blank" rel="noreferrer">ingida.com<ArrowUpRight /></a>
        </footer>
      </main>

      <Dialog open={account} onOpenChange={setAccount}>
        <DialogContent>
          <DialogHeader><DialogTitle>Operator account</DialogTitle><DialogDescription>Only this approved operator role can manage the private workspace.</DialogDescription></DialogHeader>
          <div className="form-stack"><p className="text-sm">{user.email}</p><Button variant="outline" onClick={() => void signOut()}><LogOut />Sign out</Button></div>
        </DialogContent>
      </Dialog>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>Create a card batch</DialogTitle><DialogDescription>Use the same QR → quiz → AR flow as The Classic.</DialogDescription></DialogHeader>
          <form className="form-stack" onSubmit={create}>
            <label className="field">Batch name<input required maxLength={80} placeholder="e.g. The Classic" value={name} onChange={event => setName(event.target.value)} /></label>
            <div className="grid grid-cols-2 gap-4">
              <label className="field">Flower artwork<select value={flowerIndex} onChange={event => setFlowerIndex(Number(event.target.value))}>{flowers.map((flower, index) => <option key={flower.name} value={index}>{flower.name}</option>)}</select></label>
              <label className="field">Number of cards<input type="number" min={1} max={10000} required value={quantity} onChange={event => setQuantity(event.target.value)} /></label>
            </div>
            <img src={flowers[flowerIndex]?.image} alt="Selected flower artwork" className="w-full h-32 object-cover rounded-md" />
            <details className="text-sm">
              <summary className="cursor-pointer text-primary font-medium">AR artwork · optional</summary>
              <div className="form-stack mt-4">
                <label className="field">Image tracking file URL (.mind)<input type="url" placeholder="https://…/ingida-card-artwork.mind" value={target} onChange={event => setTarget(event.target.value)} /></label>
                <p className="text-xs text-muted-foreground">Leave this blank to use the supplied INGIDA artwork and 3D flower bloom.</p>
              </div>
            </details>
            {error && <p className="form-error" role="alert">{error}</p>}
            <Button type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create batch'}<ArrowRight /></Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(view)} onOpenChange={open => { if (!open) setView(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{view?.name}</DialogTitle><DialogDescription>Business card back · QR + quiz + AR · {view?.quantity} cards</DialogDescription></DialogHeader>
          {view && (
            <>
              <div className="batch-preview"><CardPreview batch={view} /></div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void downloadQr(view)}><QrCode />Download QR</Button>
                <Button variant="outline" asChild><Link to="/card/$id" params={{ id: view.id }}><Camera />Open quiz</Link></Button>
                <Button variant="outline" onClick={() => void copy(view)}><Copy />Copy link</Button>
                <Button variant="outline" onClick={() => window.print()}><Download />Print cards</Button>
                {!view.is_template && view.status === 'draft' && <Button onClick={() => void changeStatus(view, 'active')}><Check />Publish batch</Button>}
              </div>
              {view.is_template && <Button onClick={() => { setView(null); setCreating(true); }}>Create your own batch<Plus /></Button>}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
