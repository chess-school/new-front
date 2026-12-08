import { useEffect, useState } from 'react';
import {
  Box, Chip, CircularProgress, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Typography,
} from '@mui/material';
import { message } from '@/shared/toast/compat';
import { useTranslation } from 'react-i18next';
import { PageContainer } from '@/shared/components/ui/PageHeader';
import { SEOHead } from '@/shared/components/seo/SEOHead';
import { fetchLeads, updateLead, Lead, LeadStatus } from '@/features/leads/leadsApi';

const STATUSES: LeadStatus[] = ['new', 'contacted', 'trial_scheduled', 'trial_done', 'converted', 'lost'];
// Ключи i18n подписей из формы заявки (trial.*) — чтобы в таблице было «Knows the rules», а не сырое «rules».
const LEVEL_I18N: Record<string, [string, string]> = {
  new: ['trial.levelNew', 'New to chess'],
  rules: ['trial.levelRules', 'Knows the rules'],
  tournaments: ['trial.levelTourn', 'Plays tournaments'],
};
const FORMAT_I18N: Record<string, [string, string]> = {
  offline: ['trial.offline', 'In person'],
  online: ['trial.online', 'Online'],
};
const CHANNEL_LABEL: Record<string, [string, string]> = {
  telegram: ['leads.channel.telegram', 'Telegram'],
  whatsapp: ['leads.channel.whatsapp', 'WhatsApp'],
  phone: ['leads.channel.phone', 'Call'],
  email: ['leads.channel.email', 'Email'],
};
const OFFER_LABEL: Record<string, [string, string]> = {
  free_trial: ['leads.offer.freeTrial', 'free trial'],
  discount: ['leads.offer.discount', 'discount'],
  consultation: ['leads.offer.consultation', 'consultation'],
};
const statusColor = (s: LeadStatus): 'default' | 'info' | 'warning' | 'success' | 'error' =>
  s === 'new' ? 'info' : s === 'converted' ? 'success' : s === 'lost' ? 'error' : 'warning';

/** Кабинет заявок на пробное (владелец клуба). */
export default function LeadsPage() {
  const { t } = useTranslation();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchLeads()
      .then((d) => { if (alive) setLeads(d); })
      .catch(() => { /* интерцептор покажет ошибку */ })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const changeStatus = async (id: string, status: LeadStatus) => {
    setLeads((prev) => prev.map((l) => (l._id === id ? { ...l, status } : l)));
    try {
      await updateLead(id, { status });
    } catch {
      message.error(t('leads.updateFailed', 'Could not update the lead'));
    }
  };

  const statusLabel = (s: LeadStatus) => t(`leads.status.${s}`, {
    new: 'New', contacted: 'Contacted', trial_scheduled: 'Trial scheduled', trial_done: 'Trial done', converted: 'Converted', lost: 'Lost',
  }[s]);

  const fmtDate = (iso: string) => { try { return new Date(iso).toLocaleDateString(); } catch { return ''; } };

  return (
    <PageContainer maxWidth={1100}>
      <SEOHead title={t('leads.title', 'Leads')} description="" noindex />
      <Typography variant="h4" component="h1" sx={{ mb: 0.5 }}>{t('leads.title', 'Leads')}</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {t('leads.subtitle', 'Trial requests from your club website. Contact people and move them through the pipeline.')}
      </Typography>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}><CircularProgress /></Box>
      ) : leads.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 6, textAlign: 'center', borderRadius: 3 }}>
          <Typography color="text.secondary">{t('leads.empty', 'No trial requests yet. They will appear here when visitors submit the form on your site.')}</Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{t('leads.col.date', 'Date')}</TableCell>
                <TableCell>{t('leads.col.name', 'Name')}</TableCell>
                <TableCell>{t('leads.col.contact', 'Contact')}</TableCell>
                <TableCell>{t('leads.col.level', 'Level')}</TableCell>
                <TableCell>{t('leads.col.status', 'Status')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {leads.map((l) => (
                <TableRow key={l._id} hover>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{fmtDate(l.createdAt)}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{l.name}</Typography>
                      {l.who === 'child' && <Chip size="small" label={l.childAge ? t('leads.childAge', { age: l.childAge, defaultValue: 'child, {{age}}' }) : t('leads.childTag', 'child')} />}
                    </Stack>
                    {l.offerKind && OFFER_LABEL[l.offerKind] && (
                      <Typography variant="caption" color="text.secondary">
                        {t('leads.offerSeen', { offer: t(OFFER_LABEL[l.offerKind][0], OFFER_LABEL[l.offerKind][1]), defaultValue: 'offer: {{offer}}' })}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Stack>
                      {l.contactChannel && (
                        <Chip size="small" color="primary" variant="outlined" sx={{ alignSelf: 'flex-start', mb: 0.5 }}
                          label={t('leads.prefers', { channel: t(CHANNEL_LABEL[l.contactChannel]?.[0] || '', CHANNEL_LABEL[l.contactChannel]?.[1] || l.contactChannel), defaultValue: 'prefers {{channel}}' })} />
                      )}
                      {l.email && <Typography variant="body2">{l.email}</Typography>}
                      {l.phone && <Typography variant="body2" color="text.secondary">{l.phone}</Typography>}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Stack spacing={0.25}>
                      <Typography variant="body2">
                        {l.level ? t(LEVEL_I18N[l.level]?.[0] || '', LEVEL_I18N[l.level]?.[1] || l.level) : '—'}
                      </Typography>
                      {(l.format || l.preferredTime) && (
                        <Typography variant="caption" color="text.secondary">
                          {[l.format ? t(FORMAT_I18N[l.format]?.[0] || '', FORMAT_I18N[l.format]?.[1] || l.format) : null, l.preferredTime || null].filter(Boolean).join(' · ')}
                        </Typography>
                      )}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Select
                      size="small"
                      value={l.status}
                      onChange={(e) => changeStatus(l._id, e.target.value as LeadStatus)}
                      renderValue={(v) => <Chip size="small" color={statusColor(v as LeadStatus)} label={statusLabel(v as LeadStatus)} />}
                      sx={{ minWidth: 160 }}
                    >
                      {STATUSES.map((s) => <MenuItem key={s} value={s}>{statusLabel(s)}</MenuItem>)}
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </PageContainer>
  );
}
