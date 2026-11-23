'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Clock,
  Mail,
  Plus,
  Trash2,
  Calendar,
  CheckCircle2,
  XCircle,
  Loader2,
  Play,
  Pencil,
  Pause,
  PlayCircle,
  Check,
  AlertCircle,
} from 'lucide-react';
import { useSchedules } from '@/hooks/use-schedules';
import { useTemplates } from '@/hooks/use-templates';
import { ReportSchedule } from '@/lib/types';
import { toast } from 'sonner';

interface SchedulePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const FREQUENCY_LABELS: Record<string, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormState {
  name: string;
  frequency: ReportSchedule['frequency'];
  recipient_email: string;
  time_of_day: string;
  day_of_week: number;
  day_of_month: number;
  template_id: string;
}

const emptyForm: FormState = {
  name: '',
  frequency: 'daily',
  recipient_email: '',
  time_of_day: '09:00',
  day_of_week: 1,
  day_of_month: 1,
  template_id: '',
};

function computeNextRun(schedule: ReportSchedule): Date | null {
  if (!schedule.is_active) return null;
  const now = new Date();
  const [hours, minutes] = schedule.time_of_day.split(':').map(Number);
  const target = new Date(now);

  if (schedule.frequency === 'daily') {
    target.setHours(hours, minutes, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);
    return target;
  }

  if (schedule.frequency === 'weekly' && schedule.day_of_week !== null) {
    target.setHours(hours, minutes, 0, 0);
    const currentDay = target.getDay();
    let daysUntil = schedule.day_of_week - currentDay;
    if (daysUntil < 0 || (daysUntil === 0 && target <= now)) daysUntil += 7;
    if (daysUntil > 0) target.setDate(target.getDate() + daysUntil);
    if (target <= now) target.setDate(target.getDate() + 7);
    return target;
  }

  if (schedule.frequency === 'monthly' && schedule.day_of_month !== null) {
    target.setHours(hours, minutes, 0, 0);
    target.setDate(schedule.day_of_month);
    if (target <= now) target.setMonth(target.getMonth() + 1);
    return target;
  }

  return null;
}

