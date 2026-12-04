import { z } from 'zod';

/**
 * data/manual/decisions.json: Paul's decisions on the items of section 1 of data/reports/review.md
 * (decisions that shape the site) and on the rule-based origins of section 3 (`region:`, `p495-origin:`). Each key names one item (`shared-fci:97`, `excluded:WOLF`,
 * `no-clade:BSJI`, `no-origin:xigou`, `split:AHRT`); an item whose key is absent stays open, so a new
 * case appears in the report again.
 */
export const decisionSchema = z.strictObject({
	topic: z.enum(['shared-fci', 'excluded', 'no-clade', 'no-origin', 'split', 'region', 'p495-origin']),
	decision: z.string().min(1),
	keys: z.array(z.string().regex(/^(shared-fci|excluded|no-clade|no-origin|split|region|p495-origin):[A-Za-z0-9-]+$/)).min(1),
	by: z.literal('Paul'),
	date: z.iso.date()
});

export const decisionsFileSchema = z
	.strictObject({ _about: z.string().min(1), decisions: z.array(decisionSchema) })
	.superRefine((f, ctx) => {
		const seen = new Set<string>();
		f.decisions.forEach((d, i) =>
			d.keys.forEach((k, j) => {
				if (!k.startsWith(`${d.topic}:`)) ctx.addIssue({ code: 'custom', path: ['decisions', i, 'keys', j], message: `${k} is not a ${d.topic} key` });
				if (seen.has(k)) ctx.addIssue({ code: 'custom', path: ['decisions', i, 'keys', j], message: `duplicate key ${k}` });
				seen.add(k);
			})
		);
	});

export type Decision = z.infer<typeof decisionSchema>;
