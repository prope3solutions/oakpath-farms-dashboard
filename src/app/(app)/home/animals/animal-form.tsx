"use client";

import { Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { FormError, FormField, SelectField } from "@/components/form-field";
import { EntryDate } from "@/components/entry-date";
import { PhotoPicker } from "@/components/photo-picker";
import { Button } from "@/components/ui/button";
import { ChoiceCards, EntryHeader, issuesByPath, newEntryId, SaveBar, SavedPanel } from "@/components/worker/entry-ui";
import { feedStagesFor } from "@/lib/feed-stages";
import { withUnit } from "@/lib/money";
import { livestockDaySchema } from "@/lib/validation";
import type { StockItem } from "../stock-form";
import { type BatchResult, recordAnimalDay, uploadPhotoAction } from "../actions";
import type { AnimalGroup } from "../data";

// Egg boxes show by default for groups that sound like they lay eggs.
const LAYS = /layer|hen|egg|poultry|duck|quail|turkey|pullet|bird|chicken/i;
// Items that sound like feed come first in the feed list.
const FEED = /feed|mash|starter|finisher|grower|pellet|bran|maize|corn|concentrate/i;

const blank = () => ({ id: newEntryId(), eggs: "", eggsBroken: "", deaths: "", feedItemId: "", feedQuantity: "", feedStage: "", avgWeight: "", note: "", date: "" });

/** One pen, house, pond or batch: today's eggs, deaths, feed and weight. */
export function AnimalForm({ groups, items, today, maxBack }: { groups: AnimalGroup[]; items: StockItem[]; today: string; maxBack: number }) {
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState<Extract<BatchResult, { ok: true }> & { group: string }>();
  const [error, setError] = useState<string>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [groupId, setGroupId] = useState("");
  const [v, setV] = useState(blank);
  const [showEggs, setShowEggs] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const set = (k: keyof ReturnType<typeof blank>) => (e: { target: { value: string } }) => setV((now) => ({ ...now, [k]: e.target.value }));

  const group = groups.find((g) => g.id === groupId);
  const eggs = showEggs || (group ? LAYS.test(`${group.kind} ${group.name}`) : false);
  const stages = group ? feedStagesFor(group.kind, group.name) : [];
  // Until they pick, the group's current feed stage is the one being fed.
  const stage = v.feedStage || group?.feedStage || "";
  const feedItem = items.find((i) => i.id === v.feedItemId);
  const feedOptions = [...items].sort((a, b) => Number(FEED.test(b.name)) - Number(FEED.test(a.name)) || a.name.localeCompare(b.name));

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    const payload = { ...v, feedStage: stage, groupId };
    const check = livestockDaySchema.safeParse(payload);
    if (!check.success) {
      setErrors(issuesByPath(check.error.issues));
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await recordAnimalDay(payload, photo ?? undefined);
      if (result.ok) setSaved({ ...result, group: group?.name ?? "" });
      else setError(result.error);
    });
  };

  if (saved) {
    return (
      <>
        <EntryHeader title="Record animals" />
        <SavedPanel
          message={`${saved.group}: saved`}
          detail={
            <ul className="mt-1 grid gap-0.5">
              {saved.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          }
          againLabel="Record another group"
          onAgain={() => {
            setV(blank());
            setGroupId("");
            setShowEggs(false);
            setShowMore(false);
            setPhoto(null);
            setSaved(undefined);
          }}
        />
      </>
    );
  }

  if (groups.length === 0) {
    return (
      <>
        <EntryHeader title="Record animals" />
        <p className="rounded-xl border border-dashed bg-white/60 p-4 text-muted-foreground">No pens, ponds or batches have been set up yet. Ask the owner to add them under Livestock.</p>
      </>
    );
  }

  return (
    <>
      <EntryHeader title="Record animals" intro="Eggs, deaths and feed for one pen, house, pond or batch. Fill in only what applies." />
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <ChoiceCards
          legend="Which animals?"
          error={errors.groupId}
          register={{
            name: "groupId",
            onBlur: async () => {},
            ref: () => {},
            onChange: async (e: { target: { value: string } }) => setGroupId(e.target.value),
          }}
          choices={groups.map((g) => ({ value: g.id, label: g.name, sub: `${g.kind} · ${g.headCount.toLocaleString("en-NG")} now` }))}
        />

        {group ? (
          <>
            {eggs ? (
              <div className="grid grid-cols-2 gap-3">
                <FormField id="eggs" label="Eggs collected" inputMode="numeric" autoComplete="off" className="h-14 text-xl font-semibold" value={v.eggs} onChange={set("eggs")} error={errors.eggs} />
                <FormField id="eggsBroken" label="Broken or bad" inputMode="numeric" autoComplete="off" className="h-14 text-xl font-semibold" value={v.eggsBroken} onChange={set("eggsBroken")} error={errors.eggsBroken} />
              </div>
            ) : (
              <Button type="button" variant="outline" size="touch" onClick={() => setShowEggs(true)}>
                <Plus /> Add eggs collected
              </Button>
            )}

            <FormField
              id="deaths"
              label="How many died?"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              className="h-14 text-xl font-semibold"
              value={v.deaths}
              onChange={set("deaths")}
              error={errors.deaths}
              hint={Number(v.deaths) > 0 ? `${group.name} will go from ${group.headCount.toLocaleString("en-NG")} to ${(group.headCount - Number(v.deaths)).toLocaleString("en-NG")}.` : undefined}
            />

            <fieldset className="grid gap-3 rounded-2xl border-2 border-line bg-white p-4">
              <legend className="px-1 text-[15px] font-semibold">Feed given (optional)</legend>
              {stages.length ? (
                <div className="grid gap-1.5">
                  <p className="text-[15px] font-semibold">Which feed stage?</p>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Feed stage">
                    {stages.map((x) => (
                      <button
                        key={x.value}
                        type="button"
                        role="radio"
                        aria-checked={stage === x.value}
                        onClick={() => setV((now) => ({ ...now, feedStage: x.value }))}
                        className={`min-h-12 rounded-xl border-2 px-4 text-left text-[16px] font-semibold ${stage === x.value ? "border-forest bg-tint text-forest" : "border-line bg-white text-ink"}`}
                      >
                        {x.value}
                        {x.hint ? <small className="block text-[12.5px] font-normal text-muted-foreground">{x.hint}</small> : null}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              <SelectField
                id="feedItemId"
                label="Which feed?"
                placeholder="No feed recorded"
                value={v.feedItemId}
                onChange={set("feedItemId")}
                options={feedOptions.map((i) => ({ value: i.id, label: `${i.name} (${withUnit(i.onHand, i.unit)} in stock)` }))}
              />
              {feedItem ? (
                <FormField
                  id="feedQuantity"
                  label={`How many ${feedItem.unit}?`}
                  inputMode="decimal"
                  autoComplete="off"
                  className="h-14 text-xl font-semibold"
                  value={v.feedQuantity}
                  onChange={set("feedQuantity")}
                  error={errors.feedQuantity}
                  hint="This comes out of stock automatically."
                />
              ) : null}
            </fieldset>

            {showMore ? (
              <>
                <FormField id="avgWeight" label="Average weight of a sample (grams)" inputMode="decimal" autoComplete="off" placeholder="e.g. 1850" value={v.avgWeight} onChange={set("avgWeight")} error={errors.avgWeight} />
                <div className="grid gap-1.5">
                  <label htmlFor="note" className="text-[15px] font-semibold">
                    Note (optional)
                  </label>
                  <textarea
                    id="note"
                    rows={2}
                    value={v.note}
                    onChange={set("note")}
                    placeholder="e.g. Birds less active, water line leaking"
                    className="min-h-20 w-full rounded-lg border border-input bg-white px-3 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                </div>
              </>
            ) : (
              <Button type="button" variant="ghost" size="touch" className="justify-self-start" onClick={() => setShowMore(true)}>
                <Plus /> Add a weight or a note
              </Button>
            )}

            <EntryDate value={v.date} onChange={(d) => setV((now) => ({ ...now, date: d }))} today={today} maxBack={maxBack} />
            <PhotoPicker label="Photo (optional): a sick bird, a broken drinker" upload={uploadPhotoAction} onChange={setPhoto} />
            <FormError>{error}</FormError>
            <SaveBar pending={pending} label="Save record" />
          </>
        ) : null}
      </form>
    </>
  );
}