function formatCountdown(target: Date): string {
  const now = new Date();
  const diff = target.getTime() - now.getTime();
  if (diff <= 0) return 'Now';

  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function SchedulePanel({ open, onOpenChange }: SchedulePanelProps) {
  const { schedules, runs, loading, createSchedule, updateSchedule, deleteSchedule, toggleSchedule, logRun } = useSchedules();
  const { templates } = useTemplates();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormState>(emptyForm);
  const [emailTouched, setEmailTouched] = useState(false);
  const [now, setNow] = useState(new Date());

  // Tick every 30s for countdown updates
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  const activeCount = useMemo(() => schedules.filter((s) => s.is_active).length, [schedules]);
  const pausedCount = schedules.length - activeCount;

  const handlePauseAll = async () => {
    const activeSchedules = schedules.filter((s) => s.is_active);
    for (const s of activeSchedules) {
      await toggleSchedule(s.id, false);
    }
    toast.success(`Paused ${activeSchedules.length} schedule${activeSchedules.length !== 1 ? 's' : ''}`);
  };

  const handleResumeAll = async () => {
    const pausedSchedules = schedules.filter((s) => !s.is_active);
    for (const s of pausedSchedules) {
      await toggleSchedule(s.id, true);
    }
    toast.success(`Resumed ${pausedSchedules.length} schedule${pausedSchedules.length !== 1 ? 's' : ''}`);
  };

  const isEmailValid = EMAIL_REGEX.test(formData.recipient_email);
  const showEmailError = emailTouched && formData.recipient_email && !isEmailValid;
  const showEmailValid = emailTouched && isEmailValid;

  const handleSubmit = async () => {
    if (!formData.name || !formData.recipient_email) {
      toast.error('Please fill in all required fields');
      return;
    }
    if (!isEmailValid) {
      toast.error('Please enter a valid email address');
      return;
    }

    const payload = {
      name: formData.name,
      frequency: formData.frequency,
      recipient_email: formData.recipient_email,
      time_of_day: formData.time_of_day,
      day_of_week: formData.frequency === 'weekly' ? formData.day_of_week : null,
      day_of_month: formData.frequency === 'monthly' ? formData.day_of_month : null,
      template_id: formData.template_id || null,
      is_active: true,
    };

    if (editingId) {
      const result = await updateSchedule(editingId, payload);
      if (result) {
        setShowForm(false);
        setEditingId(null);
        setFormData(emptyForm);
        setEmailTouched(false);
      }
    } else {
      const schedule = await createSchedule(payload);
      if (schedule) {
        setShowForm(false);
        setFormData(emptyForm);
        setEmailTouched(false);
      }
    }
  };

  const handleEdit = (schedule: ReportSchedule) => {
    setEditingId(schedule.id);
    setFormData({
      name: schedule.name,
      frequency: schedule.frequency,
      recipient_email: schedule.recipient_email,
      time_of_day: schedule.time_of_day,
      day_of_week: schedule.day_of_week ?? 1,
      day_of_month: schedule.day_of_month ?? 1,
      template_id: schedule.template_id ?? '',
    });
    setEmailTouched(false);
    setShowForm(true);
  };

  const handleNewSchedule = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setEmailTouched(false);
    setShowForm(true);
  };

  const handleTestRun = async (schedule: ReportSchedule) => {
    await logRun(
      schedule.id,
      'success',
      `Simulated run for ${schedule.recipient_email}; no email was delivered`
    );
    toast.success('Simulation logged', {
      description: 'Email delivery is not connected yet, so nothing was sent.',
    });
  };

  const runsForSchedule = (scheduleId: string) =>
    runs.filter((r) => r.schedule_id === scheduleId).slice(0, 5);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-xl flex flex-col p-0">
        <SheetHeader className="border-b p-4 pb-3 sm:p-6 sm:pb-4">
          <SheetTitle className="flex items-center gap-2 pr-8 text-base sm:text-lg">
            <Calendar className="h-5 w-5" />
            Scheduled Reports
          </SheetTitle>
          <SheetDescription className="text-xs sm:text-sm">
            Configure recurring export plans and view local run history. Email delivery is not connected yet.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <p className="text-sm text-muted-foreground">
              {schedules.length} schedule{schedules.length !== 1 ? 's' : ''} configured
            </p>
            {schedules.length > 0 && (
              <div className="flex items-center gap-1">
                {activeCount > 0 && (
                  <Badge variant="default" className="text-[10px] h-5">{activeCount} active</Badge>
                )}
                {pausedCount > 0 && (
                  <Badge variant="secondary" className="text-[10px] h-5">{pausedCount} paused</Badge>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {schedules.length > 0 && (
              <>
                {activeCount > 0 ? (
                  <Button variant="ghost" size="sm" onClick={handlePauseAll} className="h-9 text-xs sm:h-7">
                    <Pause className="h-3.5 w-3.5 mr-1" />
                    Pause all
                  </Button>
                ) : (
                  <Button variant="ghost" size="sm" onClick={handleResumeAll} className="h-9 text-xs sm:h-7">
                    <PlayCircle className="h-3.5 w-3.5 mr-1" />
                    Resume all
                  </Button>
                )}
                <Separator orientation="vertical" className="hidden h-5 sm:block" />
              </>
            )}
            <Button size="sm" className="h-10 sm:h-8" onClick={handleNewSchedule}>
              <Plus className="h-4 w-4 mr-1.5" />
              New
            </Button>
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="space-y-4 p-4 sm:p-6">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : schedules.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Calendar className="h-12 w-12 text-muted-foreground/50 mb-3" />
                <p className="text-sm font-medium">No schedules yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Create a schedule to automate recurring report exports.
                </p>
              </div>
            ) : (
              schedules.map((schedule) => {
                const nextRun = computeNextRun(schedule);
                const countdown = nextRun ? formatCountdown(nextRun) : null;

                return (
                  <div
                    key={schedule.id}
                    className="rounded-lg border p-4 space-y-3 transition-all hover:shadow-sm"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-semibold">{schedule.name}</h4>
                          <Badge variant={schedule.is_active ? 'default' : 'secondary'}>
                            {schedule.is_active ? 'Active' : 'Paused'}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {FREQUENCY_LABELS[schedule.frequency]} at {schedule.time_of_day}
                          </span>
                          <span className="flex min-w-0 items-center gap-1 break-all">
                            <Mail className="h-3 w-3 shrink-0" />
                            {schedule.recipient_email}
                          </span>
                        </div>
                        {schedule.frequency === 'weekly' && schedule.day_of_week !== null && (
                          <p className="text-xs text-muted-foreground">
                            Every {DAYS_OF_WEEK[schedule.day_of_week]}
                          </p>
                        )}
                        {schedule.frequency === 'monthly' && schedule.day_of_month !== null && (
                          <p className="text-xs text-muted-foreground">
                            On day {schedule.day_of_month} of each month
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 sm:h-8 sm:w-8"
                          onClick={() => handleEdit(schedule)}
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 sm:h-8 sm:w-8"
                          onClick={() => handleTestRun(schedule)}
                          title="Simulate run"
                        >
                          <Play className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 sm:h-8 sm:w-8"
                          onClick={() => deleteSchedule(schedule.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>

                    {/* Next run countdown */}
                    {schedule.is_active && nextRun && (
                      <div className="flex flex-wrap items-center gap-2 rounded-md bg-primary/5 px-3 py-2">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        <span className="text-xs font-medium text-primary">Next run:</span>
                        <span className="text-xs text-muted-foreground">
                          {nextRun.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at{' '}
                          {nextRun.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <Badge variant="outline" className="ml-auto text-[10px] h-5 tabular-nums">
                          in {countdown}
                        </Badge>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <Switch
                        checked={schedule.is_active}
                        onCheckedChange={(checked) => toggleSchedule(schedule.id, checked)}
                      />
                      <Label className="text-xs text-muted-foreground">
                        {schedule.is_active ? 'Enabled' : 'Disabled'}
                      </Label>
                    </div>

                    {runsForSchedule(schedule.id).length > 0 && (
                      <>
                        <Separator />
                        <div className="space-y-1.5">
                          <p className="text-xs font-medium text-muted-foreground">Recent runs</p>
                          {runsForSchedule(schedule.id).map((run) => (
                            <div key={run.id} className="flex items-center gap-2 text-xs">
                              {run.status === 'success' ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                              ) : run.status === 'failed' ? (
                                <XCircle className="h-3.5 w-3.5 text-destructive" />
                              ) : (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
                              )}
                              <span className="text-muted-foreground">
                                {new Date(run.run_at).toLocaleString()}
                              </span>
                              {run.message && (
                                <span className="text-muted-foreground/70">— {run.message}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>

        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? 'Edit Schedule' : 'New Report Schedule'}</DialogTitle>
              <DialogDescription>
                {editingId
                  ? 'Modify the recurring email export settings.'
                  : 'Configure a recurring email export of your dashboard.'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Schedule Name</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Weekly Executive Report"
                />
              </div>
              <div className="space-y-2">
                <Label>Recipient Email</Label>
                <div className="relative">
                  <Input
                    type="email"
                    value={formData.recipient_email}
                    onChange={(e) => setFormData({ ...formData, recipient_email: e.target.value })}
                    onBlur={() => setEmailTouched(true)}
                    placeholder="exec@company.com"
                    className={showEmailError ? 'border-destructive' : showEmailValid ? 'border-emerald-500' : ''}
                  />
                  {showEmailValid && (
                    <Check className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
                  )}
                  {showEmailError && (
                    <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-destructive" />
                  )}
                </div>
                {showEmailError && (
                  <p className="text-xs text-destructive">Please enter a valid email address</p>
                )}
                {showEmailValid && (
                  <p className="text-xs text-emerald-500">Valid email address</p>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <Select
                    value={formData.frequency}
                    onValueChange={(v) => setFormData({ ...formData, frequency: v as ReportSchedule['frequency'] })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Time</Label>
                  <Input
                    type="time"
                    value={formData.time_of_day}
                    onChange={(e) => setFormData({ ...formData, time_of_day: e.target.value })}
                  />
                </div>
              </div>
              {formData.frequency === 'weekly' && (
                <div className="space-y-2">
                  <Label>Day of Week</Label>
                  <Select
                    value={String(formData.day_of_week)}
                    onValueChange={(v) => setFormData({ ...formData, day_of_week: Number(v) })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DAYS_OF_WEEK.map((day, i) => (
                        <SelectItem key={i} value={String(i)}>{day}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {formData.frequency === 'monthly' && (
                <div className="space-y-2">
                  <Label>Day of Month</Label>
                  <Input
                    type="number"
                    min={1}
                    max={31}
                    value={formData.day_of_month}
                    onChange={(e) => setFormData({ ...formData, day_of_month: Number(e.target.value) })}
                  />
                </div>
              )}
              {templates.length > 0 && (
                <div className="space-y-2">
                  <Label>Template (optional)</Label>
                  <Select
                    value={formData.template_id}
                    onValueChange={(v) => setFormData({ ...formData, template_id: v })}
                  >
                    <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None</SelectItem>
                      {templates.map((t) => (
                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setShowForm(false); setEditingId(null); }}>
                Cancel
              </Button>
              <Button onClick={handleSubmit}>
                {editingId ? 'Save Changes' : 'Create Schedule'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </SheetContent>
    </Sheet>
  );
}
