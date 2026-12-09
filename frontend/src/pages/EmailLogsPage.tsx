import { useState, useEffect, useCallback } from 'react';
import { systemApi } from '@/services/api';
import { AppShell, PageHeader, LoadingState, ErrorState, Surface } from '@/components/kaushalya-ui';
import { Mail, CheckCircle2, XCircle, Clock } from 'lucide-react';

interface EmailLog {
  _id: string;
  recipient: string;
  subject: string;
  email_type?: string;
  status: string;
  sent_at: string;
  error_message?: string | null;
}

interface EmailStatusResponse {
  configured: boolean;
  status: string;
  metrics?: {
    total: number;
    success: number;
    failed: number;
  };
  logs: EmailLog[];
}

export function EmailLogsPage() {
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [metrics, setMetrics] = useState<EmailStatusResponse['metrics']>();
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchLogs = useCallback(() => {
    setLoading(true);
    setError(false);
    systemApi.emailStatus()
      .then((raw) => {
        const data = raw as EmailStatusResponse;
        setLogs(Array.isArray(data?.logs) ? data.logs : []);
        setMetrics(data?.metrics);
        setConfigured(typeof data?.configured === 'boolean' ? data.configured : null);
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <AppShell role="admin">
      <div className="mx-auto max-w-[1300px] px-5 py-7 md:px-8 lg:px-10">
        <PageHeader
          eyebrow="System administration"
          title="Email Logs"
          description="Monitor outgoing system emails, verification links, and notifications."
        />

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState onRetry={fetchLogs} />
        ) : (
          <Surface
            title="Recent Emails"
            meta={
              metrics
                ? `${metrics.total} total · ${metrics.success} sent · ${metrics.failed} failed${configured === false ? ' · SMTP not configured' : ''}`
                : `${logs.length} records`
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 font-semibold">Recipient</th>
                    <th className="px-4 py-3 font-semibold">Subject</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.map((log) => {
                    const normalizedStatus = log.status?.toUpperCase();
                    return (
                      <tr key={log._id} className="transition-colors hover:bg-muted/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 font-medium">
                            <Mail className="size-4 text-muted-foreground" />
                            {log.recipient}
                          </div>
                        </td>
                        <td className="px-4 py-3">{log.subject}</td>
                        <td className="px-4 py-3">
                          {normalizedStatus === 'SENT' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#e9eee8] px-2 py-1 text-[11px] font-bold text-primary">
                              <CheckCircle2 className="size-3" /> Sent
                            </span>
                          )}
                          {normalizedStatus === 'FAILED' && (
                            <span
                              className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-1 text-[11px] font-bold text-destructive"
                              title={log.error_message || undefined}
                            >
                              <XCircle className="size-3" /> Failed
                            </span>
                          )}
                          {normalizedStatus !== 'SENT' && normalizedStatus !== 'FAILED' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-accent/30 px-2 py-1 text-[11px] font-bold text-accent-foreground">
                              <Clock className="size-3" /> Pending
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {log.sent_at ? new Date(log.sent_at).toLocaleString() : '—'}
                        </td>
                      </tr>
                    );
                  })}
                  {logs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                        No emails have been sent yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Surface>
        )}
      </div>
    </AppShell>
  );
}
