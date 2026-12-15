import { useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, Plus, Trash2 } from 'lucide-react';
import type { SkillCategory, SkillDurationMinutes, SkillLevel } from '@/src/types';
import { Button, Dialog, Input } from '@/src/components/ui';
import { useApp } from '@/src/context/AppContext';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export interface CreateOfferDialogProps {
  open: boolean;
  onClose: () => void;
}

const CATEGORIES: ReadonlyArray<SkillCategory> = [
  'Web Development',
  'Programming',
  'UI/UX & Design',
  'Data & Analytics',
  'Media & Creative',
  'Communication',
];

const LEVELS: ReadonlyArray<SkillLevel> = ['Beginner', 'Intermediate', 'Advanced'];
const DURATIONS: ReadonlyArray<SkillDurationMinutes> = [30, 60];
const CREDIT_OPTIONS: ReadonlyArray<number> = [1, 2, 3, 4, 5];

interface SlotRowDraft {
  id: string;
  dateTimeLocal: string;
  location: string;
}

function toDateTimeLocalString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function buildDefaultSlotRow(daysAhead = 1, hour = 15): SlotRowDraft {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, 0, 0, 0);
  return {
    id: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    dateTimeLocal: toDateTimeLocalString(d),
    location: 'PW IOI Library Pod A1',
  };
}

