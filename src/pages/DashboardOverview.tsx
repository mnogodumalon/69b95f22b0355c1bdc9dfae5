import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Gaestebucheintrag } from '@/types/app';
import { LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { GaestebucheintragDialog } from '@/components/dialogs/GaestebucheintragDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatCard } from '@/components/StatCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertCircle,
  BookOpen,
  Star,
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Search,
  Users,
  MessageSquare,
  Globe,
} from 'lucide-react';

const RATING_ORDER: Record<string, number> = {
  sehr_gut: 4,
  gut: 3,
  in_ordnung: 2,
  weniger_gut: 1,
};

const RATING_COLORS: Record<string, string> = {
  sehr_gut: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  gut: 'bg-blue-50 text-blue-700 border border-blue-200',
  in_ordnung: 'bg-amber-50 text-amber-700 border border-amber-200',
  weniger_gut: 'bg-rose-50 text-rose-700 border border-rose-200',
};

const AVATAR_COLORS = [
  'bg-violet-100 text-violet-700',
  'bg-indigo-100 text-indigo-700',
  'bg-sky-100 text-sky-700',
  'bg-teal-100 text-teal-700',
  'bg-rose-100 text-rose-700',
  'bg-orange-100 text-orange-700',
];

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(vorname?: string, nachname?: string): string {
  const f = vorname?.[0]?.toUpperCase() ?? '';
  const l = nachname?.[0]?.toUpperCase() ?? '';
  return (f + l) || '?';
}

