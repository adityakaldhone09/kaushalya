import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Eye, EyeOff, Network, ShieldCheck } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { getListJobsQueryKey, useCreateJob, useListJobs, useListTrainingPrograms } from '@workspace/api-client-react';
import { AppShell, EmptyState, ErrorState, LoadingState, PageHeader, ProgressBar, Surface } from '@/components/kaushalya-ui';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/services/api';
import { roleDashboard } from '@/lib/auth';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const [role, setRole] = useState<'TRAINEE' | 'EMPLOYER' | 'TRAINING_INSTITUTE'>('TRAINEE');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');
  const isLogin = mode === 'login';
  const finish = (result: Awaited<ReturnType<typeof authApi.login>>) => {
    login(result.access_token, result.user);
    setLocation(roleDashboard(result.user.role));
  };
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setLoading(true); setError('');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') || '');
    const password = String(form.get('password') || '');
    try {
      if (isLogin) finish(await authApi.login({ email, password }));
      else {
        await authApi.register({ name: String(form.get('name') || ''), email, password, role });
        setRegisteredEmail(email);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Authentication failed'); } finally { setLoading(false); }
  };
  const google = async (credential: string) => {
    setLoading(true); setError('');
    try { finish(await authApi.google({ credential, role })); }
    catch (e) { setError(e instanceof Error ? e.message : 'Google sign-in failed'); } finally { setLoading(false); }
  };
  if (registeredEmail) {
    return (
      <div className="noise grid min-h-[100dvh] place-items-center bg-[#e9eee8] p-5">
        <main className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-xl">
          <ShieldCheck className="mx-auto mb-4 size-12 text-primary" />
          <h1 className="font-display text-2xl font-semibold">Verify your email</h1>
          <p className="mt-2 mb-6 text-sm text-muted-foreground">
            We sent a verification link to <b>{registeredEmail}</b>. Check your inbox before signing in.
          </p>
          <button onClick={() => { setRegisteredEmail(''); setLocation('/login'); }} className="w-full rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground">
            Go to sign in
          </button>
        </main>
      </div>
    );
  }
  return <div className="noise grid min-h-[100dvh] place-items-center bg-[#e9eee8] p-5"><main className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-xl"><Link href="/" className="font-display text-lg font-bold tracking-[.14em]">KAUSHALYA</Link><p className="mt-8 text-xs font-bold uppercase tracking-wider text-primary">{isLogin ? 'Welcome back' : 'Create your account'}</p><h1 className="mt-2 font-display text-3xl font-semibold">{isLogin ? 'Sign in to continue.' : 'Start your journey.'}</h1><form onSubmit={submit} className="mt-6 space-y-4">{!isLogin && <><label className="block text-xs font-semibold">Full name<input required name="name" className="mt-2 h-11 w-full rounded-xl border border-border px-3" /></label><label className="block text-xs font-semibold">Role<select value={role} onChange={e => setRole(e.target.value as typeof role)} className="mt-2 h-11 w-full rounded-xl border border-border px-3"><option value="TRAINEE">Trainee</option><option value="EMPLOYER">Employer</option><option value="TRAINING_INSTITUTE">Training Institute</option></select></label></>}<label className="block text-xs font-semibold">Email<input required type="email" name="email" className="mt-2 h-11 w-full rounded-xl border border-border px-3" /></label><label className="block text-xs font-semibold">Password<div className="relative mt-2"><input required type={showPassword ? 'text' : 'password'} name="password" placeholder="8+ characters, upper/lowercase and number" className="h-11 w-full rounded-xl border border-border px-3 pr-11" /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-3 text-muted-foreground">{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div></label>{isLogin && <Link href="/forgot-password" className="block text-right text-xs font-bold text-primary">Forgot password?</Link>}{error && <p className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive">{error}</p>}<button disabled={loading} className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-primary-foreground disabled:opacity-60">{loading ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}</button></form><div className="my-5 flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">OR</div><GoogleSignInButton onCredential={google} disabled={loading} /><p className="mt-6 text-center text-xs text-muted-foreground">{isLogin ? 'New to KAUSHALYA?' : 'Already have an account?'} <Link href={isLogin ? '/register' : '/login'} className="font-bold text-primary">{isLogin ? 'Create account' : 'Sign in'}</Link></p></main></div>;
}

function EmployerFrame({ children }: { children: React.ReactNode }) { return <AppShell role="employer"><div className="mx-auto max-w-[1300px] px-5 py-7 md:px-8 lg:px-10">{children}</div></AppShell>; }
function InstituteFrame({ children }: { children: React.ReactNode }) { return <AppShell role="institute"><div className="mx-auto max-w-[1300px] px-5 py-7 md:px-8 lg:px-10">{children}</div></AppShell>; }

export function EmployerDashboardPage() {
  const jobs = useListJobs();
  const rows = jobs.data ?? [];
  return <EmployerFrame><PageHeader eyebrow="Employer workspace" title="Build the team you need." description="Keep open roles, applicant signal and local capability in one view." action={<Link href="/employer/jobs" data-testid="link-employer-jobs" className="rounded-lg bg-primary px-3.5 py-2.5 text-xs font-bold text-primary-foreground">Manage jobs <ArrowRight className="ml-1 inline size-3.5" /></Link>} /><div className="grid gap-4 sm:grid-cols-3"><Metric label="Open roles" value={`${rows.length}`} detail="Connected to the talent pool" /><Metric label="Applicants" value={`${rows.reduce((sum, row) => sum + row.applicants, 0)}`} detail="Across open roles" /><Metric label="Top match" value={`${Math.max(...rows.map((row) => row.match), 0)}%`} detail="Current candidate signal" /></div><div className="mt-5 grid gap-5 lg:grid-cols-[1.1fr_.9fr]"><Surface title="Open roles" meta="Recent postings"><RoleList rows={rows.slice(0, 5)} /></Surface><Surface title="A stronger signal" meta="Employer note"><div className="rounded-xl bg-secondary/70 p-5"><Network className="size-5 text-primary" /><h3 className="mt-10 font-display text-xl font-semibold">Hire for capability, not just credentials.</h3><p className="mt-3 text-xs leading-5 text-muted-foreground">Publish the skills that matter and KAUSHALYA can connect you to the people building them.</p><Link href="/employer/jobs" data-testid="link-employer-create" className="mt-5 inline-flex text-xs font-bold text-primary">Post a role <ArrowRight className="ml-1 size-3.5" /></Link></div></Surface></div></EmployerFrame>;
}

export function EmployerJobsPage() {
  const jobs = useListJobs();
  const queryClient = useQueryClient();
  const create = useCreateJob();
  const [show, setShow] = useState(false);
  function submit(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); const f = new FormData(e.currentTarget); create.mutate({ data: { title: String(f.get('title')), company: String(f.get('company')), industry: String(f.get('industry')), location: String(f.get('location')), jobType: String(f.get('jobType')), experience: String(f.get('experience')), salary: String(f.get('salary')), requiredSkills: String(f.get('requiredSkills')).split(',').map((s) => s.trim()).filter(Boolean), deadline: String(f.get('deadline')) } }, { onSuccess: () => { setShow(false); queryClient.invalidateQueries({ queryKey: getListJobsQueryKey() }); } }); }
  return <EmployerFrame><PageHeader eyebrow="Employer workspace" title="Jobs and capability signals" description="Publish clear requirements. Review the opportunities connected to your workforce needs." action={<button onClick={() => setShow(!show)} data-testid="button-toggle-create-job" className="rounded-lg bg-primary px-3.5 py-2.5 text-xs font-bold text-primary-foreground">{show ? 'Close form' : 'Post a role'}</button>} />{show && <form onSubmit={submit} className="mb-5 grid gap-3 rounded-2xl border border-primary/25 bg-secondary/40 p-5 sm:grid-cols-2" data-testid="form-create-job">{['title', 'company', 'industry', 'location', 'jobType', 'experience', 'salary', 'requiredSkills', 'deadline'].map((name) => <input key={name} required name={name} placeholder={name === 'requiredSkills' ? 'Required skills, comma separated' : name[0].toUpperCase() + name.slice(1)} data-testid={`input-job-${name}`} className="h-10 rounded-lg border border-border bg-card px-3 text-sm outline-none" />)}<button disabled={create.isPending} data-testid="button-submit-job" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">{create.isPending ? 'Publishing…' : 'Publish role'}</button></form>}{jobs.isLoading ? <LoadingState /> : jobs.isError ? <ErrorState onRetry={() => jobs.refetch()} /> : <Surface title="Published roles" meta={`${(jobs.data ?? []).length} roles`}><RoleList rows={jobs.data ?? []} />{!jobs.data?.length && <EmptyState title="No roles published" detail="Post your first role to connect with the regional talent signal." />}</Surface>}</EmployerFrame>;
}
function RoleList({ rows }: { rows: Array<{ id: string; title: string; company: string; location: string; salary: string; applicants: number; match: number }> }) { return <div className="space-y-2">{rows.map((job) => <div key={job.id} className="flex flex-col justify-between gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center" data-testid={`row-employer-job-${job.id}`}><div><div className="text-sm font-semibold">{job.title}</div><div className="mt-1 text-[11px] text-muted-foreground">{job.company} · {job.location} · {job.salary}</div></div><div className="flex items-center gap-4 text-xs"><span><b>{job.applicants}</b> applicants</span><span className="rounded-full bg-accent/35 px-2 py-1 font-bold text-[#806822]">{job.match}% match</span></div></div>)}</div>; }
function Metric({ label, value, detail }: { label: string; value: string; detail: string }) { return <div className="rounded-2xl border border-card-border bg-card p-5 shadow-[var(--shadow-soft)]"><div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</div><div className="mt-3 font-display text-3xl font-semibold">{value}</div><div className="mt-1 text-xs text-muted-foreground">{detail}</div></div>; }

export function InstituteDashboardPage() {
  const query = useListTrainingPrograms();
  const rows = query.data ?? [];
  return <InstituteFrame><PageHeader eyebrow="Institute workspace" title="Make impact visible." description="Track your programs from enrolment through completion and placement." action={<Link href="/institute/programs" data-testid="link-institute-programs" className="rounded-lg bg-primary px-3.5 py-2.5 text-xs font-bold text-primary-foreground">Manage programs <ArrowRight className="ml-1 inline size-3.5" /></Link>} /><div className="grid gap-4 sm:grid-cols-3"><Metric label="Active programs" value={`${rows.length}`} detail="Currently connected" /><Metric label="Learners enrolled" value={`${rows.reduce((sum, row) => sum + row.enrolled, 0)}`} detail="Across all programs" /><Metric label="Average placement" value={`${rows.length ? Math.round(rows.reduce((sum, row) => sum + row.placementRate, 0) / rows.length) : 0}%`} detail="Program-weighted view" /></div><div className="mt-5"><Surface title="Program health" meta="Outcome register"><div className="space-y-3">{rows.slice(0, 6).map((program) => <div key={program.id} className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center"><div><div className="text-sm font-semibold">{program.name}</div><div className="mt-1 text-[11px] text-muted-foreground">{program.enrolled} learners · {program.completionRate}% completion</div></div><div className="w-36"><ProgressBar value={program.placementRate} /><div className="mt-1 text-[10px] text-muted-foreground">{program.placementRate}% placed</div></div><div className="text-sm font-semibold text-primary">{program.impactScore} <span className="text-[10px] font-normal text-muted-foreground">impact</span></div></div>)}{query.isLoading && <LoadingState />}{query.isError && <ErrorState onRetry={() => query.refetch()} />}{!query.isLoading && !rows.length && <EmptyState title="No programs connected" detail="Publish your first program to track its employment outcomes." />}</div></Surface></div></InstituteFrame>;
}

export function InstituteProgramsPage() {
  return <InstituteFrame><PageHeader eyebrow="Institute workspace" title="Programs" description="Use the shared program register to keep training supply aligned to workforce demand." action={<Link href="/admin/program-impact" data-testid="link-program-impact" className="rounded-lg border border-border bg-card px-3.5 py-2.5 text-xs font-semibold">View impact lens <ArrowRight className="ml-1 inline size-3.5" /></Link>} /><Surface title="Program publishing" meta="Shared with government teams"><div className="grid gap-4 md:grid-cols-3"><div className="rounded-xl bg-secondary/60 p-5"><div className="text-[10px] uppercase tracking-wider text-primary">01 / Describe</div><h3 className="mt-4 font-display text-lg font-semibold">Make capability clear.</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">Name the skills, duration and context learners will leave with.</p></div><div className="rounded-xl bg-[#e9eee8] p-5"><div className="text-[10px] uppercase tracking-wider text-primary">02 / Connect</div><h3 className="mt-4 font-display text-lg font-semibold">Meet the local signal.</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">See where demand is growing and where your learners can respond.</p></div><div className="rounded-xl bg-accent/35 p-5"><div className="text-[10px] uppercase tracking-wider text-primary">03 / Learn</div><h3 className="mt-4 font-display text-lg font-semibold">Return with outcomes.</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">Completion and placement evidence helps the whole system improve.</p></div></div><Link href="/admin/program-impact" data-testid="link-institute-open-register" className="mt-6 inline-flex items-center text-xs font-bold text-primary">Open program register <ArrowRight className="ml-1 size-3.5" /></Link></Surface></InstituteFrame>;
}