export function CreateOfferDialog({ open, onClose }: CreateOfferDialogProps) {
  const { createSkillOffer } = useApp();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Web Development');
  const [description, setDescription] = useState('');
  const [level, setLevel] = useState<SkillLevel>('Intermediate');
  const [durationMinutes, setDurationMinutes] = useState<SkillDurationMinutes>(60);
  const [creditCost, setCreditCost] = useState<number>(2);
  const [slots, setSlots] = useState<SlotRowDraft[]>(() => [buildDefaultSlotRow(1, 15)]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle('');
      setCategory('Web Development');
      setDescription('');
      setLevel('Intermediate');
      setDurationMinutes(60);
      setCreditCost(2);
      setSlots([buildDefaultSlotRow(1, 15)]);
      setErrorMessage(null);
      setIsSubmitting(false);
    }
  }, [open]);

  const minDateTime = toDateTimeLocalString(new Date(Date.now() + 15 * 60000));
  const maxDateTime = toDateTimeLocalString(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

  const handleAddSlot = () => {
    const nextDay = Math.min(6, slots.length + 1);
    setSlots((prev) => [...prev, buildDefaultSlotRow(nextDay, 16)]);
    setErrorMessage(null);
  };

  const handleRemoveSlot = (id: string) => {
    setSlots((prev) => (prev.length > 1 ? prev.filter((s) => s.id !== id) : prev));
    setErrorMessage(null);
  };

  const handleUpdateSlot = (id: string, field: 'dateTimeLocal' | 'location', value: string) => {
    setSlots((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
    setErrorMessage(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const parsedSlots = slots.map((row) => {
        if (!row.dateTimeLocal) {
          return { startTime: '', location: row.location };
        }
        const parsed = new Date(row.dateTimeLocal);
        return {
          startTime: Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString(),
          location: row.location,
        };
      });

      const result = createSkillOffer({
        title,
        category,
        description,
        level,
        durationMinutes,
        creditCost,
        slots: parsedSlots,
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Create Skill Offer"
      description="Publish a peer mentoring offer with available time slots within the next 7 days."
      maxWidthClass="max-w-xl"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            form="ss-create-offer-form"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Publishing...' : 'Publish Offer'}
          </Button>
        </>
      }
    >
      <form id="ss-create-offer-form" onSubmit={handleSubmit} className="space-y-4">
        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
          >
            <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <Input
          label="Skill Title"
          placeholder="e.g., Python Data Cleaning with Pandas"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setErrorMessage(null);
          }}
          maxLength={100}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="ss-offer-category"
              className="block text-xs font-medium text-zinc-700 mb-1.5"
            >
              Category
            </label>
            <div className="relative">
              <select
                id="ss-offer-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SkillCategory)}
                className="appearance-none w-full h-9 rounded-md border border-zinc-200/95 bg-white pl-3 pr-8 text-sm text-zinc-900 hover:border-zinc-300 transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 cursor-pointer"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400"
                aria-hidden="true"
              />
            </div>
          </div>

          <div>
            <p className="block text-xs font-medium text-zinc-700 mb-1.5">Skill Level</p>
            <div
              role="radiogroup"
              aria-label="Skill level"
              className="grid grid-cols-3 rounded-md border border-zinc-200 bg-zinc-100/75 p-0.5"
            >
              {LEVELS.map((lvl) => {
                const isSelected = lvl === level;
                return (
                  <button
                    key={lvl}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setLevel(lvl)}
                    className={cn(
                      'h-8 rounded-[5px] text-xs font-medium transition-colors cursor-pointer',
                      designTokens.focus.ringClass,
                      isSelected
                        ? 'bg-white text-zinc-950 shadow-[var(--ss-shadow-xs)]'
                        : 'text-zinc-600 hover:text-zinc-950',
                    )}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="ss-offer-description"
            className="block text-xs font-medium text-zinc-700 mb-1.5"
          >
            Description
          </label>
          <textarea
            id="ss-offer-description"
            rows={3}
            maxLength={500}
            required
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setErrorMessage(null);
            }}
            placeholder="Describe what learners will practice and walk away with..."
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 hover:border-zinc-300 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <p className="block text-xs font-medium text-zinc-700 mb-1.5">Session Duration</p>
            <div
              role="radiogroup"
              aria-label="Session duration"
              className="grid grid-cols-2 rounded-md border border-zinc-200 bg-zinc-100/75 p-0.5"
            >
              {DURATIONS.map((dur) => {
                const isSelected = dur === durationMinutes;
                return (
                  <button
                    key={dur}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setDurationMinutes(dur)}
                    className={cn(
                      'h-8 rounded-[5px] font-mono text-xs font-medium tabular-nums transition-colors cursor-pointer',
                      designTokens.focus.ringClass,
                      isSelected
                        ? 'bg-white text-zinc-950 shadow-[var(--ss-shadow-xs)]'
                        : 'text-zinc-600 hover:text-zinc-950',
                    )}
                  >
                    {dur} min
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="block text-xs font-medium text-zinc-700 mb-1.5">Credit Cost (1–5 cr)</p>
            <div
              role="radiogroup"
              aria-label="Credit cost"
              className="grid grid-cols-5 gap-1"
            >
              {CREDIT_OPTIONS.map((cost) => {
                const isSelected = cost === creditCost;
                return (
                  <button
                    key={cost}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setCreditCost(cost)}
                    className={cn(
                      'h-9 rounded-md border font-mono text-xs font-semibold tabular-nums transition-colors cursor-pointer',
                      designTokens.focus.ringClass,
                      isSelected
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50',
                    )}
                  >
                    {cost}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Available Time Slots (next 7 days window) */}
        <div className="border-t border-zinc-200/80 pt-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-zinc-900">Available Time Slots</p>
              <p className="text-[11px] text-zinc-500">
                Add at least one unique future slot within the next 7 days.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={handleAddSlot}
            >
              Add Slot
            </Button>
          </div>

          <div className="space-y-2">
            {slots.map((row, index) => (
              <div
                key={row.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-md border border-zinc-200/80 bg-zinc-50/60 p-2.5"
              >
                <div className="sm:col-span-6">
                  <input
                    type="datetime-local"
                    aria-label={`Slot ${index + 1} start date and time`}
                    min={minDateTime}
                    max={maxDateTime}
                    value={row.dateTimeLocal}
                    onChange={(e) => handleUpdateSlot(row.id, 'dateTimeLocal', e.target.value)}
                    required
                    className="w-full h-8 rounded-md border border-zinc-200 bg-white px-2.5 font-mono text-xs text-zinc-900 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15"
                  />
                </div>
                <div className="sm:col-span-5">
                  <input
                    type="text"
                    aria-label={`Slot ${index + 1} location`}
                    placeholder="Campus room or pod"
                    maxLength={100}
                    value={row.location}
                    onChange={(e) => handleUpdateSlot(row.id, 'location', e.target.value)}
                    className="w-full h-8 rounded-md border border-zinc-200 bg-white px-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    disabled={slots.length <= 1}
                    onClick={() => handleRemoveSlot(row.id)}
                    aria-label={`Remove slot ${index + 1}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-800 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </form>
    </Dialog>
  );
}