export default function DashboardOverview() {
  const { gaestebucheintrag, loading, error, fetchAll } = useDashboardData();

  const [search, setSearch] = useState('');
  const [filterRating, setFilterRating] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<Gaestebucheintrag | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Gaestebucheintrag | null>(null);

  const ratingOptions = LOOKUP_OPTIONS.gaestebucheintrag?.bewertung ?? [];

  const stats = useMemo(() => {
    const total = gaestebucheintrag.length;
    const withRating = gaestebucheintrag.filter(e => e.fields.bewertung);
    const sehrGut = gaestebucheintrag.filter(e => e.fields.bewertung?.key === 'sehr_gut').length;
    const gut = gaestebucheintrag.filter(e => e.fields.bewertung?.key === 'gut').length;
    const topRated = total > 0 ? Math.round(((sehrGut + gut) / total) * 100) : 0;
    const origins = new Set(gaestebucheintrag.map(e => e.fields.herkunft).filter(Boolean));
    return { total, withRating: withRating.length, topRated, origins: origins.size };
  }, [gaestebucheintrag]);

  const filtered = useMemo(() => {
    let entries = [...gaestebucheintrag];
    if (filterRating !== 'all') {
      entries = entries.filter(e => e.fields.bewertung?.key === filterRating);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      entries = entries.filter(e => {
        const { vorname, nachname, herkunft, nachricht, email } = e.fields;
        return [vorname, nachname, herkunft, nachricht, email]
          .some(v => v?.toLowerCase().includes(q));
      });
    }
    // Sort by date desc, then by createdat desc
    entries.sort((a, b) => {
      const da = a.fields.datum ?? a.createdat ?? '';
      const db = b.fields.datum ?? b.createdat ?? '';
      return db.localeCompare(da);
    });
    return entries;
  }, [gaestebucheintrag, search, filterRating]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleCreate = async (fields: Gaestebucheintrag['fields']) => {
    await LivingAppsService.createGaestebucheintragEntry(fields);
    fetchAll();
  };

  const handleEdit = async (fields: Gaestebucheintrag['fields']) => {
    if (!editRecord) return;
    await LivingAppsService.updateGaestebucheintragEntry(editRecord.record_id, fields);
    fetchAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteGaestebucheintragEntry(deleteTarget.record_id);
    fetchAll();
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gästebuch</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {stats.total} {stats.total === 1 ? 'Eintrag' : 'Einträge'} von Gästen aus {stats.origins} {stats.origins === 1 ? 'Ort' : 'Orten'}
          </p>
        </div>
        <Button onClick={() => { setEditRecord(null); setDialogOpen(true); }} className="shrink-0 gap-2">
          <Plus size={16} className="shrink-0" />
          Neuer Eintrag
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Einträge gesamt"
          value={String(stats.total)}
          description="Alle Gästeeinträge"
          icon={<BookOpen size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Mit Bewertung"
          value={String(stats.withRating)}
          description="Haben bewertet"
          icon={<Star size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Top-Bewertungen"
          value={`${stats.topRated}%`}
          description="Sehr gut oder Gut"
          icon={<MessageSquare size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Herkunftsorte"
          value={String(stats.origins)}
          description="Verschiedene Orte"
          icon={<Globe size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Namen, Herkunft, Nachricht suchen..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <Select value={filterRating} onValueChange={setFilterRating}>
          <SelectTrigger className="w-full sm:w-48 h-9">
            <SelectValue placeholder="Alle Bewertungen" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Alle Bewertungen</SelectItem>
            {ratingOptions.map(opt => (
              <SelectItem key={opt.key} value={opt.key}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Entries Feed */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <Users size={28} className="text-muted-foreground" />
          </div>
          <div>
            <p className="font-semibold text-foreground">Keine Einträge gefunden</p>
            <p className="text-sm text-muted-foreground mt-1">
              {search || filterRating !== 'all'
                ? 'Versuche andere Suchbegriffe oder entferne Filter.'
                : 'Füge den ersten Gästebucheintrag hinzu!'}
            </p>
          </div>
          {!search && filterRating === 'all' && (
            <Button onClick={() => { setEditRecord(null); setDialogOpen(true); }} variant="outline" className="gap-2">
              <Plus size={16} />
              Ersten Eintrag hinzufügen
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(entry => {
            const { vorname, nachname, herkunft, nachricht, bewertung, datum, email } = entry.fields;
            const fullName = [vorname, nachname].filter(Boolean).join(' ') || 'Unbekannt';
            const initials = getInitials(vorname, nachname);
            const avatarColor = getAvatarColor(fullName);
            const ratingKey = bewertung?.key ?? '';
            const ratingColorClass = ratingKey ? RATING_COLORS[ratingKey] ?? 'bg-muted text-muted-foreground' : '';

            return (
              <div
                key={entry.record_id}
                className="group rounded-2xl bg-card border border-border shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col"
              >
                {/* Card Header */}
                <div className="px-5 pt-5 pb-3 flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm shrink-0 ${avatarColor}`}>
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-foreground truncate">{fullName}</span>
                      {bewertung && (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${ratingColorClass}`}>
                          {bewertung.label}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                      {herkunft && (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground min-w-0">
                          <MapPin size={11} className="shrink-0" />
                          <span className="truncate">{herkunft}</span>
                        </span>
                      )}
                      {datum && (
                        <span className="text-xs text-muted-foreground">{formatDate(datum)}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Message */}
                {nachricht ? (
                  <div className="px-5 pb-4 flex-1">
                    <p className="text-sm text-foreground/80 leading-relaxed line-clamp-4">
                      "{nachricht}"
                    </p>
                  </div>
                ) : (
                  <div className="px-5 pb-4 flex-1">
                    <p className="text-sm text-muted-foreground italic">Keine Nachricht hinterlassen.</p>
                  </div>
                )}

                {/* Footer */}
                <div className="px-5 py-3 border-t border-border bg-muted/30 flex items-center justify-between gap-2">
                  {email ? (
                    <a
                      href={`mailto:${email}`}
                      className="text-xs text-muted-foreground hover:text-foreground truncate min-w-0 transition-colors"
                      onClick={e => e.stopPropagation()}
                    >
                      {email}
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                  <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => { setEditRecord(entry); setDialogOpen(true); }}
                    >
                      <Pencil size={14} className="shrink-0" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 hover:text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteTarget(entry)}
                    >
                      <Trash2 size={14} className="shrink-0" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <GaestebucheintragDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={editRecord ? handleEdit : handleCreate}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Gaestebucheintrag']}
      />

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Eintrag löschen"
        description={`Soll der Eintrag von ${[deleteTarget?.fields.vorname, deleteTarget?.fields.nachname].filter(Boolean).join(' ') || 'diesem Gast'} wirklich gelöscht werden?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="flex gap-3">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-9 w-48" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-48 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
